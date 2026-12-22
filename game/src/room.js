// room.js — the single room's state and everything that redraws it:
// statistics, lock plaques, objective, narrator, clue journal and the overlay.
(function () {
  "use strict";

  // Counting rules (also stated in the README): Locks counts each of the three
  // locks once, when it first opens. Clues counts each distinct clue once —
  // when it is first read, or, for the two notes, when unlocking first reveals
  // it. Hints counts each newly revealed hint level; re-asking after a stage's
  // ladder is exhausted re-reads the last hint for free. Time runs from the
  // first interaction until the door opens, then stops.
  function freshState() {
    return {
      locksOpen: { safe: false, drawer: false, door: false },
      cluesFound: {},
      inventory: [],
      selectedItem: null,
      hintsUsed: 0,
      hintLevel: { safe: 0, drawer: 0, door: 0, escaped: 0 },
      keypadEntry: "",
      dials: [0, 1, 2], // indices into locks.DIAL_SYMBOLS: MOON, STAR, WAVE
      crankFitted: false,
      escaped: false,
      startedAt: null,
      finishedMs: null,
      lastProgressAt: null, // set on first interaction, so idling on the
      // freshly loaded page never triggers the stall offer
      stallHintOffered: false
    };
  }

  // The chain's current stage, derived from the locks — never stored separately,
  // so the objective and hints can never disagree with the room.
  function currentStage(state) {
    if (state.locksOpen.door) return "escaped";
    if (state.locksOpen.drawer) return "door";
    if (state.locksOpen.safe) return "drawer";
    return "safe";
  }

  function countLocksOpen(state) {
    return ["safe", "drawer", "door"].filter(function (k) { return state.locksOpen[k]; }).length;
  }

  function countCluesFound(state) {
    return Object.keys(state.cluesFound).length;
  }

  function formatTime(ms) {
    var total = Math.floor(ms / 1000);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function elapsedMs(state) {
    if (state.finishedMs !== null) return state.finishedMs;
    if (state.startedAt === null) return 0;
    return Date.now() - state.startedAt;
  }

  function renderStats(state) {
    document.getElementById("stat-locks").textContent = countLocksOpen(state) + "/3";
    document.getElementById("stat-clues").textContent =
      countCluesFound(state) + "/" + window.Vault.clues.totalClues;
    document.getElementById("stat-hints").textContent = String(state.hintsUsed);
    document.getElementById("stat-time").textContent = formatTime(elapsedMs(state));
  }

  function renderLocks(state) {
    var room = document.getElementById("room");
    room.classList.toggle("safe-open", state.locksOpen.safe);
    room.classList.toggle("drawer-open", state.locksOpen.drawer);
    room.classList.toggle("door-open", state.locksOpen.door);
    var plaques = {
      safe: ["plaque-safe", "LOCK 1 · KEYPAD SAFE", "LOCK 1 · SAFE OPEN ✓"],
      drawer: ["plaque-drawer", "LOCK 2 · LOCKED DRAWER", "LOCK 2 · DRAWER OPEN ✓"],
      door: ["plaque-door", "LOCK 3 · DIAL DOOR → OUT", "LOCK 3 · DOOR OPEN ✓"]
    };
    Object.keys(plaques).forEach(function (key) {
      var el = document.getElementById(plaques[key][0]);
      el.textContent = state.locksOpen[key] ? plaques[key][2] : plaques[key][1];
      el.classList.toggle("open", state.locksOpen[key]);
      var item = document.getElementById("lock-item-" + key);
      item.classList.toggle("open", state.locksOpen[key]);
      item.querySelector("b").textContent = state.locksOpen[key] ? "open ✓" : "locked";
    });
    var socket = document.getElementById("crank-socket");
    socket.classList.toggle("fitted", state.crankFitted);
    socket.textContent = state.crankFitted ? "⟳" : "✜";
    // Taken things leave empty spaces behind, not ghost copies of themselves.
    var safeInside = document.getElementById("safe-inside");
    safeInside.textContent = state.locksOpen.safe ? "empty" : "🗝";
    safeInside.classList.toggle("emptied", state.locksOpen.safe);
    document.getElementById("drawer-inside").textContent =
      state.locksOpen.drawer ? "empty" : "⟳ crank";
    document.getElementById("safe-mini-display").textContent = state.locksOpen.safe
      ? "OPEN" : (state.keypadEntry ? state.keypadEntry.split("").join(" ") : "• • • •");
  }

  function renderObjective(state) {
    var stage = currentStage(state);
    var text = window.Vault.clues.OBJECTIVES[stage];
    if (stage === "door" && state.crankFitted) {
      text = "The crank is fitted. Set Lock 3's three dials in the order the " +
        "room remembers — then turn the crank.";
    }
    document.getElementById("objective").textContent = text;
  }

  function narrate(text) {
    document.getElementById("narrator").textContent = text;
  }

  function renderJournal(state) {
    var list = document.getElementById("clue-journal");
    var ids = Object.keys(state.cluesFound);
    if (!ids.length) {
      list.innerHTML = "<li class='journal-empty'>No clues recorded yet.</li>";
      return;
    }
    list.innerHTML = "";
    ids.forEach(function (id) {
      var li = document.createElement("li");
      li.textContent = window.Vault.clues.CLUES[id].journal;
      list.appendChild(li);
    });
  }

  // Records a clue the first time it is read; returns true when it is new.
  function recordClue(state, id) {
    if (state.cluesFound[id]) return false;
    state.cluesFound[id] = true;
    renderJournal(state);
    renderStats(state);
    return true;
  }

  function markProgress(state) {
    state.lastProgressAt = Date.now();
    state.stallHintOffered = false;
    document.getElementById("btn-hint").classList.remove("pulsing");
    // A hint for the stage just left is stale; hide it until asked again.
    document.getElementById("hint-box").hidden = true;
    clearOverlayHint();
  }

  // Hints asked for while a close-up is open are shown inside that close-up
  // (the background panel is inert and aria-hidden then). Each new close-up
  // starts with a clean slot, so a hint never leaks into the next one.
  function clearOverlayHint() {
    var slot = document.getElementById("overlay-hint");
    if (!slot) return;
    slot.hidden = true;
    slot.innerHTML = "";
  }

  // ----- overlay close-ups -----
  var lastFocus = null;
  // main.js registers a hook here so any overlay open/close drops the stale
  // keypad callback — a digit key must never reach a previous close-up.
  var onOverlayChange = null;

  function setBackgroundInert(on) {
    ["topbar", "layout"].forEach(function (id) {
      var el = document.getElementById(id);
      if ("inert" in el) el.inert = on;
      if (on) el.setAttribute("aria-hidden", "true");
      else el.removeAttribute("aria-hidden");
    });
  }

  // focusSelector lets a close-up name the control that should hold focus
  // first (the safe's ENTER key). Without one, the body's first enabled
  // button wins, and only a buttonless close-up falls back to ✕. The two
  // must be queried separately: in one combined selector querySelector
  // returns document order, and ✕ precedes the body in the DOM — so it
  // always won, and Enter after typing a code closed the safe instead of
  // submitting it. Enter/Space stay the browser's native button activation.
  function openOverlay(title, bodyHtml, focusSelector) {
    if (!overlayIsOpen()) lastFocus = document.activeElement;
    document.getElementById("overlay-title").textContent = title;
    document.getElementById("overlay-body").innerHTML = bodyHtml;
    clearOverlayHint();
    document.getElementById("overlay").hidden = false;
    setBackgroundInert(true); // aria-modal means it: Tab cannot reach the room
    if (onOverlayChange) onOverlayChange();
    var first = (focusSelector && document.querySelector(focusSelector)) ||
      document.querySelector("#overlay-body button:not([disabled])") ||
      document.getElementById("overlay-close");
    if (first) first.focus();
  }

  function closeOverlay() {
    document.getElementById("overlay").hidden = true;
    clearOverlayHint();
    setBackgroundInert(false);
    if (onOverlayChange) onOverlayChange();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function overlayIsOpen() {
    return !document.getElementById("overlay").hidden;
  }

  function shakeElement(el) {
    if (!el) return;
    el.classList.remove("shake");
    void el.offsetWidth; // restart the animation
    el.classList.add("shake");
  }

  function shakeOverlay() {
    shakeElement(document.getElementById("overlay-card"));
  }

  function renderAll(state, onSelectItem) {
    renderStats(state);
    renderLocks(state);
    renderObjective(state);
    renderJournal(state);
    window.Vault.inventory.renderInventory(state, onSelectItem);
  }

  window.Vault = window.Vault || {};
  window.Vault.room = {
    freshState: freshState,
    currentStage: currentStage,
    countLocksOpen: countLocksOpen,
    countCluesFound: countCluesFound,
    formatTime: formatTime,
    elapsedMs: elapsedMs,
    renderStats: renderStats,
    renderLocks: renderLocks,
    renderObjective: renderObjective,
    narrate: narrate,
    renderJournal: renderJournal,
    recordClue: recordClue,
    markProgress: markProgress,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    overlayIsOpen: overlayIsOpen,
    shakeOverlay: shakeOverlay,
    shakeElement: shakeElement,
    setOnOverlayChange: function (fn) { onOverlayChange = fn; },
    renderAll: renderAll
  };
})();

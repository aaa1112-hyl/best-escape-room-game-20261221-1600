// main.js — wires the room together: hotspots, hints, the clock, keyboard
// play, the win screen, and the ?shot= states used for the screenshots.
(function () {
  "use strict";
  var V = window.Vault;
  var state = V.room.freshState();
  var keypadPress = null; // set while the keypad close-up is open
  var winTimers = []; // pending win-screen timers, cleared on restart
  var generation = 0; // bumped on restart; stale timers check it and bail
  // Any overlay open/close drops the keypad callback, so a digit key can
  // never invoke a previous close-up's press() against a missing display.
  V.room.setOnOverlayChange(function () { keypadPress = null; });

  var game = {
    refresh: function () {
      V.room.renderAll(state, selectItem);
      V.locks.renderMiniDials(state);
    },
    say: function (text) { V.room.narrate(text); },
    give: function (id) {
      if (V.inventory.giveItem(state, id)) V.audio.play("pickup");
    },
    recordClue: function (id) { V.room.recordClue(state, id); },
    progress: function () { V.room.markProgress(state); },
    showText: function (title, bodyHtml) { V.room.openOverlay(title, bodyHtml); },
    showWin: function () { showWin(); },
    win: function () { onEscaped(); }
  };

  function touch() {
    V.audio.unlock();
    if (state.startedAt === null && !state.escaped) {
      state.startedAt = Date.now();
      if (state.lastProgressAt === null) state.lastProgressAt = state.startedAt;
    }
  }

  function selectItem(id) {
    touch();
    if (guardEscaped()) return; // terminal state: inventory is sealed too
    state.selectedItem = id;
    var item = V.inventory.ITEMS[id];
    V.audio.play("examine");
    game.refresh();
    V.room.openOverlay(item.icon + " " + item.name,
      "<div class='big-art' aria-hidden='true'>" + item.icon + "</div><p>" + item.story + "</p>");
  }

  function examineClue(id) {
    var clue = V.clues.CLUES[id];
    var isNew = V.room.recordClue(state, id);
    V.audio.play("examine");
    if (isNew) {
      V.room.markProgress(state);
      game.say("Clue recorded in your journal: " + clue.journal);
    }
    V.room.openOverlay(clue.title, clue.body);
    game.refresh();
  }

  function examineFlavor(id) {
    var ex = V.clues.EXAMINATIONS[id];
    V.audio.play("examine");
    V.room.openOverlay(ex.title, ex.body);
  }

  function guardEscaped() {
    if (!state.escaped) return false;
    showWin();
    return true;
  }

  function wireHotspots() {
    document.getElementById("hot-painting").addEventListener("click", function () {
      touch(); if (!guardEscaped()) examineClue("painting");
    });
    document.getElementById("hot-books").addEventListener("click", function () {
      touch(); if (!guardEscaped()) examineClue("books");
    });
    document.getElementById("hot-window").addEventListener("click", function () {
      touch(); if (!guardEscaped()) examineFlavor("window");
    });
    document.getElementById("hot-clock").addEventListener("click", function () {
      touch(); if (!guardEscaped()) examineFlavor("clock");
    });
    document.getElementById("hot-safe").addEventListener("click", function () {
      touch(); if (guardEscaped()) return;
      V.audio.play("click");
      keypadPress = V.locks.openSafeCloseup(state, game) || null;
    });
    document.getElementById("hot-drawer").addEventListener("click", function () {
      touch(); if (!guardEscaped()) V.locks.tryDrawer(state, game);
    });
    document.getElementById("hot-door").addEventListener("click", function () {
      touch(); if (guardEscaped()) return;
      V.audio.play("click");
      V.locks.openDoorCloseup(state, game);
    });
  }

  // ----- hints: on demand, and offered once the room has stalled -----
  // A hint always lands in the side panel, and — when a close-up is open,
  // where that panel is inert and aria-hidden — also inside the close-up,
  // in an aria-live slot. Lines accumulate there instead of overwriting, so
  // pressing H through a ladder never erases the level before it; re-asking
  // an exhausted ladder does not duplicate its last line.
  function showHint(text) {
    var box = document.getElementById("hint-box");
    box.hidden = false;
    box.textContent = text;
    if (!V.room.overlayIsOpen()) return;
    var slot = document.getElementById("overlay-hint");
    if (!slot) return;
    var last = slot.lastElementChild;
    if (!last || last.textContent !== text) {
      var line = document.createElement("p");
      line.textContent = text;
      slot.appendChild(line);
    }
    slot.hidden = false;
  }

  function askHint() {
    touch();
    if (guardEscaped()) return; // no hint farming after the escape
    var stage = V.room.currentStage(state);
    var ladder = V.clues.HINTS[stage];
    var level = Math.min(state.hintLevel[stage], ladder.length - 1);
    if (state.hintLevel[stage] < ladder.length) {
      state.hintsUsed += 1; // only a newly revealed hint counts
      state.hintLevel[stage] += 1;
    }
    showHint("💡 Hint: " + ladder[level]);
    document.getElementById("btn-hint").classList.remove("pulsing");
    V.audio.play("hint");
    V.room.renderStats(state);
  }

  function checkStall() {
    if (state.escaped || state.startedAt === null ||
        state.lastProgressAt === null || state.stallHintOffered) return;
    if (Date.now() - state.lastProgressAt < 75000) return;
    state.stallHintOffered = true;
    document.getElementById("btn-hint").classList.add("pulsing");
    showHint("🕯 The candle gutters. Stuck? Press H or the Hint button — " +
      "the room will whisper. (Asking is what counts as a hint.)");
  }

  // ----- win / restart -----
  function onEscaped() {
    if (state.escaped) return; // the win fires exactly once
    state.escaped = true;
    state.finishedMs = V.room.elapsedMs(state);
    game.say("The dials settle — WAVE, MOON, STAR — and the crank turns like the room " +
      "wanted it all along. The door swings open on the moonlit street. You are out.");
    game.refresh();
    var gen = generation;
    winTimers.push(setTimeout(function () {
      if (gen === generation) V.audio.play("winChime");
    }, 650));
    winTimers.push(setTimeout(function () {
      if (gen === generation && state.escaped) showWin();
    }, 900));
  }

  function showWin() {
    var locks = V.room.countLocksOpen(state);
    var clues = V.room.countCluesFound(state);
    V.room.openOverlay("🌙 You escaped!",
      "<div class='big-art' aria-hidden='true'>🚪✨</div>" +
      "<p>The clockmaker's vault clicks shut behind you, already resetting its " +
      "stripes and shelves for the next guest. Midnight, at last, is allowed to arrive.</p>" +
      "<div class='win-stats'>" +
      "<span>🔓 Locks <b>" + locks + "/3</b></span>" +
      "<span>🔎 Clues <b>" + clues + "/" + V.clues.totalClues + "</b></span>" +
      "<span>💡 Hints <b>" + state.hintsUsed + "</b></span>" +
      "<span>⏱ Time <b>" + V.room.formatTime(V.room.elapsedMs(state)) + "</b></span></div>" +
      "<button type='button' class='action-btn' id='btn-play-again'>↺ Play again</button>");
    document.getElementById("btn-play-again").addEventListener("click", restart);
  }

  function restart() {
    generation += 1; // any pending win timer from the old game is now stale
    winTimers.forEach(clearTimeout);
    winTimers = [];
    state = V.room.freshState();
    keypadPress = null;
    document.getElementById("hint-box").hidden = true;
    document.getElementById("btn-hint").classList.remove("pulsing");
    V.room.closeOverlay();
    game.say("The study door clicked shut behind you. Candlelight, old gears, and " +
      "three locks between you and the night air.");
    game.refresh();
    V.audio.play("click");
  }

  // ----- top bar + keyboard -----
  function wireChrome() {
    document.getElementById("btn-hint").addEventListener("click", askHint);
    document.getElementById("btn-restart").addEventListener("click", restart);
    document.getElementById("btn-sound").addEventListener("click", toggleSound);
    document.getElementById("overlay-close").addEventListener("click", function () {
      keypadPress = null;
      V.room.closeOverlay();
    });
    document.getElementById("overlay-backdrop").addEventListener("click", function () {
      keypadPress = null;
      V.room.closeOverlay();
    });
    document.addEventListener("keydown", onKeyDown);
  }

  function toggleSound() {
    var muted = V.audio.toggleMute();
    var btn = document.getElementById("btn-sound");
    btn.innerHTML = (muted ? "🔇 Muted " : "🔊 Sound ") + "<kbd>M</kbd>";
    btn.setAttribute("aria-pressed", String(!muted));
    if (!muted) V.audio.play("click");
  }

  // Focus trap for the modal close-up: Tab cycles inside the card and can
  // never reach (or stack) the room behind it. The background is also inert.
  function trapTab(event) {
    var focusables = Array.prototype.slice.call(document.querySelectorAll(
      "#overlay-card button:not([disabled])"));
    if (!focusables.length) return;
    event.preventDefault();
    var index = focusables.indexOf(document.activeElement);
    var next = event.shiftKey
      ? focusables[(index <= 0 ? focusables.length : index) - 1]
      : focusables[(index + 1) % focusables.length];
    next.focus();
  }

  // Arrow keys in close-ups: on the keypad they move across the 3-column
  // grid; on the dial door, Left/Right choose a dial and Up/Down turn it.
  function arrowInCloseup(key) {
    var keypadBtns = document.querySelectorAll(".keypad-grid button");
    if (keypadBtns.length) {
      var list = Array.prototype.slice.call(keypadBtns);
      var at = list.indexOf(document.activeElement);
      if (at === -1) at = 0;
      var delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[key];
      var target = list[Math.max(0, Math.min(list.length - 1, at + delta))];
      target.focus();
      return true;
    }
    var dialBtns = document.querySelectorAll("[data-dial]");
    if (dialBtns.length) {
      var focused = document.activeElement;
      var dial = focused && focused.getAttribute
        ? Number(focused.getAttribute("data-dial") || 0) : 0;
      if (key === "ArrowLeft" || key === "ArrowRight") {
        dial = Math.max(0, Math.min(2, dial + (key === "ArrowRight" ? 1 : -1)));
        document.querySelector("[data-dial='" + dial + "'][data-step='1']").focus();
      } else {
        var step = key === "ArrowUp" ? "1" : "-1";
        document.querySelector(
          "[data-dial='" + dial + "'][data-step='" + step + "']").click();
      }
      return true;
    }
    return false;
  }

  // Keyboard play: Enter/Space are the browser's own button activation and
  // are never intercepted here. Letters and digits are shortcuts only.
  function onKeyDown(event) {
    var key = event.key;
    if (V.room.overlayIsOpen() && key === "Tab") { trapTab(event); return; }
    if (key === "Escape" && V.room.overlayIsOpen()) {
      keypadPress = null;
      V.room.closeOverlay();
      return;
    }
    if (V.room.overlayIsOpen() && key.indexOf("Arrow") === 0) {
      if (arrowInCloseup(key)) { touch(); event.preventDefault(); }
      return;
    }
    if (keypadPress && V.room.overlayIsOpen() && /^[0-9]$/.test(key)) {
      touch();
      keypadPress(key);
      return;
    }
    if (keypadPress && V.room.overlayIsOpen() && key === "Backspace") {
      event.preventDefault();
      keypadPress("clear");
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === "h" || key === "H") askHint();
    else if (key === "m" || key === "M") toggleSound();
  }

  // ----- screenshot states (?shot=cover|keypad|dial|escaped) -----
  // These stage real game states through the same state the player reaches;
  // they exist so the entry's screenshots are honest renders of this code.
  // Each freezes its clock (finishedMs) so the stills tell one consistent
  // story: cover 07:12, keypad 01:36, dial 08:32, escaped 12:34.
  function applyShotState(name) {
    document.body.classList.add("shot");
    if (name === "cover" || name === "dial") {
      state.locksOpen.safe = true;
      state.locksOpen.drawer = true;
      ["painting", "books", "safeNote", "drawerNote"].forEach(function (id) {
        state.cluesFound[id] = true;
      });
      state.inventory = ["brassKey", "safeNote", "crank", "drawerNote"];
      state.crankFitted = true;
      state.dials = V.locks.DIAL_SOLUTION.slice();
      state.hintsUsed = 1;
      state.startedAt = Date.now() - 432000;
      state.finishedMs = name === "dial" ? 512000 : 432000;
      game.say("Two locks down. The crank is fitted and the dials read WAVE · MOON · STAR — " +
        "the shelf's order, tallest to shortest. One turn from the night air.");
      if (name === "dial") {
        game.refresh();
        V.locks.openDoorCloseup(state, game);
        return;
      }
    } else if (name === "keypad") {
      state.cluesFound.painting = true;
      state.keypadEntry = "314";
      state.startedAt = Date.now() - 96000;
      state.finishedMs = 96000;
      game.say("Clue recorded: the painting's stripes read 3 · 1 · 4 · 2. The safe is listening.");
      game.refresh();
      keypadPress = V.locks.openSafeCloseup(state, game) || null;
      return;
    } else if (name === "escaped") {
      state.locksOpen = { safe: true, drawer: true, door: true };
      ["painting", "books", "safeNote", "drawerNote"].forEach(function (id) {
        state.cluesFound[id] = true;
      });
      state.inventory = ["brassKey", "safeNote", "crank", "drawerNote"];
      state.crankFitted = true;
      state.dials = V.locks.DIAL_SOLUTION.slice();
      state.hintsUsed = 1;
      state.escaped = true;
      state.startedAt = Date.now() - 754000;
      state.finishedMs = 754000;
      game.say("The door swings open on the moonlit street. You are out.");
      game.refresh();
      showWin();
      return;
    }
    game.refresh();
  }

  function init() {
    wireHotspots();
    wireChrome();
    game.refresh();
    var shot = new URLSearchParams(window.location.search).get("shot");
    if (shot) applyShotState(shot);
    setInterval(function () {
      V.room.renderStats(state);
      checkStall();
    }, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

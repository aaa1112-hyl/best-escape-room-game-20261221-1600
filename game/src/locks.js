// locks.js — the three locks and their close-ups: a keypad safe whose code is
// painted on the wall, a drawer that wants the safe's key, and a dial door
// whose order the bookshelf remembers. Wrong answers are always rejected.
(function () {
  "use strict";

  var SAFE_CODE = "3142"; // red stripes on the four painted towers, left to right

  var DIAL_SYMBOLS = [
    { glyph: "☾", name: "MOON" },
    { glyph: "★", name: "STAR" },
    { glyph: "≈", name: "WAVE" },
    { glyph: "⚓", name: "ANCHOR" }
  ];
  // Bookshelf, tallest to shortest: WAVE, MOON, STAR.
  var DIAL_SOLUTION = [2, 0, 1];

  function checkKeypad(entry) {
    return entry === SAFE_CODE;
  }

  function checkDials(dials) {
    return dials.length === 3 &&
      dials[0] === DIAL_SOLUTION[0] &&
      dials[1] === DIAL_SOLUTION[1] &&
      dials[2] === DIAL_SOLUTION[2];
  }

  function turnDial(state, index, step) {
    var n = DIAL_SYMBOLS.length;
    state.dials[index] = ((state.dials[index] + step) % n + n) % n;
    return state.dials[index];
  }

  function dialNames(dials) {
    return dials.map(function (i) { return DIAL_SYMBOLS[i].name; }).join(" · ");
  }

  // ----- Lock 1: the keypad safe -----
  function openSafeCloseup(state, game) {
    if (state.locksOpen.safe) {
      game.showText("🔓 The open safe",
        "<div class='big-art' aria-hidden='true'>🗝</div>" +
        "<p>The safe stands open and empty. The brass key and the clockmaker's " +
        "note are already in your inventory.</p>");
      return;
    }
    var keys = "";
    ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach(function (d) {
      keys += "<button type='button' data-key='" + d + "' aria-label='Keypad " + d + "'>" + d + "</button>";
    });
    keys += "<button type='button' class='wide' data-key='clear'>CLEAR</button>" +
      "<button type='button' data-key='0' aria-label='Keypad 0'>0</button>" +
      "<button type='button' class='wide enter' data-key='enter'>ENTER ⏎</button>";

    window.Vault.room.openOverlay("🔐 Lock 1 · Keypad safe",
      "<p>A steel safe with a four-digit keypad. The code is not written down " +
      "anywhere — but this room keeps its secrets in plain sight.</p>" +
      "<div class='keypad-display' id='keypad-display' aria-live='polite'>––––</div>" +
      "<div class='keypad-grid'>" + keys + "</div>" +
      "<p class='feedback' id='keypad-feedback'></p>",
      // Focus ENTER, not ✕: type the digits, press Enter, submit the code.
      "[data-key='enter']");

    function drawEntry() {
      var display = document.getElementById("keypad-display");
      if (!display) return; // close-up already replaced; never write to ghosts
      display.textContent = (state.keypadEntry + "––––").slice(0, 4);
      window.Vault.room.renderLocks(state);
    }
    function feedback(text, ok) {
      var el = document.getElementById("keypad-feedback");
      if (!el) return;
      el.textContent = text;
      el.className = "feedback " + (ok ? "good" : "bad");
    }
    function press(key) {
      if (state.escaped) return;
      if (!document.getElementById("keypad-display")) return;
      if (key === "clear") {
        state.keypadEntry = "";
        window.Vault.audio.play("click");
        feedback("", true);
      } else if (key === "enter") {
        if (state.keypadEntry.length < 4) {
          feedback("The keypad wants four digits.", false);
          window.Vault.audio.play("denied");
          return;
        }
        if (checkKeypad(state.keypadEntry)) {
          state.locksOpen.safe = true;
          state.keypadEntry = "";
          window.Vault.audio.play("unlockClunk");
          game.give("brassKey");
          game.give("safeNote");
          game.recordClue("safeNote");
          game.progress();
          game.say("Clunk — the safe swings open. Inside: a brass key and a note. " +
            "“The drawer keeps what the door is missing.”");
          game.refresh();
          window.Vault.room.closeOverlay();
          return;
        }
        feedback("✗ " + state.keypadEntry + " — the safe buzzes and stays shut.", false);
        window.Vault.audio.play("denied");
        window.Vault.room.shakeOverlay();
        state.keypadEntry = "";
      } else if (state.keypadEntry.length < 4) {
        state.keypadEntry += key;
        window.Vault.audio.play("keypadBeep", Number(key));
        feedback("", true);
      }
      drawEntry();
    }
    document.querySelectorAll(".keypad-grid button").forEach(function (btn) {
      btn.addEventListener("click", function () { press(btn.getAttribute("data-key")); });
    });
    drawEntry();
    return press; // lets the keyboard handler in main.js drive the same keypad
  }

  // ----- Lock 2: the locked drawer -----
  function tryDrawer(state, game) {
    if (state.locksOpen.drawer) {
      game.showText("🗄 The open drawer",
        "<div class='big-art' aria-hidden='true'>⟳</div>" +
        "<p>The drawer hangs open. The crank handle and its note are in your inventory.</p>");
      return;
    }
    if (!window.Vault.inventory.hasItem(state, "brassKey")) {
      window.Vault.audio.play("lockedRattle");
      // No close-up is open here; shake the drawer itself, not a hidden card.
      window.Vault.room.shakeElement(document.getElementById("hot-drawer"));
      game.say("Locked. The keyhole is brass, gear-toothed — it wants a matching key, " +
        "and the room has not given you one yet.");
      return;
    }
    state.locksOpen.drawer = true;
    window.Vault.audio.play("drawerSlide");
    game.give("crank");
    game.give("drawerNote");
    game.recordClue("drawerNote");
    game.progress();
    game.say("The brass key turns like it was cut yesterday. The drawer slides open: " +
      "an iron crank handle, and a note — “Dials remember the shelf, tallest to shortest.”");
    game.refresh();
  }

  // ----- Lock 3: the dial door -----
  function renderMiniDials(state) {
    state.dials.forEach(function (symbolIndex, i) {
      document.getElementById("mini-dial-" + i).textContent = DIAL_SYMBOLS[symbolIndex].glyph;
    });
  }

  function openDoorCloseup(state, game) {
    if (state.locksOpen.door) { game.showWin(); return; }
    var hasCrank = window.Vault.inventory.hasItem(state, "crank");
    var units = state.dials.map(function (symbolIndex, i) {
      var sym = DIAL_SYMBOLS[symbolIndex];
      return "<div class='dial-unit'>" +
        "<button type='button' data-dial='" + i + "' data-step='1' aria-label='Turn dial " + (i + 1) + " forward'>▲</button>" +
        "<span class='dial-face' id='dial-face-" + i + "'><b>" + sym.glyph + "</b><small>" + sym.name + "</small></span>" +
        "<button type='button' data-dial='" + i + "' data-step='-1' aria-label='Turn dial " + (i + 1) + " back'>▼</button>" +
        "<span class='dial-pos'>DIAL " + (i + 1) + "</span></div>";
    }).join("");

    var intro = state.crankFitted
      ? "<p>The crank is fitted. Set the three dials in the order the room remembers, then turn.</p>"
      : hasCrank
        ? "<p>Three symbol dials and an empty crank socket. The dials will not move until the crank is fitted.</p>"
        : "<p>Three symbol dials and an empty crank socket. Something in this room fits that socket — find it first.</p>";

    window.Vault.room.openOverlay("🚪 Lock 3 · The dial door",
      intro +
      "<div class='dial-row'>" + units + "</div>" +
      "<p id='dial-reading'>Dials read: <b>" + dialNames(state.dials) + "</b></p>" +
      (state.crankFitted
        ? "<button type='button' class='action-btn' id='btn-turn-crank'>⟳ Turn the crank</button>"
        : "<button type='button' class='action-btn' id='btn-fit-crank'" + (hasCrank ? "" : " disabled") + ">Fit the crank handle</button>") +
      "<p class='feedback' id='dial-feedback'></p>");

    function feedback(text, ok) {
      var el = document.getElementById("dial-feedback");
      if (!el) return;
      el.textContent = text;
      el.className = "feedback " + (ok ? "good" : "bad");
    }
    function drawDials() {
      if (!document.getElementById("dial-reading")) return;
      state.dials.forEach(function (symbolIndex, i) {
        var sym = DIAL_SYMBOLS[symbolIndex];
        document.getElementById("dial-face-" + i).innerHTML =
          "<b>" + sym.glyph + "</b><small>" + sym.name + "</small>";
      });
      document.getElementById("dial-reading").innerHTML =
        "Dials read: <b>" + dialNames(state.dials) + "</b>";
      renderMiniDials(state);
    }
    document.querySelectorAll("[data-dial]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.escaped || state.locksOpen.door) return; // terminal: sealed
        if (!state.crankFitted) {
          window.Vault.audio.play("lockedRattle");
          feedback("The dials are seized. Fit the crank first.", false);
          return;
        }
        turnDial(state, Number(btn.getAttribute("data-dial")), Number(btn.getAttribute("data-step")));
        window.Vault.audio.play("dialTurn");
        feedback("", true);
        drawDials();
      });
    });
    var fitBtn = document.getElementById("btn-fit-crank");
    if (fitBtn) fitBtn.addEventListener("click", function () {
      if (state.escaped || state.locksOpen.door) return;
      state.crankFitted = true;
      window.Vault.audio.play("crankFit");
      game.progress();
      game.say("The crank seats into the socket with a heavy click. Now the dials can turn.");
      game.refresh();
      openDoorCloseup(state, game);
    });
    var turnBtn = document.getElementById("btn-turn-crank");
    if (turnBtn) turnBtn.addEventListener("click", function () {
      if (state.escaped || state.locksOpen.door) return; // no re-triggering the win
      if (checkDials(state.dials)) {
        state.locksOpen.door = true;
        window.Vault.audio.play("doorCreak");
        game.progress();
        game.refresh();
        game.win();
      } else {
        window.Vault.audio.play("denied");
        window.Vault.room.shakeOverlay();
        feedback("✗ " + dialNames(state.dials) + " — the mechanism grinds and refuses. " +
          "The order is wrong.", false);
      }
    });
    drawDials();
  }

  window.Vault = window.Vault || {};
  window.Vault.locks = {
    SAFE_CODE: SAFE_CODE,
    DIAL_SYMBOLS: DIAL_SYMBOLS,
    DIAL_SOLUTION: DIAL_SOLUTION,
    checkKeypad: checkKeypad,
    checkDials: checkDials,
    turnDial: turnDial,
    dialNames: dialNames,
    openSafeCloseup: openSafeCloseup,
    tryDrawer: tryDrawer,
    openDoorCloseup: openDoorCloseup,
    renderMiniDials: renderMiniDials
  };
})();

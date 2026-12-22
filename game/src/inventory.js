// inventory.js — the things the player has found, shown in the bar under the room.
// Items are kept after use (a found thing stays found); selecting one reads its story.
(function () {
  "use strict";

  var ITEMS = {
    brassKey: {
      icon: "🗝",
      name: "Brass Key",
      story: "A heavy brass key from the safe, its teeth filed like tiny gear cogs. " +
        "Somewhere in this room is a keyhole that wants it."
    },
    safeNote: {
      icon: "✉",
      name: "Safe Note",
      story: "“The drawer keeps what the door is missing. Mind the shelf — " +
        "it remembers the order of things.”"
    },
    crank: {
      icon: "⟳",
      name: "Crank Handle",
      story: "An iron crank from the drawer. The dial door has a socket shaped exactly like this."
    },
    drawerNote: {
      icon: "✉",
      name: "Drawer Note",
      story: "“Fit the crank. Then let the dials remember the shelf — tallest to shortest — and turn.”"
    }
  };

  function renderInventory(state, onSelect) {
    var slots = document.getElementById("inventory-slots");
    var empty = document.getElementById("inventory-empty");
    slots.innerHTML = "";
    empty.style.display = state.inventory.length ? "none" : "";
    state.inventory.forEach(function (id) {
      var item = ITEMS[id];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (state.selectedItem === id ? " selected" : "");
      // A plain button: role=listitem would override the button semantics.
      btn.setAttribute("aria-label", item.name + " — examine");
      btn.innerHTML = "<span class='inv-icon' aria-hidden='true'>" + item.icon + "</span><span>" + item.name + "</span>";
      btn.addEventListener("click", function () { onSelect(id); });
      slots.appendChild(btn);
    });
  }

  // Adds an item once; returns true only the first time, so callers can celebrate.
  function giveItem(state, id) {
    if (state.inventory.indexOf(id) !== -1) return false;
    state.inventory.push(id);
    return true;
  }

  function hasItem(state, id) {
    return state.inventory.indexOf(id) !== -1;
  }

  window.Vault = window.Vault || {};
  window.Vault.inventory = {
    ITEMS: ITEMS,
    renderInventory: renderInventory,
    giveItem: giveItem,
    hasItem: hasItem
  };
})();

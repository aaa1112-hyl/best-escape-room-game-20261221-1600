// clues.js — the puzzle chain's written evidence: what each examination reveals,
// the journal entries it records, and the escalating hints for every stage.
(function () {
  "use strict";

  // The four clues that count toward the Clues statistic. Each is recorded once:
  // when first read, or — for the two notes — when unlocking first reveals it.
  // Re-reading never double-counts. The close-ups show the evidence and the
  // journal records where to look again — neither counts the stripes nor
  // sorts the books for the player. That full deduction is the last hint's
  // job, and only the last hint's.
  var CLUES = {
    painting: {
      journal: "Painting “Four Towers”: four towers over a dusk sea, each wearing a different number of red stripes.",
      title: "🖼 “Four Towers”",
      body:
        "<div class='examine-towers' aria-hidden='true'>" +
        "<span class='examine-tower' style='height:150px'><i></i><i></i><i></i></span>" +
        "<span class='examine-tower' style='height:128px'><i></i></span>" +
        "<span class='examine-tower' style='height:166px'><i></i><i></i><i></i><i></i></span>" +
        "<span class='examine-tower' style='height:140px'><i></i><i></i></span></div>" +
        "<p>Four striped towers over a dusk sea. Look closer: the red bands are painted " +
        "with unusual care, and no two towers wear the same count. Count them tower by " +
        "tower, left to right — something in this room is listening for four digits.</p>"
    },
    books: {
      journal: "Bookshelf: three signed volumes — STAR, WAVE, MOON — and no two stand the same height.",
      title: "📚 The bookshelf",
      body:
        "<div class='examine-books' aria-hidden='true'>" +
        "<span class='examine-book' style='height:118px;background:linear-gradient(#7e2440,#5c1830)'><b>★</b><small>STAR</small></span>" +
        "<span class='examine-book' style='height:176px;background:linear-gradient(#1f5f7a,#14425a)'><b>≈</b><small>WAVE</small></span>" +
        "<span class='examine-book' style='height:146px;background:linear-gradient(#4a3577,#322255)'><b>☾</b><small>MOON</small></span></div>" +
        "<p>Three clothbound volumes stand apart from the rest, each stamped with a sign — " +
        "and no two stand the same height. The shelf remembers an order; something in " +
        "this room will want the signs read tallest to shortest.</p>"
    },
    safeNote: {
      journal: "Note in the safe: “The drawer keeps what the door is missing.”",
      title: "✉ A note in the safe",
      body:
        "<div class='big-art' aria-hidden='true'>✉</div>" +
        "<p class='clue-quote'>“The drawer keeps what the door is missing. " +
        "Mind the shelf — it remembers the order of things.”</p>" +
        "<p>The handwriting is the clockmaker's: precise, unhurried, pleased with itself.</p>"
    },
    drawerNote: {
      journal: "Note in the drawer: “Dials remember the shelf — tallest to shortest.”",
      title: "✉ A note in the drawer",
      body:
        "<div class='big-art' aria-hidden='true'>✉</div>" +
        "<p class='clue-quote'>“Fit the crank. Then let the dials remember the shelf — " +
        "tallest to shortest — and turn.”</p>" +
        "<p>Under the note lies the crank handle, heavy and cold.</p>"
    }
  };

  // Flavor examinations: atmosphere and gentle misdirection, not counted as clues.
  var EXAMINATIONS = {
    window: {
      title: "🌙 The window",
      body: "<div class='big-art' aria-hidden='true'>☾</div>" +
        "<p>Moonlight over tiled roofs. The latch is painted shut — the clockmaker " +
        "clearly intended the door to be the only way out.</p>"
    },
    clock: {
      title: "🕰 The stopped clock",
      body: "<div class='big-art' aria-hidden='true'>🕛</div>" +
        "<p>Both hands tremble just shy of twelve. It has been two minutes to midnight " +
        "for a very long time. Whatever code this room keeps, it is not the time.</p>"
    }
  };

  // Hints escalate per stage: a nudge, a pointer, then nearly the answer.
  // Only a newly revealed level counts toward the Hints statistic; re-asking
  // once a ladder is exhausted re-reads its last hint for free. The stall
  // offer itself is free too. Each stage's ladder is independent.
  var HINTS = {
    safe: [
      "Something in this room is a four-digit number wearing a disguise. Look at the walls.",
      "The painting's towers are striped. Count the red bands on each, left to right.",
      "Three, one, four, two. Try 3-1-4-2 on the safe's keypad."
    ],
    drawer: [
      "The safe was guarding more than a note. Check your inventory.",
      "A brass key and a locked drawer, in the same room. The room is not subtle.",
      "Click the locked desk drawer — the brass key from the safe opens it."
    ],
    door: [
      "The door is missing a handle, and something must say what order its dials want.",
      "Fit the crank from the drawer, then think about the bookshelf: three signed books, three dials.",
      "Tallest to shortest on the shelf is WAVE, MOON, STAR. Set ≈ ☾ ★, then turn the crank."
    ],
    escaped: ["You are already out. The night air suits you."]
  };

  // The objective line for each stage of the chain.
  var OBJECTIVES = {
    safe: "Open Lock 1, the keypad safe. Its code is somewhere in this room — in plain sight.",
    drawer: "The safe gave up a brass key. Lock 2, the desk drawer, is waiting for it.",
    door: "Fit the crank to Lock 3, the dial door — then set its three dials in the order the room remembers.",
    escaped: "You escaped the clockmaker's vault. 🎉"
  };

  window.Vault = window.Vault || {};
  window.Vault.clues = {
    CLUES: CLUES,
    EXAMINATIONS: EXAMINATIONS,
    HINTS: HINTS,
    OBJECTIVES: OBJECTIVES,
    totalClues: Object.keys(CLUES).length
  };
})();

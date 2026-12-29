/* Draws the boards and runs the interactive parts. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /** Fills an element with a board. marks: {parent, clash, attacked, line} hold tests of (row, column). */
  function draw(target, board, marks, onClick) {
    const n = board.length;
    const focused = target.contains(document.activeElement)
      ? [...target.children].indexOf(document.activeElement) : -1;
    target.classList.add("board");
    target.style.setProperty("--n", n);
    target.replaceChildren();
    for (let row = 0; row < n; row++) {
      for (let column = 0; column < n; column++) {
        const square = document.createElement(onClick ? "button" : "div");
        const queen = board[row] === column;
        const names = ["sq"];
        if ((row + column) % 2) names.push("dark");
        if (queen) names.push("queen");
        for (const name in marks) if (marks[name](row, column)) names.push(name);
        square.className = names.join(" ");
        if (onClick) {
          square.type = "button";
          square.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (column + 1) +
            (queen ? ", queen" : "") + (names.includes("clash") ? ", under attack" : ""));
          square.addEventListener("click", () => onClick(row, column));
        }
        target.append(square);
      }
    }
    if (!onClick) {
      target.setAttribute("role", "img");
      target.setAttribute("aria-label", n + " by " + n + " board. Queen columns by row: " +
        board.map((c) => (c < 0 ? "none" : c + 1)).join(", "));
    }
    if (focused >= 0 && target.children[focused]) target.children[focused].focus();
  }

  const inPairs = (pairs, row) => pairs.some((pair) => pair.includes(row));
  const setStatus = (element, text, kind) => {
    element.textContent = text;
    element.className = "status" + (kind ? " " + kind : "");
  };
  const count = (number, word) => number + " " + word + (number === 1 ? "" : "s");

  const middleColumn = (last, column) => column === Math.floor(last / 2) || column === Math.ceil(last / 2);

  /* Boards written in the page as data-board="1,3,0,2" */
  document.querySelectorAll("[data-board]").forEach((element) => {
    const board = element.dataset.board.split(",").map(Number);
    const parents = "parents" in element.dataset ? Queens.parentRows(board) : [];
    const clashes = Queens.conflicts(board);
    // data-diagonals shades each long diagonal that has a queen on a middle square
    const last = board.length - 1;
    const middle = [Math.floor(last / 2), Math.ceil(last / 2)].filter((r) => middleColumn(last, board[r]));
    const shaded = "diagonals" in element.dataset ? middle : [];
    draw(element, board, {
      line: (r, c) => shaded.some((m) => (m === board[m] && r === c) || (m + board[m] === last && r + c === last)),
      parent: (r, c) => board[r] === c && parents.includes(r),
      clash: (r, c) => board[r] === c && inPairs(clashes, r),
    });
  });

  /* Place your own queens */
  if ($("play-board")) {
    let queens = [];
    const reset = () => { queens = new Array(Number($("play-size").value)).fill(-1); show(); };

    const show = (message) => {
      const clashes = Queens.conflicts(queens);
      const placed = queens.filter((c) => c >= 0).length;
      const attacked = (row, column) => queens.some((c, r) => c >= 0 &&
        (r === row || c === column || Math.abs(c - column) === Math.abs(r - row)));
      draw($("play-board"), queens, {
        clash: (r, c) => queens[r] === c && inPairs(clashes, r),
        attacked: (r, c) => queens[r] !== c && $("play-dots").checked && attacked(r, c),
      }, (row, column) => {
        queens[row] = queens[row] === column ? -1 : column;
        show();
      });
      if (message) setStatus($("play-status"), message, "bad");
      else if (clashes.length) setStatus($("play-status"), "The red queens attack each other. Move one of them.", "bad");
      else if (placed === queens.length) setStatus($("play-status"), "Solved! No queen attacks another.", "good");
      else setStatus($("play-status"), count(placed, "queen") + " placed, " + (queens.length - placed) + " to go.");
    };

    $("play-size").addEventListener("change", reset);
    $("play-dots").addEventListener("change", () => show());
    $("play-clear").addEventListener("click", reset);
    $("play-hint").addEventListener("click", () => {
      const answer = Queens.complete(queens);
      if (!answer) {
        show("These queens can't be part of a solution. Take one off and try again.");
        return;
      }
      const row = queens.findIndex((c) => c < 0);
      if (row >= 0) queens[row] = answer[row];
      show();
    });
    $("play-finish").addEventListener("click", () => {
      const answer = Queens.complete(queens);
      if (answer) { queens = answer; show(); }
      else show("These queens can't be part of a solution. Take one off and try again.");
    });
    reset();
  }

  /* Take a queen off a solution */
  if ($("grow-board")) {
    let boards = [];
    let index = 0;
    let picked = -1;

    const show = () => {
      const board = boards[index];
      const parents = Queens.parentRows(board);
      const smaller = picked < 0 ? null : Queens.removeQueen(board, picked);
      const clashes = smaller ? Queens.conflicts(smaller) : [];
      draw($("grow-board"), board, {
        parent: (r, c) => board[r] === c && parents.includes(r),
        line: (r, c) => picked >= 0 && (r === picked || c === board[picked]),
      }, (row, column) => {
        if (board[row] !== column) return;
        picked = picked === row ? -1 : row;
        show();
      });
      drawArray($("grow-array"), board, { out: (p) => p === picked });
      $("grow-result").hidden = !smaller;
      if (smaller) {
        drawArray($("grow-small-array"), smaller, {
          clash: (p) => inPairs(clashes, p),
          lowered: (p) => board[p < picked ? p : p + 1] > board[picked],
        });
        draw($("grow-small"), smaller, { clash: (r, c) => smaller[r] === c && inPairs(clashes, r) });
      }
      $("grow-place").textContent = "Solution " + (index + 1) + " of " + boards.length;
      if (!smaller) {
        setStatus($("grow-status"), parents.length
          ? "This solution has " + count(parents.length, "parent queen") + ", outlined in green. Click a queen to take it off."
          : "This solution is an orphan: no queen can come off and leave a solution. Click any queen to check.");
      } else if (clashes.length) {
        setStatus($("grow-status"), "Not a solution. Closing up the row and column put the red queens on one diagonal.", "bad");
      } else {
        setStatus($("grow-status"), "The smaller board is a solution too, so it is a parent.", "good");
      }
    };

    const load = () => {
      boards = Queens.fundamental(Number($("grow-size").value));
      index = 0;
      picked = -1;
      show();
    };
    const step = (by) => {
      index = (index + by + boards.length) % boards.length;
      picked = -1;
      show();
    };

    $("grow-size").addEventListener("change", load);
    $("grow-back").addEventListener("click", () => step(-1));
    $("grow-next").addEventListener("click", () => step(1));
    load();
  }

  /* Watch the search */
  if ($("search-board")) {
    const steps = Queens.searchSteps(6, 1000);
    let at = 0;
    let timer = 0;

    const show = () => {
      const step = steps[at];
      draw($("search-board"), step.board, {
        line: (r) => step.kind === "blocked" && r === step.row,
      });
      const text = {
        place: "Row " + (step.row + 1) + ": this square is safe, so put a queen here.",
        blocked: "Row " + (step.row + 1) + ": no safe square is left to try. Go back a row and move that queen.",
        solved: "Every row has a queen. That's a solution.",
      }[step.kind];
      setStatus($("search-status"), "Step " + (at + 1) + " of " + steps.length + ". " + text,
        step.kind === "solved" ? "good" : "");
      $("search-back").disabled = at === 0;
      $("search-next").disabled = at === steps.length - 1;
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
      $("search-run").textContent = "Play";
    };
    const move = (by) => {
      at = Math.min(steps.length - 1, Math.max(0, at + by));
      show();
      if (at === steps.length - 1) stop();
    };

    $("search-back").addEventListener("click", () => { stop(); move(-1); });
    $("search-next").addEventListener("click", () => { stop(); move(1); });
    $("search-run").addEventListener("click", () => {
      if (timer) { stop(); return; }
      if (at === steps.length - 1) at = 0;
      $("search-run").textContent = "Pause";
      show();
      timer = setInterval(() => move(1), 700);
    });
    show();
  }
})();

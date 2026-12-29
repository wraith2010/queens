/*
 * N-queens logic shared by every page. A board is an array: board[row] = column,
 * counting from 0. A row with no queen holds -1.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Queens = factory();
})(this, function () {
  "use strict";

  /** Every solution for the board size, by backtracking. */
  function solve(n) {
    const solutions = [];
    const board = new Array(n);
    (function place(row, columns, left, right) {
      if (row === n) {
        solutions.push(board.slice());
        return;
      }
      let safe = ((1 << n) - 1) & ~(columns | left | right);
      while (safe) {
        const queen = safe & -safe;
        safe ^= queen;
        board[row] = 31 - Math.clz32(queen);
        place(row + 1, columns | queen, (left | queen) << 1, (right | queen) >> 1);
      }
    })(0, 0, 0, 0);
    return solutions;
  }

  /** The eight mirrors and rotations of a full board, some of which may be equal. */
  function symmetries(board) {
    const n = board.length;
    const all = [];
    let current = board;
    for (let turn = 0; turn < 4; turn++) {
      const turned = new Array(n);
      current.forEach((column, row) => { turned[column] = n - 1 - row; });
      all.push(turned, turned.slice().reverse());
      current = turned;
    }
    return all;
  }

  function compare(a, b) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  }

  /** The lowest ordered of a board's mirrors and rotations. */
  function canonical(board) {
    return symmetries(board).reduce((low, b) => (compare(b, low) < 0 ? b : low));
  }

  /** One board for each set of mirrors and rotations. */
  function fundamental(n) {
    return solve(n).filter((board) => compare(board, canonical(board)) === 0);
  }

  /** Pairs of rows whose queens attack each other. Rows without a queen are skipped. */
  function conflicts(board) {
    const pairs = [];
    for (let a = 0; a < board.length; a++) {
      for (let b = a + 1; b < board.length; b++) {
        if (board[a] < 0 || board[b] < 0) continue;
        const across = Math.abs(board[a] - board[b]);
        if (across === 0 || across === b - a) pairs.push([a, b]);
      }
    }
    return pairs;
  }

  function isSolution(board) {
    return board.every((column) => column >= 0) && conflicts(board).length === 0;
  }

  /** The board left when one queen goes, along with its row and column. */
  function removeQueen(board, row) {
    const gone = board[row];
    return board.filter((_, r) => r !== row).map((c) => (c > gone ? c - 1 : c));
  }

  /** Rows whose queen can be removed to leave a smaller solution. */
  function parentRows(board) {
    return board.map((_, row) => row).filter((row) => isSolution(removeQueen(board, row)));
  }

  /**
   * For each board, which of the smaller boards can be reached by taking one queen
   * out and moving at most one other. Mirrors and rotations of the smaller boards count.
   * Returns a list of indexes into smaller for each board.
   */
  function relatives(boards, smaller) {
    const owners = new Map();
    smaller.forEach((board, index) => symmetries(board).forEach((turned) => turned.forEach((_, row) => {
      const key = removeQueen(turned, row).join();
      if (!owners.has(key)) owners.set(key, new Set());
      owners.get(key).add(index);
    })));
    return boards.map((board) => {
      const found = new Set();
      board.forEach((_, first) => {
        const rest = removeQueen(board, first);
        for (let second = first; second < rest.length; second++) {
          (owners.get(removeQueen(rest, second).join()) || []).forEach((index) => found.add(index));
        }
      });
      return [...found].sort((a, b) => a - b);
    });
  }

  /** A solution that keeps the queens already placed, or null if there is none. */
  function complete(board) {
    const n = board.length;
    if (conflicts(board).length) return null;
    const result = board.slice();
    const free = (row, column) => result.every((c, r) =>
      c < 0 || r === row || (c !== column && Math.abs(c - column) !== Math.abs(r - row)));
    return (function fill(row) {
      while (row < n && result[row] >= 0) row++;
      if (row === n) return true;
      for (let column = 0; column < n; column++) {
        if (!free(row, column)) continue;
        result[row] = column;
        if (fill(row + 1)) return true;
        result[row] = -1;
      }
      return false;
    })(0) ? result : null;
  }

  /** The search as a list of steps: place, blocked or solved, each with the board so far. */
  function searchSteps(n, limit) {
    const steps = [];
    const board = new Array(n).fill(-1);
    (function place(row) {
      if (row === n) {
        steps.push({ kind: "solved", row: row - 1, board: board.slice() });
        return true;
      }
      for (let column = 0; column < n; column++) {
        board[row] = column;
        const clash = conflicts(board).length > 0;
        if (!clash) {
          steps.push({ kind: "place", row, board: board.slice() });
          if (steps.length >= limit || place(row + 1)) return true;
        }
        board[row] = -1;
      }
      if (row > 0) steps.push({ kind: "blocked", row, board: board.slice() });
      return steps.length >= limit;
    })(0);
    return steps;
  }

  return {
    solve, symmetries, canonical, fundamental, conflicts, isSolution,
    removeQueen, parentRows, relatives, complete, searchSteps,
  };
});

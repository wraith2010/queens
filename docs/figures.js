/* Draws the arrays on every page and the figures in the paper. */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  function el(name, attributes, text) {
    const node = document.createElementNS(NS, name);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svg(target, width, height, label) {
    const root = el("svg", { viewBox: "0 0 " + width + " " + height, role: "img", "aria-label": label });
    root.style.maxWidth = width + "px";
    target.replaceChildren(root);
    return root;
  }

  /**
   * An array as a row of cells, with each position above its value. marks hold
   * tests of the position: out (being removed), lowered (dropped by 1), clash.
   */
  function drawArray(target, values, marks) {
    target.classList.add("array");
    target.setAttribute("role", "img");
    target.setAttribute("aria-label", "Array: " + values.map((v) => (v < 0 ? "empty" : v)).join(", "));
    target.replaceChildren(...values.map((value, position) => {
      const cell = document.createElement("span");
      cell.className = "cell";
      for (const name in marks) if (marks[name](position)) cell.classList.add(name);
      const index = document.createElement("small");
      index.textContent = position;
      const number = document.createElement("b");
      number.textContent = value < 0 ? "–" : value;
      cell.append(index, number);
      return cell;
    }));
  }

  if (typeof window !== "undefined") window.drawArray = drawArray;

  document.querySelectorAll("[data-array]").forEach((target) => {
    drawArray(target, target.dataset.array.split(",").map(Number));
  });

  /* Taking one entry out of an array, step by step */
  document.querySelectorAll("[data-removal]").forEach((target) => {
    const before = target.dataset.from.split(",").map(Number);
    const position = Number(target.dataset.removal);
    const gone = before[position];
    const after = Queens.removeQueen(before, position);
    const clashes = Queens.conflicts(after);
    const step = (text, values, marks) => {
      const label = document.createElement("p");
      label.textContent = text;
      const strip = document.createElement("div");
      drawArray(strip, values, marks);
      target.append(label, strip);
    };
    target.classList.add("steps");
    step("Take out the value " + gone + " at position " + position + ".", before, { out: (p) => p === position });
    step("Close the gap, then lower every value above " + gone + " by 1.", after, {
      lowered: (p) => before[p < position ? p : p + 1] > gone,
    });
    const verdict = clashes.length
      ? "Positions " + clashes[0][0] + " and " + clashes[0][1] + " are " + (clashes[0][1] - clashes[0][0]) +
        " apart, and so are their values. Those queens share a diagonal, so this is not a solution."
      : "No two values are as far apart as their positions, so this is a solution: a parent.";
    step(verdict, after, { clash: (p) => clashes.some((pair) => pair.includes(p)) });
  });

  /* Lemma 1: what a removal does to a pair one step off a diagonal */
  document.querySelectorAll("[data-pair]").forEach((target) => {
    const [position, value] = target.dataset.pair.split(",").map(Number);
    const unit = 26;
    const pair = [[1, 1], [3, 4]];
    const root = svg(target, 6 * unit, 6 * unit, "A pair 2 positions and 3 values apart, with the removed queen at position " +
      position + ", value " + value);
    const at = (x) => x * unit + unit / 2;
    root.append(el("rect", { x: position * unit, y: 0, width: unit, height: 6 * unit, class: "band" }));
    root.append(el("rect", { x: 0, y: value * unit, width: 6 * unit, height: unit, class: "band" }));
    for (let i = 0; i <= 6; i++) {
      root.append(el("path", { d: "M0 " + i * unit + "H" + 6 * unit + "M" + i * unit + " 0V" + 6 * unit, class: "grid" }));
    }
    root.append(el("path", { d: "M" + at(1) + " " + at(1) + "L" + at(3) + " " + at(4), class: "tie" }));
    pair.forEach(([p, v]) => root.append(el("circle", { cx: at(p), cy: at(v), r: 8, class: "dot" })));
    root.append(el("path", {
      d: "M" + (at(position) - 6) + " " + (at(value) - 6) + "l12 12m0 -12l-12 12", class: "cross",
    }));
  });

  /* A small board from a list of squares, with a line between each pair of queens that attack */
  document.querySelectorAll("[data-squares]").forEach((target) => {
    const unit = 34;
    const queens = target.dataset.squares.split(";").map((square) => square.split(",").map(Number));
    const size = queens.length * unit;
    const at = (x) => x * unit + unit / 2;
    const root = svg(target, size, size, "Queens at (row, column) " + queens.map((q) => "(" + q.join(", ") + ")").join(", "));
    for (let i = 0; i <= queens.length; i++) {
      root.append(el("path", { d: "M0 " + i * unit + "H" + size + "M" + i * unit + " 0V" + size, class: "grid" }));
    }
    queens.forEach(([row, column], i) => queens.slice(i + 1).forEach(([r, c]) => {
      if (row === r || column === c || Math.abs(row - r) === Math.abs(column - c)) {
        root.append(el("path", { d: "M" + at(column) + " " + at(row) + "L" + at(c) + " " + at(r), class: "cross" }));
      }
    }));
    queens.forEach(([row, column]) => root.append(el("circle", { cx: at(column), cy: at(row), r: 9, class: "dot" })));
  });

  /* Theorem 3: the array (2i + 2t) mod n plotted as value against position */
  const runs = document.getElementById("runs");
  if (runs) {
    const n = 19, t = 3, m = 9, unit = 20, left = 44, top = 14;
    const root = svg(runs, left + n * unit + 130, top + n * unit + 46,
      "Plot of the array for n = 19: three rising runs of values");
    const x = (p) => left + p * unit + unit / 2;
    const y = (v) => top + (n - 1 - v) * unit + unit / 2;
    for (let i = 0; i <= n; i++) {
      root.append(el("path", { d: "M" + left + " " + (top + i * unit) + "h" + n * unit +
        "M" + (left + i * unit) + " " + top + "v" + n * unit, class: "grid" }));
    }
    for (let i = 0; i < n; i += 3) {
      root.append(el("text", { x: x(i), y: top + n * unit + 18, "text-anchor": "middle" }, i));
      root.append(el("text", { x: left - 8, y: y(i) + 4, "text-anchor": "end" }, i));
    }
    root.append(el("text", { x: left + n * unit / 2, y: top + n * unit + 40, "text-anchor": "middle" }, "Position"));
    root.append(el("text", { x: 12, y: top + n * unit / 2, "text-anchor": "middle",
      transform: "rotate(-90 12 " + (top + n * unit / 2) + ")" }, "Value"));
    const values = Array.from({ length: n }, (_, i) => (2 * i + 2 * t) % n);
    [[0, m - t], [m - t + 1, 2 * m - t], [2 * m - t + 1, 2 * m]].forEach(([from, to], run) => {
      const points = [];
      for (let p = from; p <= to; p++) points.push(x(p) + " " + y(values[p]));
      root.append(el("path", { d: "M" + points.join("L"), class: "run s" + (run + 1) }));
      for (let p = from; p <= to; p++) {
        const dot = el("circle", { cx: x(p), cy: y(values[p]), r: 6, class: "point s" + (run + 1) });
        dot.append(el("title", {}, "Position " + p + ", value " + values[p]));
        root.append(dot);
        if ([0, 2 * m, 2 * t - 1].includes(values[p])) {
          root.append(el("circle", { cx: x(p), cy: y(values[p]), r: 11, class: "ring" }));
        }
      }
    });
    const side = left + n * unit + 12;
    [["First run", values[m - t], "s1"], ["Second run", 9, "s2"], ["Third run", 2, "s3"]].forEach(([name, value, tone]) => {
      root.append(el("circle", { cx: side + 5, cy: y(value), r: 5, class: "point " + tone }));
      root.append(el("text", { x: side + 16, y: y(value) + 4 }, name));
    });
  }

  /**
   * A line chart of shares. chart: {label, first, top, step, right, lines: [{name, tone, shares}]}, where
   * first is the smallest board size (7 if left out) and a share of null means no point at that size.
   * The caption's note shows the values for the board size pointed at.
   */
  function drawShares(target, note, chart) {
    const first = chart.first || 7;
    const sizes = chart.lines[0].shares.length;
    const width = 700, height = 330, left = 48, top = 16, bottom = 48, right = chart.right;
    const root = svg(target, width, height, chart.label);
    const x = (n) => left + (n - first) * (width - left - right) / (sizes - 1);
    const y = (share) => top + (chart.top - share) * (height - top - bottom) / chart.top;
    for (let share = 0; share <= chart.top + 0.0001; share += chart.step) {
      root.append(el("path", { d: "M" + left + " " + y(share) + "H" + (width - right), class: "grid" }));
      root.append(el("text", { x: left - 8, y: y(share) + 4, "text-anchor": "end" }, Math.round(share * 100) + "%"));
    }
    for (let n = first; n < first + sizes; n += sizes > 9 ? 2 : 1) {
      root.append(el("text", { x: x(n), y: height - bottom + 20, "text-anchor": "middle" }, n));
    }
    root.append(el("text", { x: (left + width - right) / 2, y: height - 6, "text-anchor": "middle" }, "Board size n"));
    [...chart.lines].reverse().forEach((line) => {
      const points = line.shares.map((s, i) => [x(i + first), s]).filter((point) => point[1] !== null)
        .map((point) => [point[0], y(point[1])]);
      root.append(el("path", { d: "M" + points.map((point) => point.join(" ")).join("L"), class: "run " + line.tone }));
      points.forEach((point) => root.append(el("circle", { cx: point[0], cy: point[1], r: 4, class: "point " + line.tone })));
      root.append(el("text", { x: width - right + 12, y: points.at(-1)[1] + 4 }, line.name));
    });
    const guide = el("path", { d: "M0 0", class: "guide" });
    root.append(guide);
    const rest = note.textContent;
    for (let i = 0; i < sizes; i++) {
      const half = (x(first + 1) - x(first)) / 2;
      const hit = el("rect", { x: x(i + first) - half, y: top, width: 2 * half, height: height - top - bottom, class: "hit", tabindex: 0,
        "aria-label": "n = " + (i + first) + ": " + chart.lines.filter((l) => l.shares[i] !== null).map((l) => l.name + " " + (100 * l.shares[i]).toFixed(1) + "%").join(", ") });
      const enter = () => {
        guide.setAttribute("d", "M" + x(i + first) + " " + top + "V" + (height - bottom));
        note.textContent = hit.getAttribute("aria-label");
      };
      const leave = () => { guide.setAttribute("d", "M0 0"); note.textContent = rest; };
      hit.addEventListener("pointerenter", enter);
      hit.addEventListener("focus", enter);
      hit.addEventListener("pointerleave", leave);
      hit.addEventListener("blur", leave);
      root.append(hit);
    }
  }

  /* Shares of solutions with a parent, and with a queen in a corner */
  const shares = document.getElementById("shares");
  if (shares) {
    const all = [40, 92, 352, 724, 2680, 14200, 73712, 365596, 2279184, 14772512, 95815104];
    const share = (counts) => counts.map((count, i) => count / all[i]);
    drawShares(shares, document.getElementById("shares-note"), {
      label: "Line chart. The share of solutions with a parent falls from 50 percent at n = 7 to 18 percent at n = 17.",
      top: 0.6, step: 0.2, right: 140,
      lines: [
        { name: "Has a parent", tone: "s1",
          shares: share([20, 24, 172, 360, 600, 3464, 19104, 83048, 457352, 2812820, 17328832]) },
        { name: "Queen in a corner", tone: "s2",
          shares: share([16, 16, 112, 256, 384, 2000, 11040, 47568, 278064, 1744912, 10919088]) },
      ],
    });
  }

  /* Shares of arrays within one move of a smaller solution */
  const close = document.getElementById("close");
  if (close) {
    drawShares(close, document.getElementById("close-note"), {
      label: "Line chart. At n = 14, 97 percent of solutions are within one move of a smaller solution, " +
        "against 83 percent of arrays with one clash and 8 percent of random arrays.",
      top: 1, step: 0.25, right: 140,
      lines: [
        { name: "Solutions", tone: "s1", shares: [1, 1, 1, 720 / 724, 2652 / 2680, 13982 / 14200, 72166 / 73712, 354504 / 365596] },
        { name: "One clash", tone: "s2",
          shares: [1, 1, 3312 / 3376, 14364 / 14404, 63608 / 67656, 307536 / 346088, 1666136 / 1910080, 9358644 / 11312468] },
        { name: "Random arrays", tone: "s3", shares: [0.6396, 0.7850, 0.6508, 0.5711, 0.3158, 0.1941, 0.1328, 0.0821] },
      ],
    });
  }

  /* Shares of half-turn solutions with a parent, for even and odd sizes from n = 14 */
  const halfTurn = document.getElementById("half-turn");
  if (halfTurn) {
    const total = [420, 1240, 3000, 8152, 18104, 44184, 144620, 375664, 1250692, 3581240, 11675080, 34132592];
    const parent = [32, 176, 108, 864, 576, 3512, 3772, 24028, 22680, 178372, 179260, 1324136];
    const share = (odd) => total.map((count, i) => (i % 2 === odd ? parent[i] / count : null));
    drawShares(halfTurn, document.getElementById("half-turn-note"), {
      label: "Line chart. From n = 15 to 25, half-turn solutions of odd size have a parent more often than those of even size.",
      first: 14, top: 0.15, step: 0.05, right: 90,
      lines: [{ name: "Odd n", tone: "s1", shares: share(1) }, { name: "Even n", tone: "s2", shares: share(0) }],
    });
  }

  /* n = 14: how often the queen on each square can be removed. One quarter of the board; the rest mirrors it. */
  const heat = document.getElementById("heat");
  if (heat) {
    const queens = [
      [11892, 16488, 23024, 27494, 32163, 34760, 36977], [16488, 21100, 25812, 27610, 30144, 30457, 31187],
      [23024, 25812, 26074, 26810, 26827, 27181, 27070], [27494, 27610, 26810, 25310, 25328, 25094, 25152],
      [32163, 30144, 26827, 25328, 23176, 22659, 22501], [34760, 30457, 27181, 25094, 22659, 21612, 21035],
      [36977, 31187, 27070, 25152, 22501, 21035, 18876]];
    const removable = [
      [11892, 2457, 583, 173, 95, 54, 46], [2457, 552, 235, 105, 67, 47, 35], [583, 235, 110, 71, 64, 64, 48],
      [173, 105, 71, 60, 54, 56, 41], [95, 67, 64, 54, 56, 69, 72], [54, 47, 64, 56, 69, 82, 92], [46, 35, 48, 41, 72, 92, 86]];
    const bins = [[0.5, "All"], [0.1, "10% to 50%"], [0.02, "2% to 10%"], [0.005, "0.5% to 2%"], [0, "Under 0.5%"]];
    const unit = 26, size = 14 * unit;
    const root = svg(heat, size + 150, size + 2,
      "Map of a 14 by 14 board. Corner queens can always be removed, queens beside them sometimes, and the rest almost never.");
    for (let row = 0; row < 14; row++) {
      for (let column = 0; column < 14; column++) {
        const r = Math.min(row, 13 - row), c = Math.min(column, 13 - column);
        const share = removable[r][c] / queens[r][c];
        const square = el("rect", { x: column * unit + 1, y: row * unit + 1, width: unit - 2, height: unit - 2,
          class: "heat h" + bins.findIndex((bin) => share >= bin[0]) });
        square.append(el("title", {}, "Position " + row + ", value " + column + ": " + (100 * share).toFixed(2) + "% can be removed"));
        root.append(square);
      }
    }
    bins.forEach(([, name], i) => {
      root.append(el("rect", { x: size + 14, y: 4 + i * 28, width: 18, height: 18, class: "heat h" + i }));
      root.append(el("text", { x: size + 40, y: 18 + i * 28 }, name));
    });
  }

  /**
   * The family tree from n = 4 to n = 8. With moves, each orphan is also joined to one
   * relative: a smaller solution one move away.
   */
  function drawTree(tree, moves) {
    const width = 900, left = 58, gap = 108, side = 52;
    const root = svg(tree, width, 5 * gap - 30,
      "Family tree of the fundamental solutions from n = 4 to n = 8. " +
      (moves ? "With one move allowed, every solution is joined to n = 4." : "The line from n = 4 ends at n = 7."));
    const links = el("g", {});
    root.append(links);
    let above = new Map();
    for (let n = 4; n <= 8; n++) {
      const y = 8 + (n - 4) * gap;
      const nodes = Queens.fundamental(n).map((board) => {
        const parents = new Map();
        Queens.parentRows(board).forEach((row) => {
          const key = Queens.canonical(Queens.removeQueen(board, row)).join();
          if (above.has(key)) parents.set(key, above.get(key));
        });
        const from = [...parents.values()];
        const moved = moves && n > 4 && !from.length;
        if (moved) {
          const smaller = [...above.values()];
          const close = Queens.relatives([board], smaller.map((node) => node.board))[0].map((index) => smaller[index]);
          const next = close.reduce((a, b) => (b.joined < a.joined ? b : a));
          next.joined++;
          from.push(next);
        }
        return { board, from, moved, joined: 0, traced: n === 4 || from.some((p) => p.traced),
          order: from.length ? from.reduce((sum, p) => sum + p.x, 0) / from.length : 2000 };
      });
      nodes.sort((a, b) => a.order - b.order || Queens.symmetries(a.board).length - Queens.symmetries(b.board).length);
      const pitch = Math.min(70, (width - left) / nodes.length);
      root.append(el("text", { x: 0, y: y + side / 2 + 5 }, "n = " + n));
      nodes.forEach((node, i) => {
        node.x = left + i * pitch + side / 2;
        const kind = node.traced ? "traced" : node.from.length ? "child" : "orphan";
        node.from.forEach((parent) => links.append(el("path", {
          d: "M" + parent.x + " " + (y - gap + side) + "C" + parent.x + " " + (y - 26) + " " + node.x + " " + (y - gap + side + 30) + " " + node.x + " " + y,
          class: "link " + (parent.traced ? "traced" : "child") + (node.moved ? " moved" : ""),
        })));
        const group = el("g", { class: "node " + kind });
        group.append(el("title", {}, "[" + node.board.join(", ") + "] " +
          { traced: "traced back to n = 4", child: "has a parent, but no line back to n = 4", orphan: "orphan" }[kind] +
          (node.moved ? ", by one move" : "")));
        group.append(el("rect", { x: node.x - side / 2, y, width: side, height: side, rx: 4 }));
        const cell = (side - 8) / n;
        node.board.forEach((column, row) => group.append(el("circle", {
          cx: node.x - side / 2 + 4 + (column + 0.5) * cell, cy: y + 4 + (row + 0.5) * cell, r: Math.min(4, cell * 0.42),
        })));
        root.append(group);
      });
      above = new Map(nodes.map((node) => [node.board.join(), node]));
    }
  }
  /**
   * The family tree in steps of two sizes. Pointing at a board, or tapping it, shows only its line.
   */
  function drawSkippingTree(target, first, last) {
    const { width, height, nodes, labels } = Queens.skippingTree(first, last), links = [];
    const largest = nodes.filter((node) => node.n === last);
    const root = svg(target, width, height, "Family tree of the fundamental solutions for n = " + first + " to " + last +
      " in steps of two sizes. " + largest.filter((node) => node.traced).length + " of the " + largest.length +
      " solutions for n = " + last + " trace back to n = " + first + ".");
    root.classList.add("skipping");
    labels.forEach(({ x, y, text }) => root.append(el("text", { x, y }, text)));
    nodes.forEach((node) => node.from.forEach((parent) => {
      const top = parent.y + parent.side, middle = (top + node.y) / 2;
      const path = el("path", { d: "M" + parent.x + " " + top + "C" + parent.x + " " + middle + " " + node.x + " " + middle + " " + node.x + " " + node.y,
        class: "link " + (parent.traced ? "traced" : "child") });
      links.push({ path, parent, node });
      root.append(path);
    }));
    const owner = new Map();
    nodes.forEach((node) => {
      const { n, board, x, side } = node, kind = node.traced ? "traced" : node.from.length ? "child" : "orphan";
      node.group = el("g", { class: "node " + kind + (node.plain ? " plain" : "") });
      node.group.append(el("title", {}, "[" + board.join(", ") + "] " + (n === first ? "" :
        { traced: "traced back to n = " + first, child: "linked, but no line back to n = " + first, orphan: "no link to n = " + (n - 2) }[kind])));
      node.group.append(el("rect", { x: x - side / 2, y: node.y, width: side, height: side, rx: node.plain ? 1.5 : 4 }));
      const inset = side * 0.08, cell = (side - 2 * inset) / n;
      if (!node.plain) board.forEach((column, position) => node.group.append(el("circle", {
        cx: x - side / 2 + inset + (column + 0.5) * cell, cy: node.y + inset + (position + 0.5) * cell, r: Math.min(5, cell * 0.42),
      })));
      owner.set(node.group, node);
      root.append(node.group);
    });
    const reach = (node, next, found = new Set()) => {
      found.add(node);
      node[next].forEach((other) => reach(other, next, found));
      return found;
    };
    let kept = null;
    const show = (node) => {
      root.classList.toggle("following", Boolean(node));
      if (!node) return;
      const up = reach(node, "from"), down = reach(node, "to");
      nodes.forEach((other) => other.group.classList.toggle("on", up.has(other) || down.has(other)));
      links.forEach((link) => link.path.classList.toggle("on",
        (up.has(link.parent) && up.has(link.node)) || (down.has(link.parent) && down.has(link.node))));
    };
    const under = (event) => owner.get(event.target.closest(".node")) || null;
    root.addEventListener("pointerover", (event) => { if (event.pointerType === "mouse") show(under(event) || kept); });
    root.addEventListener("pointerleave", () => show(kept));
    root.addEventListener("click", (event) => {
      const node = under(event);
      kept = node === kept ? null : node;
      show(kept);
    });
  }
  if (document.getElementById("even-tree")) drawSkippingTree(document.getElementById("even-tree"), 4, 10);
  if (document.getElementById("odd-tree")) drawSkippingTree(document.getElementById("odd-tree"), 5, 11);

  if (document.getElementById("tree")) drawTree(document.getElementById("tree"), false);
  if (document.getElementById("moves-tree")) drawTree(document.getElementById("moves-tree"), true);
})();

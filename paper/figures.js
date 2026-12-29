/*
 * Writes the figures that are drawn from data: the family trees and the map of
 * removable queens. Run from anywhere with: node paper/figures.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const Queens = require("../docs/queens.js");

const out = path.join(__dirname, "generated");
fs.mkdirSync(out, { recursive: true });

function save(name, lines) {
  fs.writeFileSync(path.join(out, name), ["% Written by figures.js. Do not edit.", ...lines, ""].join("\n"));
}

const round = (x) => Number(x.toFixed(2));

/** The family tree from n = 4 to 8. With moves, each orphan is also joined to one relative. */
function tree(moves) {
  const width = 900, left = 58, gap = 108, side = 52;
  const links = [], nodes = [];
  let above = [];
  for (let n = 4; n <= 8; n++) {
    const y = (n - 4) * gap;
    const row = Queens.fundamental(n).map((board) => {
      const keys = new Set(Queens.parentRows(board).map((r) => Queens.canonical(Queens.removeQueen(board, r)).join()));
      const from = above.filter((node) => keys.has(node.board.join()));
      const moved = moves && n > 4 && !from.length;
      if (moved) {
        const close = Queens.relatives([board], above.map((node) => node.board))[0].map((i) => above[i]);
        const next = close.reduce((a, b) => (b.joined < a.joined ? b : a));
        next.joined++;
        from.push(next);
      }
      return { board, from, moved, joined: 0, traced: n === 4 || from.some((p) => p.traced),
        order: from.length ? from.reduce((sum, p) => sum + p.x, 0) / from.length : 2000 };
    });
    row.sort((a, b) => a.order - b.order || Queens.symmetries(a.board).length - Queens.symmetries(b.board).length);
    const pitch = Math.min(70, (width - left) / row.length);
    nodes.push(`\\node[anchor=east, font=\\small] at (54,${-(y + side / 2)}) {$n=${n}$};`);
    row.forEach((node, i) => {
      node.x = left + i * pitch + side / 2;
      const kind = node.traced ? "traced" : node.from.length ? "child" : "orphan";
      node.from.forEach((parent) => {
        const top = y - gap + side;
        const style = (parent.traced ? "tracedlink" : "childlink") + (node.moved ? ", movedlink" : "");
        links.push(`\\draw[${style}] (${round(parent.x)},${-top}) .. controls (${round(parent.x)},${-(y - 26)}) and ` +
          `(${round(node.x)},${-(top + 30)}) .. (${round(node.x)},${-y});`);
      });
      const corner = node.x - side / 2, cell = (side - 8) / n;
      nodes.push(`\\draw[${kind}] (${round(corner)},${-y}) rectangle +(${side},${-side});`);
      nodes.push("\\fill[ink] " + node.board.map((column, r) =>
        `(${round(corner + 4 + (column + 0.5) * cell)},${round(-(y + 4 + (r + 0.5) * cell))}) circle[radius=${round(Math.min(4, cell * 0.42))}]`
      ).join(" ") + ";");
    });
    above = row;
  }
  return ["\\begin{tikzpicture}[x=0.5pt, y=0.5pt,",
    "  tracedlink/.style={draw=accent, line width=1.3pt}, childlink/.style={draw=soft, line width=0.7pt},",
    "  movedlink/.style={dashed}, traced/.style={draw=accent, line width=1.6pt, rounded corners=1.5pt},",
    "  child/.style={draw=soft, line width=0.6pt, rounded corners=1.5pt},",
    "  orphan/.style={draw=soft, line width=0.6pt, dashed, rounded corners=1.5pt}]",
    ...links, ...nodes, "\\end{tikzpicture}"];
}

/** The family tree in steps of two sizes, as on the web page. */
function skippingTree(first, last) {
  const { nodes, labels } = Queens.skippingTree(first, last);
  const links = [], boards = [];
  for (const node of nodes) {
    const { n, board, x, y, side, plain } = node;
    for (const parent of node.from) {
      const top = parent.y + parent.side, middle = round(-(top + y) / 2);
      links.push(`\\draw[${parent.traced ? "tracedlink" : "childlink"}] (${round(parent.x)},${round(-top)}) .. controls ` +
        `(${round(parent.x)},${middle}) and (${round(x)},${middle}) .. (${round(x)},${round(-y)});`);
    }
    const kind = (node.traced ? "traced" : node.from.length ? "child" : "orphan") + (plain ? "small" : "");
    boards.push(`\\draw[${kind}] (${round(x - side / 2)},${round(-y)}) rectangle +(${round(side)},${round(-side)});`);
    if (plain) continue;
    const inset = side * 0.08, cell = (side - 2 * inset) / n;
    boards.push("\\fill[ink] " + board.map((column, r) =>
      `(${round(x - side / 2 + inset + (column + 0.5) * cell)},${round(-(y + inset + (r + 0.5) * cell))}) circle[radius=${round(Math.min(5, cell * 0.42))}]`
    ).join(" ") + ";");
  }
  const names = labels.map(({ x, y, text }) =>
    `\\node[anchor=base west, inner sep=0pt, font=\\footnotesize] at (${round(x)},${round(-y)}) {${text.replace(/n = (\d+)/, "$n = $1$")}};`);
  return ["\\begin{tikzpicture}[x=0.33pt, y=0.33pt,",
    "  tracedlink/.style={draw=accent, line width=0.35pt, opacity=0.75}, childlink/.style={draw=soft, line width=0.25pt, opacity=0.55},",
    "  traced/.style={draw=accent, line width=0.8pt, rounded corners=0.8pt}, tracedsmall/.style={fill=accent, draw=none},",
    "  child/.style={draw=soft, line width=0.4pt, rounded corners=0.8pt}, childsmall/.style={draw=soft, line width=0.25pt},",
    "  orphan/.style={draw=soft, line width=0.4pt, dash pattern=on 1pt off 0.8pt},",
    "  orphansmall/.style={draw=soft, line width=0.25pt, dash pattern=on 0.6pt off 0.5pt}]",
    ...links, ...boards, ...names, "\\end{tikzpicture}"];
}

/** For every solution at n = 14, how often the queen on each square can be removed. */
function heat() {
  const n = 14;
  const queens = Array.from({ length: n }, () => new Array(n).fill(0));
  const removable = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const board of Queens.solve(n)) {
    board.forEach((column, row) => { queens[row][column]++; });
    for (const row of Queens.parentRows(board)) removable[row][board[row]]++;
  }
  const bins = [[0.5, "All"], [0.1, "10\\% to 50\\%"], [0.02, "2\\% to 10\\%"], [0.005, "0.5\\% to 2\\%"], [0, "Under 0.5\\%"]];
  const lines = ["\\begin{tikzpicture}[x=5.4mm, y=5.4mm]"];
  queens.forEach((counts, row) => counts.forEach((count, column) => {
    const bin = bins.findIndex(([low]) => removable[row][column] / count >= low);
    lines.push(`\\fill[h${bin}] (${column + 0.04},${-(row + 0.04)}) rectangle +(0.92,-0.92);`);
  }));
  for (const k of [0, 13]) {
    lines.push(`\\node[font=\\scriptsize, text=soft] at (${k + 0.5},0.45) {${k}};`);
    lines.push(`\\node[font=\\scriptsize, text=soft] at (-0.45,${-(k + 0.5)}) {${k}};`);
  }
  lines.push("\\node[font=\\small] at (7,0.55) {Value};");
  lines.push("\\node[font=\\small, rotate=90] at (-0.55,-7) {Position};");
  bins.forEach(([, name], i) => {
    lines.push(`\\fill[h${i}] (14.6,${-(0.1 + i * 1.1)}) rectangle +(0.7,-0.7);`);
    lines.push(`\\node[anchor=west, font=\\small] at (15.4,${round(-(0.45 + i * 1.1))}) {${name}};`);
  });
  lines.push("\\end{tikzpicture}");
  const total = removable.flat().reduce((a, b) => a + b);
  console.log("n = 14: " + total + " removable queens (the paper says 87,576)");
  return lines;
}

save("tree.tex", tree(false));
save("moves-tree.tex", tree(true));
save("even-tree.tex", skippingTree(4, 10));
save("odd-tree.tex", skippingTree(5, 11));
save("heat.tex", heat());

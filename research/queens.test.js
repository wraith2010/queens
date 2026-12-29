// Run with: node --test research/*.test.js
const test = require("node:test");
const assert = require("node:assert");
const Q = require("../docs/queens.js");

// https://oeis.org/A000170 and https://oeis.org/A002562
const ALL = [1, 0, 0, 2, 10, 4, 40, 92, 352, 724, 2680];
const FUNDAMENTAL = [1, 0, 0, 1, 2, 1, 6, 12, 46, 92, 341];

test("finds every known solution", () => {
  for (let n = 1; n <= 11; n++) {
    assert.equal(Q.solve(n).length, ALL[n - 1]);
    assert.equal(Q.fundamental(n).length, FUNDAMENTAL[n - 1]);
  }
});

test("counts solutions with a parent, as in the paper's table", () => {
  const withParent = { 5: 2, 6: 1, 7: 3, 8: 3, 9: 22, 10: 45, 11: 77 };
  for (const n in withParent) {
    const found = Q.fundamental(Number(n)).filter((b) => Q.parentRows(b).length);
    assert.equal(found.length, withParent[n]);
  }
});

test("removes a queen with its row and column", () => {
  assert.deepEqual(Q.removeQueen([1, 3, 0, 2], 2), [0, 2, 1]);
});

test("counts solutions one move from a smaller one, as in the paper's table", () => {
  const close = { 7: 40, 8: 92, 9: 352, 10: 720, 11: 2652 };
  for (const n in close) {
    const found = Q.relatives(Q.solve(Number(n)), Q.fundamental(n - 1));
    assert.equal(found.filter((list) => list.length).length, close[n]);
  }
});

test("counts links that skip a size, as in the paper's table", () => {
  // n: solutions linked two sizes down, and those traced to n = 4 or 5
  const expected = { 6: [1, 1], 7: [6, 6], 8: [8, 8], 9: [39, 39], 10: [50, 40], 11: [168, 141] };
  for (const start of [4, 5]) {
    let line = new Set(Q.fundamental(start).map(String));
    for (let n = start + 2; n <= 11; n += 2) {
      const linked = Q.fundamental(n).map((b) => [b, Q.twoSizesDown(b)]).filter(([, smaller]) => smaller.length);
      line = new Set(linked.filter(([, smaller]) => smaller.some((s) => line.has(String(s)))).map(([b]) => String(b)));
      assert.deepEqual([linked.length, line.size], expected[n]);
    }
  }
});

test("counts center queens and half-turn solutions, as in the paper's tables", () => {
  const expected = { 7: [8, 4, 8, 4], 9: [40, 4, 16, 4], 11: [216, 16, 48, 16] };
  for (const n in expected) {
    const last = n - 1;
    const hasParent = (b) => Q.parentRows(b).length > 0;
    const center = Q.solve(Number(n)).filter((b) => b[last / 2] === last / 2);
    const half = Q.solve(Number(n)).filter((b) => b.every((v, i) => b[last - i] === last - v));
    assert.ok(half.every((b) => center.some((c) => c.join() === b.join())));
    assert.deepEqual([center.length, center.filter(hasParent).length, half.length, half.filter(hasParent).length],
      expected[n]);
  }
});

test("completes a partial board, or says it can't", () => {
  const done = Q.complete([-1, 3, -1, -1, -1, -1, -1, -1]);
  assert.ok(Q.isSolution(done));
  assert.equal(done[1], 3);
  assert.equal(Q.complete([0, -1, -1, -1]), null);
  assert.equal(Q.complete([0, 1, -1, -1, -1]), null);
});

test("the search ends on a solution", () => {
  const steps = Q.searchSteps(6, 1000);
  assert.equal(steps.at(-1).kind, "solved");
  assert.ok(Q.isSolution(steps.at(-1).board));
});

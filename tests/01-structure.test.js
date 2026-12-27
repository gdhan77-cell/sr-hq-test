"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore();
test("업무는 73건이고 id가 겹치지 않는다", () => {
  assert.equal(C.TASKS.length, 73);
  assert.equal(new Set(C.TASKS.map(t => t.id)).size, 73);
});
test("업무마다 단계 0~6, 담당, 제목, 정수 마감이 있다", () => {
  for (const t of C.TASKS) {
    assert.ok(Number.isInteger(t.ph) && t.ph >= 0 && t.ph <= 6, t.id);
    assert.ok(t.id.startsWith("P" + t.ph + "-"), t.id);
    assert.ok(t.title && t.person && t.out && t.goal, t.id);
    assert.ok(C.AIS[t.ai], t.id + " AI 담당");
    assert.ok(Number.isInteger(t.dueOff), t.id);
  }
});
test("업무 첫 마감과 마지막 마감이 기준과 같고 단계 순서가 뒤집히지 않는다", () => {
  const off = id => C.TASKS.find(t => t.id === id).dueOff;
  assert.equal(C.dueDateOf(off("P0-01"), "2027-05-15"), "2027-02-14");
  assert.equal(C.dueDateOf(off("P6-08"), "2027-05-15"), "2027-08-13");
  const first = [0, 1, 2, 3, 4, 5, 6].map(p => Math.min(...C.TASKS.filter(t => t.ph === p).map(t => t.dueOff)));
  assert.deepEqual(first, [...first].sort((a, b) => a - b));
});
test("7단계·AI 9종·담당 13키·상태 5종이 그대로다", () => {
  assert.equal(C.PHASES.length, 7);
  assert.equal(Object.keys(C.AIS).length, 9);
  assert.equal(Object.keys(C.PEOPLE).length, 13);
  assert.equal(Object.keys(C.ST).length, 5);
});
test("문서함에는 문서 5종과 정관이 있다", () => {
  const a = H.loadApp({ storage: { "sr.b1.onboarded": "1" } }), h = a.app.renderDocs();
  for (const d of ["program", "badges", "seats", "score", "tally", "charter"]) assert.ok(h.includes('data-doc="' + d + '"'), d);
});
test("채점 항목은 5개이고 합이 100점이다", () => {
  const m = /var JUDGE_ITEMS\s*=\s*(\[[\s\S]*?\]);/.exec(H.code), items = new Function("return " + m[1])();
  assert.equal(items.length, 5);
  assert.equal(items.reduce((s, x) => s + x.find(v => typeof v === "number"), 0), 100);
});

"use strict";
const test = require("node:test"), assert = require("node:assert"), crypto = require("node:crypto"), H = require("./harness.js");
const C = H.loadCore(), all = JSON.stringify(C.CHARTER);
test("정관은 16조와 부칙 2조로 되어 있다", () => {
  const a = H.loadApp({ storage: { "sr.b1.onboarded": "1" } }), t = a.app.docCharter().join("").replace(/<[^>]*>/g, " ");
  for (let i = 1; i <= 16; i++) assert.match(t, new RegExp("제\\s*" + i + "\\s*조"));
  assert.doesNotMatch(t, /제\s*17\s*조/);
  assert.match(t, /부\s*칙/);
});
test("정관에 원장·부원장이 없고 회장·부회장으로 적혀 있다", () => {
  assert.doesNotMatch(all, /원장/);
  assert.match(all, /부회장/);
  assert.match(all, /회장/);
});
test("정관 원문과 요약은 한 글자도 바뀌지 않았다(지문 비교)", () => {
  const h = x => crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
  assert.equal(h(C.CHARTER), "0914ec75ea5f63ccdf4436e3c8c5b2f2e2c1a5297fba10ff3b013e1adbe440ce");
  assert.equal(h(C.CHARTER_SUMMARY), "40283fe61f52399c77f1466de1841081e29b7f6c0f3b2892488486c1477f1bc6");
});
test("제정·개정 문구가 있다", () => {
  const t = H.loadApp({}).app.docCharter().join("");
  assert.match(t, /제정/); assert.match(t, /개정/); assert.match(t, /2017/);
});
test("정관 요약은 9행이다", () => assert.equal(C.CHARTER_SUMMARY.length, 9));
test("시상 인원은 제16회 11명, 제6회 13명이다", () => {
  const n = p => C.GRADE_ORDER.map(g => p[g]);
  assert.deepEqual(n(C.CONTESTS.SR16.preset), [1, 1, 2, 3, 4]);
  assert.deepEqual(n(C.CONTESTS.SR6.preset), [3, 1, 2, 3, 4]);
});

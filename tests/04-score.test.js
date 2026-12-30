"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain, A11 = C.CONTESTS.SR16.preset, A13 = C.CONTESTS.SR6.preset;
const rows = (list, mode) => C.buildScoreRows(list.map((_, i) => ({ no: i + 1, name: "참가" + (i + 1), org: "", poem: "", poet: "" })), Object.fromEntries(list.map((v, i) => [i + 1, v])), list[0].length, mode || "trim");
const avg = (v, m) => C.calcScore(v, m).avg;
test("5인: 최고·최저 제외와 전체 평균이 다르다", () => { const v = [100, 90, 80, 70, 10]; assert.equal(avg(v, "trim"), 80); assert.equal(avg(v, "all"), 70); assert.deepEqual(P(C.calcScore(v, "trim").excl), [0, 4]); });
test("위원이 3명 이하면 빼지 않고 전체 평균, 4명부터 최고·최저를 뺀다 (기획서 10.2)", () => { const r3 = C.calcScore([90, 85, 70], "trim"); assert.equal(r3.avg, 81.67); assert.deepEqual(P(r3.excl), []); assert.equal(avg([90, 81], "trim"), 85.5); assert.equal(avg([77], "trim"), 77); assert.equal(avg([100, 90, 80, 60], "trim"), 85); assert.equal(avg([100, 90, 80, 60], "all"), 82.5); assert.deepEqual(P(C.calcScore([100, 90, 80, 60], "trim").excl), [0, 3]); });
test("같은 최고점이 둘이어도 하나만 뺀다", () => { const r = C.calcScore([90, 90, 90, 80, 80], "trim"); assert.equal(r.excl.length, 2); assert.equal(r.avg, 86.67); const s = C.calcScore([85, 85, 85, 85, 85], "trim"); assert.equal(new Set(s.excl).size, 2); assert.equal(s.avg, 85); });
test("한 칸이라도 비면 평균도 순위도 없다", () => { assert.equal(avg([90, null, 80, 70, 60], "trim"), null); const t = C.rankRows(rows([[90, 90, 90, 90, 90], [100, null, 100, 100, 100]]), A11); assert.equal(t.rows[1].rank, null); assert.equal(t.incompleteCount, 1); });
test("0점은 미입력이 아니다", () => assert.equal(C.calcScore([0, 0, 0, 0, 0], "trim").avg, 0));
test("평균은 소수 둘째 자리로 반올림하고 소수 오차가 없다", () => { assert.equal(avg([90.1, 90.2, 90.4], "all"), 90.23); assert.equal(avg([0.1, 0.2, 0.3], "all"), 0.2); assert.equal(avg([90, 90, 91], "all"), 90.33); });
test("입력 검사: 빈칸·소수·전각·범위 밖·글자", () => {
  assert.equal(C.parseScore("", 100).value, null); assert.equal(C.parseScore("91.5", 100).value, 91.5); assert.equal(C.parseScore("９０", 100).value, 90);
  for (const x of ["-1", "101", "abc", "1e2", "NaN"]) assert.equal(C.parseScore(x, 100).ok, false, x);
});
test("평균이 같으면 공동 순위이고 최고점 순으로 놓되, 최고점까지 같으면 위원장 결정을 기다린다", () => {
  const t = C.rankRows(rows([[80, 80, 80, 80, 80], [70, 80, 80, 80, 90], [80, 80, 80, 80, 80], [70, 70, 70, 70, 70]]), A11);
  assert.deepEqual(P(t.ranked.map(x => x.no)), [2, 1, 3, 4]); assert.deepEqual(P(t.ranked.map(x => x.rank)), [1, 1, 1, 4]); assert.deepEqual(P(t.ranked.map(x => x.pos)), [1, 2, 3, 4]);
  assert.equal(t.ranked[0].tieCount, 3); assert.equal(t.ranked[0].tieBreak, "최고점 순"); assert.deepEqual(P(t.ranked.map(x => x.tiePending)), [false, true, true, false]);
  assert.equal(t.ranked[1].tieBreak, "최고점까지 같음"); for (const x of t.ranked) assert.doesNotMatch(x.tieBreak + C.tieText(x), /참가번호/);
});
for (const [n, a, want] of [[11, A11, [1, 1, 2, 3, 4]], [13, A13, [3, 1, 2, 3, 4]]]) test(n + "명 시상을 등급대로 배정한다", () => {
  const t = C.rankRows(rows(Array.from({ length: 18 }, (_, i) => Array(5).fill(99 - i))), a);
  assert.equal(t.winners.length, n); assert.deepEqual(P(C.GRADE_ORDER.map(g => t.winners.filter(x => x.grade === g).length)), want); assert.equal(t.warnings.length, 0);
});
test("참가자가 수상 인원보다 적으면 알려 준다", () => { const t = C.rankRows(rows([[90, 90, 90, 90, 90]]), A11); assert.ok(t.warnings.some(w => w.type === "short")); });
test("등급 경계에서 동점이면 위원장 확인을 알린다", () => {
  const t = C.rankRows(rows([[90, 90, 90, 90, 90], [90, 90, 90, 90, 90], ...Array.from({ length: 12 }, (_, i) => Array(5).fill(80 - i))]), A11);
  assert.equal(t.boundary.length, 1); assert.match(t.warnings[0].text, /대상·금상 경계 동점.*위원장 확인 필요/);
});
test("수상권 끝(장려상·수상 밖) 동점도 알린다", () => { const t = C.rankRows(rows(Array.from({ length: 12 }, (_, i) => Array(5).fill(i >= 10 ? 70 : 90 - i))), A11); assert.equal(t.boundary[0].lower, "수상 밖"); });
test("명단 순서가 바뀌거나 지워져도 점수는 그 사람을 따라간다", () => {
  const ppl = [{ no: 1, name: "가" }, { no: 2, name: "나" }, { no: 3, name: "다" }], sc = { 1: [10], 3: [30] };
  const r = P(C.renumberWithScores([ppl[2], ppl[0]], sc)); assert.deepEqual(r.scores, { 1: [30], 2: [10] }); assert.deepEqual(r.people.map(p => p.name), ["다", "가"]);
  assert.deepEqual(P(C.dropJudgeColumn({ 1: [1, 2, 3] }, 1)), { 1: [1, 3] });
});

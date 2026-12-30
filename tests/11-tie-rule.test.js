"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain, A11 = C.CONTESTS.SR16.preset;
const WAIT = "동점 재심사·심사위원장 결정 대기", DRAFT = "기본안(편집 가능) · 정인성 회장 최종 확정 전", RULES = ["high", "trim", "none"];
const people = n => Array.from({ length: n }, (_, i) => ({ no: i + 1, name: "참가" + (i + 1), org: "", poem: "", poet: "" }));
const rank = (list, rule, mode, aw) => C.rankRows(C.buildScoreRows(people(list.length), Object.fromEntries(list.map((v, i) => [i + 1, v])), list[0].length, mode || "all"), aw || A11, rule);
const col = (t, k) => P(t.ranked.map(x => x[k]));
/* 셋 다 전체 평균 80.00 — 최고점 85·100·90, 제외 평균 81.67·80.00·83.33 */
const MIX = [[85, 85, 80, 80, 70], [100, 80, 80, 80, 60], [90, 90, 80, 80, 60]];
/* 1번은 최고점으로 갈리고 2·3번은 끝까지 같다 */
const HALF = [[80, 80, 80, 80, 80], [90, 80, 80, 80, 70], [80, 80, 80, 80, 80]];
function app(rule, list, mode, more) {
  const s = P(C.defaults()); s.onboarded = true; s.active = "SR6";
  Object.assign(s.contests.SR6, { tieRule: rule, scoreMode: mode || "all" }, more);
  s.rosters.SR6.participants = people(list.length); s.scores.SR6 = Object.fromEntries(list.map((v, i) => [i + 1, v]));
  return H.loadApp({ storage: { [H.KEY]: JSON.stringify(s) } });
}

test("기본값은 high이고 이상한 값만 고치며 알린다", () => {
  assert.equal(C.normalizeState({}).contests.SR16.tieRule, "high"); assert.equal(C.defaults().contests.SR6.tieRule, "high");
  for (const x of ["x", 5, null, "", "constructor", "__proto__", ["trim"]]) {
    const r = C.normalizeReport({ contests: { SR16: { tieRule: x } } }); assert.equal(r.state.contests.SR16.tieRule, "high"); assert.ok(r.fixes.includes("동점 규정"), String(x));
  }
  for (const x of RULES) { const r = C.normalizeReport({ contests: { SR16: { tieRule: x } } }); assert.equal(r.state.contests.SR16.tieRule, x); assert.equal(r.fixes.length, 0); }
  const old = P(C.defaults()); for (const k in old.contests) delete old.contests[k].tieRule;
  const r = C.normalizeReport(old); assert.deepEqual(P(r.fixes), []); assert.equal(r.state.contests.SR6.tieRule, "high");
});
test("새 대회는 본뜬 대회의 규정과 상관없이 high로 시작한다", () => {
  const s = C.defaults(); s.contests.SR16.tieRule = "none"; const o = C.createContest(s, { source: "SR16", name: "제17회 시험", date: "2027-05-15" });
  assert.equal(o.state.contests[o.id].tieRule, "high"); assert.equal(o.state.contests.SR16.tieRule, "none");
});
test("high: 최고점으로 갈리면 끝, 최고점까지 같으면 결정 대기", () => {
  const t = rank(HALF, "high"); assert.deepEqual(col(t, "no"), [2, 1, 3]); assert.deepEqual(col(t, "rank"), [1, 1, 1]); assert.deepEqual(col(t, "tie"), [true, true, true]);
  assert.deepEqual(col(t, "tiePending"), [false, true, true]); assert.deepEqual(col(t, "tieCount"), [3, 3, 3]); assert.deepEqual(col(t, "tieGroup"), [null, 2, 2]);
  assert.equal(C.tieText(t.ranked[0]), "공동 1위 (동점 3명 · 최고점 순)"); assert.equal(C.tieText(t.ranked[1]), "공동 1위 (동점 3명 · " + WAIT + ")");
  assert.deepEqual(P(rank(HALF)), P(t)); assert.deepEqual(P(rank(HALF, "이상함")), P(t));
});
test("trim: 전체 평균이 같아도 제외 평균으로 가르고, 그것도 같으면 결정 대기", () => {
  const t = rank([MIX[1], MIX[2]], "trim"); assert.deepEqual(col(t, "no"), [2, 1]); assert.deepEqual(col(t, "pos"), [1, 2]); assert.deepEqual(col(t, "rank"), [1, 1]); assert.deepEqual(col(t, "tiePending"), [false, false]);
  assert.equal(t.ranked[0].tieBreak, "최고·최저 제외 평균 순");
  const h = rank([MIX[1], MIX[2]], "high"); assert.deepEqual(col(h, "no"), [1, 2]); assert.deepEqual(col(h, "tiePending"), [false, false]);
  const s = rank([HALF[0], HALF[1]], "trim"); assert.deepEqual(col(s, "tiePending"), [true, true]); assert.equal(s.ranked[0].tieBreak, "제외 평균까지 같음");
  assert.deepEqual(col(rank([[90, 80, 70], [80, 80, 80]], "trim"), "tiePending"), [true, true]);   /* 위원 3인은 제외하지 않는다 */
});
test("none: 최고점이 달라도 모두 결정 대기", () => {
  const t = rank(MIX, "none"); assert.deepEqual(col(t, "tiePending"), [true, true, true]); assert.ok(t.ranked.every(x => x.tieBreak === "자동 순위 없음"));
});
test("같은 점수라도 규정에 따라 표시 순서가 달라진다", () => {
  assert.deepEqual(RULES.map(r => col(rank(MIX, r), "no")), [[2, 3, 1], [3, 1, 2], [1, 2, 3]]);
});
test("평균이 다르거나 미입력이면 동점 표시가 없다", () => {
  for (const r of RULES) { const t = rank([[90, 90, 90, 90, 90], [80, 80, 80, 80, 80], [80, null, 80, 80, 80]], r);
    for (const x of t.ranked) assert.deepEqual([x.tie, x.tiePending, x.tieBreak, x.gradePending], [false, false, "", false]);
    assert.equal(t.rows[2].pos, null); assert.equal(C.tieText(t.rows[2]), "—"); assert.equal(C.tieText(t.ranked[0]), "1위"); }
});
test("규정 문구가 비어 있지 않고 참가번호를 기준으로 말하지 않는다", () => {
  assert.deepEqual(Object.keys(C.TIE_RULES), RULES);
  for (const f of ["tieRuleLabel", "tieRuleNote", "tieRuleShort"]) { assert.equal(new Set(RULES.map(r => C[f](r))).size, 3); for (const r of RULES) { assert.ok(C[f](r).length > 3); assert.doesNotMatch(C[f](r), /참가번호/); } assert.equal(C[f]("x"), C[f]("high")); }
  for (const r of RULES) assert.ok(C.tieRuleNote(r).includes(WAIT));
});
test("등급 경계에 걸린 결정 대기만 gradePending이고 기존 경고는 그대로다", () => {
  const t = rank([...HALF, ...Array.from({ length: 10 }, (_, i) => Array(5).fill(70 - i))], "high", "all", { 대상: 2, 금상: 1, 은상: 1 });
  assert.deepEqual(col(t, "gradePending").slice(0, 4), [false, true, true, false]); assert.match(t.warnings[0].text, /대상·금상 경계 동점.*위원장 확인 필요/);
  const u = rank(HALF, "high", "all", { 대상: 3 }); assert.deepEqual(col(u, "tiePending"), [false, true, true]); assert.deepEqual(col(u, "gradePending"), [false, false, false]);
});
test("집계 탭에 규정 버튼 3개와 확정 전 안내가 있다", () => {
  for (const r of RULES) { const h = app(r, MIX).app.renderScore(); assert.ok(h.includes(DRAFT)); assert.equal((h.match(/data-act="sc-tie"/g) || []).length, 3);
    assert.ok(h.includes('data-act="sc-tie" data-v="' + r + '" aria-pressed="true"')); assert.equal((h.match(/data-act="sc-tie"[^>]*aria-pressed="true"/g) || []).length, 1); assert.ok(h.includes(C.tieRuleNote(r))); }
});
test("순위 목록과 수상자 미리보기에 결정 대기가 보이고 수상 밖 동점자도 알린다", () => {
  const h = app("none", MIX, "all", { awards: { 대상: 1, 금상: 1, 은상: 0, 동상: 0, 장려상: 0 } }).app.renderScore(), [list, prev] = h.split("수상자 미리보기");
  assert.equal(list.split(WAIT + ")").length - 1, 3); assert.equal(list.split('<span class="tiebadge">위원장 결정 대기</span>').length - 1, 3);
  assert.match(prev, /<h3>대상[^\n]*?위원장 결정 대기<\/span><\/h3>/); assert.ok(prev.includes(WAIT)); assert.match(prev, /참가3\(수상 밖\)/); assert.ok(prev.includes("위원장이 집계표에 서명하기 전에는 확정이 아닙니다."));
  const same = app("none", MIX, "all", { awards: { 대상: 3, 금상: 0, 은상: 0, 동상: 0, 장려상: 0 } }).app.renderScore().split("수상자 미리보기")[1];
  assert.ok(same.includes(WAIT)); assert.ok(!same.includes("등급 결정 대기"));
});
test("문서함·집계표·순서지에 현재 규정과 확정 전 안내가 나온다", () => {
  for (const r of RULES) { const a = app(r, HALF).app, d = a.renderDocs(), t = a.docTally().join(""), p = a.docProgram().join("");
    assert.ok(d.includes("동점 처리 규정") && d.includes(DRAFT) && d.includes(C.tieRuleLabel(r)) && d.includes(C.tieRuleNote(r))); assert.match(d, /data-act="tab" data-tab="score">집계 탭에서 바꾸기/);
    assert.ok(t.includes("· 동점 처리 규정 — " + DRAFT + ": " + C.tieRuleNote(r) + " 위원장 서명 전에는 확정이 아닙니다.")); assert.doesNotMatch(t, /참가번호/);
    assert.ok(p.includes(C.tieRuleShort(r) + " (동점 처리 기본안 · 편집 가능 · 정인성 회장 최종 확정 전)")); assert.doesNotMatch(p, /참가번호 (빠른 )?순/); }
});
test("집계표 동점 목록은 갈린 사람과 결정 대기인 사람을 나눠 적는다", () => {
  const t = app("high", HALF).app.docTally().join("");
  assert.ok(t.includes("공동 1위 (동점 3명 · 최고점 순) 참가2 / 공동 1위 (동점 3명 · " + WAIT + ") 참가1·참가3")); assert.equal(t.split(">위원장 결정 대기</small>").length - 1, 2);
});
test("CSV 2종이 규정 순서를 따르고 결과표에 결정 대기를 적는다", () => {
  const names = (csv, i) => csv.trim().split("\r\n").slice(1).map(l => l.split(",")[i]);
  for (const r of RULES) { const t = rank(MIX, r), want = col(t, "name"); assert.deepEqual(names(C.scoresCSV(t.rows, { judges: 5 }), 1), want); assert.deepEqual(names(C.awardsCSV(t.rows), 2), want); }
  const t = rank([...HALF, [99, null, 99, 99, 99], [95, 95, 95, 95, 95]], "high"), c = C.scoresCSV(t.rows, { judges: 5 });
  assert.deepEqual(names(c, 0), ["5", "2", "1", "3", "4"]); assert.deepEqual(names(c, 12), ["1", "2", "2", "2", ""]); assert.deepEqual(names(c, 13), ["", "동점 3명", "동점 3명 · 위원장 결정 대기", "동점 3명 · 위원장 결정 대기", ""]);
});
test("백업 왕복 뒤에도 대회별 규정이 남는다", () => {
  const s = C.createContest(C.defaults(), { name: "제17회 시험", date: "2027-05-15" }).state; s.contests.SR16.tieRule = "trim"; s.contests.SR17.tieRule = "none";
  const v = C.validateBackup(JSON.stringify(C.exportBackup(s))); assert.equal(v.ok, true); assert.deepEqual(["SR16", "SR6", "SR17"].map(k => v.state.contests[k].tieRule), ["trim", "high", "none"]); assert.equal(C.VERSION, 3);
});

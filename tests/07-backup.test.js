"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain;
test("백업에는 정해진 표식이 있고 AI 풀·키가 없다", () => {
  const S = C.defaults(); S.han_free_ai_pool_v1 = "AIzaTEST-leak"; S.claudeKey = "sk-TEST-leak";
  const t = JSON.stringify(C.exportBackup(S)), b = JSON.parse(t);
  assert.equal(b.app, "sr-hq-test"); assert.equal(b.kind, "sr-hq-backup"); assert.equal(b.version, 3); assert.ok(!isNaN(Date.parse(b.exportedAt)));
  assert.doesNotMatch(t, /AIzaTEST|sk-TEST|han_free_ai_pool|apiKey|claudeKey/);
});
test("백업하고 복원하면 똑같다", () => {
  const S = C.createContest(C.defaults(), { name: "제17회 수원화성 전국시낭송대회", date: "2027-05-15" }).state; S.contests.SR17.status["P1-01"] = "prog";
  const v = C.validateBackup(JSON.stringify(C.exportBackup(S))); assert.equal(v.ok, true); assert.deepEqual(P(v.state), P(C.normalizeState(S))); assert.equal(v.summary.contests.length, 3);
});
test("예전 내보내기 파일도 받는다", () => { const o = P(C.defaults()); o.v = 2; delete o.ui; assert.equal(C.validateBackup(JSON.stringify(o)).ok, true); });
test("깨진 파일·다른 앱·새 버전·빈 파일·3MB 초과를 거절한다", () => {
  const b = P(C.exportBackup(C.defaults())), no = (x, re, n) => { const v = C.validateBackup(x, n); assert.equal(v.ok, false); assert.match(v.error, re); assert.match(v.error, /그대로/); };
  no("{깨짐", /읽지 못/); no({ ...b, app: "other" }, /다른 앱/); no({ ...b, version: 99 }, /새로운 버전/); no({ ...b, data: {} }, /대회 기록/); no("[]", /형식/); no("null", /형식/); no(b, /3MB/, 3 * 1024 * 1024 + 1);
  no({ ...b, data: { contests: { SR6: { status: "x" } } } }, /손상/);
});
test("JSON이 깨지면 기본값으로 열고 원본을 .broken에 보관한다", () => {
  const a = H.loadApp({ storage: { [H.KEY]: "{깨짐" } });
  assert.equal(a.storage.getItem("sr.b1.v1.broken"), "{깨짐");
  assert.ok(a.el("notice").innerHTML.includes("저장 데이터가 손상되어 기본값으로 복구했습니다. 원본은 sr.b1.v1.broken에 보관"));
  assert.equal(JSON.parse(a.storage.getItem(H.KEY)).v, 3);
});
const mess = { onboarded: true, active: "없음", view: 7, filters: { phase: 99, agent: {}, person: 3, status: "?" }, contests: { SR6: { status: "글자", awards: { 대상: -1, 금상: null }, judges: "NaN" }, SR16: null },
  rosters: { SR6: { participants: [null, 5, { name: "정상" }], judges: "x" }, SR16: [] }, scores: { SR6: { 1: "글자", 2: [1, "x", 500] }, SR16: [] }, chair: { seal: "javascript:alert(1)" }, charter: { data: "data:text/html;base64,AAAA" }, contacts: [], ui: 3, decisions: 1 };
test("값이 뒤틀린 저장본도 안전한 값으로 고친다", () => {
  const s = C.normalizeState(mess);
  assert.deepEqual(P(s.contests.SR6.status), P(C.normalizeState({}).contests.SR6.status)); assert.equal(s.contests.SR6.awards.대상, 3); assert.equal(s.contests.SR6.judges, 5);
  assert.equal(s.filters.phase, "all"); assert.deepEqual(P(s.rosters.SR6.participants.map(p => p.name)), ["정상"]); assert.deepEqual(P(s.scores.SR6), { 2: [1, null, null] }); assert.equal(s.chair.seal, ""); assert.equal(s.charter.data, "");
});
test("뒤틀린 저장본으로도 모든 화면과 문서가 그려진다", () => {
  const a = H.loadApp({ storage: { [H.KEY]: JSON.stringify(mess) } });
  for (const f of ["renderHome", "renderBoard", "renderTeam", "renderScore", "renderDocs", "renderRoster", "renderSettings", "renderGuide"]) assert.ok(a.app[f]().length > 100, f);
  for (const f of ["docProgram", "docScore", "docTally"]) assert.ok(a.app[f]().length >= 1, f);
  assert.equal(a.storage.getItem("sr.b1.v1.broken"), JSON.stringify(mess));
});
test("__proto__ 같은 이름이 섞여도 오염되지 않는다", () => { C.normalizeState(JSON.parse('{"contests":{"__proto__":{"x":1}},"contacts":{"__proto__":{"name":"a"}}}')); assert.equal({}.x, undefined); });
test("정상 저장본은 손상 안내 없이 열린다", () => { const a = H.loadApp({ storage: { [H.KEY]: JSON.stringify(P(C.defaults())) } }); assert.equal(a.storage.getItem("sr.b1.v1.broken"), null); assert.equal(a.el("notice").innerHTML, ""); });
test("저장 공간이 부족하면 멈추지 않고 알려 준다", () => { const a = H.loadApp({ full: true }); assert.equal(a.app.save(), false); assert.match(a.el("notice").innerHTML, /저장 공간이 부족합니다 — 백업 후 정리/); });
test("보관본을 남기지 못하면 상태를 바꾸지 않는다", () => { const a = H.loadApp({ full: true }), before = a.S(); assert.equal(a.app.swapState(C.defaults(), "복원"), false); assert.equal(a.S(), before); });

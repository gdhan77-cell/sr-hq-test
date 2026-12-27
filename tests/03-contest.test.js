"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain, T = "2026-12-27";
const make = (o, S) => C.createContest(S || C.defaults(), Object.assign({ source: "SR16", name: "제17회 수원화성 전국시낭송대회", round: 17, date: "2027-05-15", start: "14:00" }, o));
test("지난 대회는 D+15이고 past다", () => { const d = C.ddayOf("2026-12-12", T); assert.equal(d.label, "D+15"); assert.equal(d.past, true); });
test("2027-05-15는 D-139다", () => assert.equal(C.ddayOf("2027-05-15", T).label, "D-139"));
test("당일은 D-DAY이고 지난 것이 아니다", () => { const d = C.ddayOf(T, T); assert.equal(d.label, "D-DAY"); assert.equal(d.past, false); });
test("없는 날짜와 이상한 글자는 일정 미정이다", () => { for (const x of ["2027-02-30", "2027-13-01", "", null, undefined, "abc", 5]) assert.equal(C.ddayOf(x, T).diff, null, String(x)); });
test("새 회차는 73건이 모두 대기이고 마감일이 새로 계산된다", () => {
  const r = make(), c = r.state.contests[r.id];
  assert.equal(r.id, "SR17"); assert.equal(r.state.active, "SR17");
  assert.equal(Object.values(c.status).filter(v => v === "wait").length, 73);
  assert.equal(C.dueDateOf(C.TASKS[0].dueOff, c.date), "2027-02-14");
  assert.equal(r.state.rosters.SR17.participants.length, 0);
});
test("시상 템플릿 3종(수원화성·시니어·직접)이 들어간다", () => {
  const v = o => { const r = make(o); return C.GRADE_ORDER.map(g => r.state.contests[r.id].awards[g]); };
  assert.deepEqual(v({ awardTemplate: "suwon" }), [1, 1, 2, 3, 4]);
  assert.deepEqual(v({ awardTemplate: "senior" }), [3, 1, 2, 3, 4]);
  assert.deepEqual(v({ awards: { 대상: 1, 금상: 2, 은상: 3, 동상: 4, 장려상: 5 } }), [1, 2, 3, 4, 5]);
});
test("빈 틀로도 만들 수 있다", () => { const r = make({ source: "", name: "제1회 봄 시낭송대회", round: 1 }); assert.equal(r.state.contests[r.id].status["P0-01"], "wait"); });
test("같은 회차를 또 만들어도 id가 겹치지 않는다", () => { const a = make(), b = make({}, a.state); assert.notEqual(a.id, b.id); assert.ok(b.state.contests[a.id] && b.state.contests[b.id]); });
test("만들고 지워도 넘겨준 원본 상태는 바뀌지 않는다", () => {
  const S = C.defaults(), before = JSON.stringify(S), r = make({ copyPeople: true }, S); assert.equal(JSON.stringify(S), before);
  const k = JSON.stringify(r.state), n = C.deleteContest(r.state, r.id); assert.equal(JSON.stringify(r.state), k); assert.ok(!n.contests[r.id] && !n.rosters[r.id] && !n.scores[r.id]);
});
test("내장 대회는 지울 수 없다", () => { assert.throws(() => C.deleteContest(C.defaults(), "SR16"), /지울 수 없/); assert.throws(() => C.deleteContest(C.defaults(), "SR6"), /지울 수 없/); });
test("이름·날짜·회차가 틀리면 한국어로 알려 준다", () => {
  assert.throws(() => make({ name: "" }), /대회명/); assert.throws(() => make({ date: "" }), /개최일/); assert.throws(() => make({ round: 18 }), /맞춰/);
});
test("v2 저장본의 체크·명단·점수·설정이 그대로 남고 새 칸만 채워진다", () => {
  const o = P(C.defaults()); o.v = 2; o.onboarded = true; o.active = "SR16"; delete o.ui;
  for (const id of ["SR16", "SR6"]) { delete o.contests[id].scoreMode; delete o.contests[id].scoreMax; }
  o.contests.SR6.status["P0-03"] = "reply"; o.contests.SR6.awards.장려상 = 7; o.scores.SR6 = { 3: [90, 91.5, null, 88, 87] };
  o.rosters.SR6.participants[2].name = "실제사람"; o.chair.phone = "031-000-0000"; o.contacts = { "회장님": { name: "가", phone: "나", reply: "done" } };
  const r = C.normalizeReport(o), s = P(r.state);
  assert.deepEqual(P(r.fixes), []); assert.equal(s.v, 3);
  assert.equal(s.contests.SR6.status["P0-03"], "reply"); assert.equal(s.contests.SR6.awards.장려상, 7);
  assert.deepEqual(s.scores.SR6[3], [90, 91.5, null, 88, 87]); assert.equal(s.rosters.SR6.participants[2].name, "실제사람");
  assert.equal(s.chair.phone, "031-000-0000"); assert.equal(s.active, "SR16"); assert.equal(s.contacts["회장님"].reply, "done");
  assert.equal(s.contests.SR6.scoreMode, "trim"); assert.equal(s.contests.SR6.scoreMax, 100); assert.equal(s.ui.fontScale, "normal");
});
test("정리를 두 번 해도 결과가 같다", () => { const a = C.normalizeState(make().state); assert.deepEqual(P(C.normalizeState(P(a))), P(a)); });

"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
test("DOCTYPE으로 시작하고 </html>로 끝난다", () => { assert.match(H.html, /^<!DOCTYPE html>/i); assert.ok(H.html.trimEnd().endsWith("</html>")); });
test("script는 한 쌍이고 안에 script 글자가 없다", () => { assert.equal((H.html.match(/<script\b/gi) || []).length, 1); assert.equal((H.html.match(/<\/script>/gi) || []).length, 1); });
test("전체 스크립트와 SRCore 구간이 각각 문법에 맞다", () => { assert.doesNotThrow(() => new Function(H.code)); assert.ok(H.coreCode.length > 1000); assert.doesNotThrow(() => new Function(H.coreCode)); });
test("저장 키 이름이 그대로다", () => { assert.ok(H.html.includes('"sr.b1.v1"')); assert.ok(H.html.includes("sr.b1.onboarded")); });
test("SRCore는 화면·저장소 없이 돈다", () => { const c = H.loadCore(); assert.equal(c.VERSION, 3); assert.doesNotMatch(H.coreCode, /\bdocument\.|localStorage\.(get|set)Item/); });
test("지난 대회 날에는 종료 안내와 새 회차 버튼이 나온다", () => { const h = H.loadApp({}).app.renderHome(); assert.match(h, /15일 전에 끝났습니다/); assert.match(h, /data-act="new-contest"/); });
for (const n of [30, 38, 45]) test("참가자 " + n + "명 인쇄물이 여러 쪽으로 나뉘고 쪽마다 머리·꼬리와 쪽 번호가 있다", () => {
  const s = H.plain(H.loadCore().defaults()); s.onboarded = true; s.active = "SR6"; s.rosters.SR6.participants = Array.from({ length: n }, (_, i) => ({ no: i + 1, name: "참가자" + (i + 1), org: "수원", poem: "서시", poet: "윤동주" }));
  const a = H.loadApp({ storage: { [H.KEY]: JSON.stringify(s) } });
  for (const f of ["docProgram", "docScore", "docTally"]) { const pg = a.app[f](), t = pg.join(""); assert.ok(pg.length > 1, f); assert.ok(t.includes("참가자" + n + "<"), f);
    pg.forEach((p, i) => { if (f === "docProgram" && i === 0) return; assert.ok(p.includes("phead") && p.includes("pfoot"), f + i); const n1 = f === "docScore" ? pg.length / 5 : pg.length;   /* 채점표는 위원마다 1쪽부터 센다 */
      assert.ok(p.includes((i % n1 + 1) + " / " + n1 + "쪽"), f + i); }); }
});

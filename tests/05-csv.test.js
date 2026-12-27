"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore();
const ppl = [{ no: 1, name: '김"따옴표"', org: "수원, 화성", poem: "=SUM(A1:A9)", poet: "여러\n줄" }, { no: 2, name: "이하나", org: "", poem: "+1", poet: "@a" }];
const rows = C.rankRows(C.buildScoreRows(ppl, { 1: [90, 91, 92, 93, 94], 2: [80, 81, 82, 83, null] }, 5, "trim"), C.CONTESTS.SR16.preset).rows;
const csv = C.scoresCSV(rows, { judges: 5 });
test("BOM으로 시작하고 줄바꿈은 CRLF다", () => { assert.equal(csv.charCodeAt(0), 0xFEFF); assert.ok(csv.endsWith("\r\n")); assert.equal(csv.split("\r\n").length, 4); });
test("쉼표·따옴표·줄바꿈을 규격대로 감싼다", () => { assert.ok(csv.includes('"김""따옴표"""')); assert.ok(csv.includes('"수원, 화성"')); assert.ok(csv.includes('"여러\n줄"')); });
test("수식으로 시작하는 글자는 실행되지 않게 막는다", () => {
  assert.equal(C.csvCell("=SUM(A1:A9)"), "'=SUM(A1:A9)");
  for (const x of ["+1", "-1", "@a", "\t=1", " =1"]) assert.ok(C.csvCell(x).replace(/^"/, "").startsWith("'"), x);
  assert.equal(C.csvCell(-1), "-1"); assert.equal(C.csvCell(null), "");
});
test("결과표 열 구성이 맞다", () => {
  assert.equal(csv.slice(1).split("\r\n")[0], "번호,성명,소속,작품,시인,위원1,위원2,위원3,위원4,위원5,합계,평균,순위,동점,등급,상태");
  assert.match(csv, /,92\.00,1,,대상,완료/); assert.match(csv, /미입력\r\n$/);
});
test("상장 명단에는 수상자만 들어간다", () => { const a = C.awardsCSV(rows); assert.ok(a.startsWith("\uFEFF연번,등급,성명,소속,작품,시인,평균\r\n1,대상,")); assert.ok(!a.includes("이하나")); });
test("파일 이름에 쓸 수 없는 글자를 뺀다", () => assert.equal(C.safeFileName("제6회 시니어_집계결과_2026-12-12.csv"), "제6회_시니어_집계결과_2026-12-12.csv"));

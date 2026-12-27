"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain, R = (t, g, e) => P(C.parseRosterText(t, g, e));
const want = { no: 1, name: "홍길동", org: "수원", poem: "서시", poet: "윤동주", phone: "" };
for (const [n, t] of [["탭", "홍길동\t수원\t서시\t윤동주"], ["쉼표", "홍길동, 수원, 서시, 윤동주"], ["두 칸 공백", "홍길동  수원  서시  윤동주"], ["한 칸 공백", "홍길동 수원 서시 윤동주"]])
  test(n + "으로 나뉜 명단을 읽는다", () => assert.deepEqual(R(t).rows, [want]));
test("앞 번호를 뺀다(1. / 1) / 1탭 / 1 공백)", () => { for (const t of ["1. 홍길동\t수원", "1) 홍길동\t수원", "1\t홍길동\t수원", "1 홍길동 수원"]) assert.equal(R(t).rows[0].name, "홍길동", t); });
test("머리글을 건너뛰고 열 순서를 맞춘다", () => { const r = R("번호\t시제목\t성명\t시인\t지역\n1\t서시\t홍길동\t윤동주\t수원"); assert.equal(r.headers.length, 1); assert.deepEqual(r.rows, [want]); });
test("가운데 빈 칸이 있어도 열이 밀리지 않는다", () => { const r = R("홍길동\t\t서시\t윤동주"); assert.equal(r.rows[0].org, ""); assert.equal(r.rows[0].poem, "서시"); });
test("같은 이름을 중복으로 알리고 건너뛴다", () => { const r = R("홍길동\t수원\n홍길동\t화성\n김하나\t오산"); assert.equal(r.rows.length, 3); assert.equal(r.clean.length, 2); assert.match(r.dups[0].reason, /같은 이름/); assert.deepEqual(r.clean.map(x => x.no), [1, 2]); });
test("같은 전화번호와 같은 번호도 알린다", () => { const r = R("1\t홍길동\t수원\t서시\t윤동주\t010-1234-5678\n1\t김하나\t수원\t서시\t윤동주\t01012345678"); assert.match(r.dups[0].reason, /같은 연락처/); assert.match(r.dups[0].reason, /같은 번호/); });
test("숫자만 있는 줄과 칸이 너무 많은 줄은 잘못된 줄이다", () => { const r = R("12345\n가\t나\t다\t라\t마\t바\t사\n홍길동\t수원"); assert.equal(r.bad.length, 2); assert.deepEqual(r.clean.map(x => x.name), ["홍길동"]); });
test("빈 줄은 무시하고 빈 글은 0명이다", () => { assert.equal(R("\n\n홍길동\t수원\n\n").rows.length, 1); assert.equal(R("").rows.length, 0); });
test("지금 명단에 있는 사람도 중복으로 알린다", () => assert.match(R("홍길동\t수원", "participants", [{ name: "홍길동" }]).dups[0].reason, /지금 명단/));
test("심사위원장을 알아본다", () => assert.equal(R("박위원\t문학회\t심사위원장", "judges").rows[0].role, "심사위원장"));

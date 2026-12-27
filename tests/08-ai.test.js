"use strict";
const test = require("node:test"), assert = require("node:assert"), H = require("./harness.js");
const C = H.loadCore(), P = H.plain, NOW = Date.parse("2026-12-27T06:00:00Z");
const G = "AIzaTEST-gemini-000", Q = "gsk_TEST-groq-000", K = "sk-ant-TEST-claude-000", O = "sk-or-TEST-000";
const pool = (list, x) => JSON.stringify({ mode: "smart_free", providers: list.map(([type, apiKey], i) => ({ id: "p" + i, type, apiKey, enabled: true, priority: i + 1 })), ...x });
const reply = (type, t) => type === "gemini" ? { candidates: [{ content: { parts: [{ text: t }] }, finishReason: "STOP" }] } : type === "claude" ? { content: [{ type: "text", text: t }] } : { choices: [{ message: { content: t } }] };
function client(text, handler, x) {
  const calls = [];
  return { calls, c: C.createAIClient({ readPool: () => text, now: () => NOW, fetch: async (u, o) => { calls.push({ u, h: o.headers, b: JSON.parse(o.body) }); const r = await handler(u, calls.length); return { ok: r[0] < 300, status: r[0], headers: { get: () => null }, text: async () => JSON.stringify(r[1]) }; }, ...x }) };
}
const q = { system: "s", user: "u" };
test("Gemini 3.8 요청은 LOW 사고 수준과 헤더 키를 쓴다", () => { const r = C.buildAIRequest("gemini", { key: G, ...q }); assert.match(r.url, /gemini-3\.8-flash:generateContent$/); assert.equal(r.headers["x-goog-api-key"], G); assert.ok(!r.url.includes(G)); assert.equal(r.body.generationConfig.thinkingConfig.thinkingLevel, "LOW"); });
test("gemma에는 사고 수준을 보내지 않는다", () => assert.equal(C.buildAIRequest("gemini", { key: G, model: "gemma-4-26b-a4b-it", ...q }).body.generationConfig.thinkingConfig, undefined));
test("Groq 요청 주소와 인증이 맞다", () => { const r = C.buildAIRequest("groq", { key: Q, ...q }); assert.equal(r.url, "https://api.groq.com/openai/v1/chat/completions"); assert.equal(r.headers.Authorization, "Bearer " + Q); assert.equal(r.body.model, "openai/gpt-oss-120b"); });
test("OpenRouter에 Referer를 보내고 헤더에 한글을 그대로 넣지 않는다", () => { const r = C.buildAIRequest("openrouter", { key: O, ...q }); assert.equal(r.headers["HTTP-Referer"], "https://gdhan77-cell.github.io/"); assert.doesNotThrow(() => new Headers(r.headers)); assert.equal(decodeURIComponent(r.headers["X-Title"]), "시낭송대회 AI 지휘본부"); });
test("Claude 요청에는 버전이 있고 temperature가 없으며 5-6만 output_config를 보낸다", () => { const r = C.buildAIRequest("claude", { key: K, temperature: .5, ...q }); assert.equal(r.headers["anthropic-version"], "2026-10-21"); assert.ok(!("temperature" in r.body)); assert.equal(r.body.output_config.effort, "low"); assert.equal(C.buildAIRequest("claude", { key: K, model: "claude-sonnet-4-6", ...q }).body.output_config, undefined); });
for (const [t, k] of [["gemini", G], ["groq", Q], ["openrouter", O]]) test(t + " 성공 응답을 글로 돌려준다", async () => { const x = client(pool([[t, k]]), async () => [200, reply(t, "좋은 글")]), r = await x.c.generate(q); assert.equal(r.ok, true); assert.equal(r.text, "좋은 글"); assert.equal(r.provider, t); });
test("Claude만 있을 때도 성공한다", async () => { const x = client(JSON.stringify({ claudeKey: K }), async () => [200, reply("claude", "글")]); assert.equal((await x.c.generate(q)).text, "글"); });
test("첫 키가 429면 다음 키로 넘어가고, 막힌 키는 잠시 쉰다", async () => { const x = client(pool([["gemini", G], ["groq", Q]]), async u => u.includes("google") ? [429, { error: { message: "quota" } }] : [200, reply("groq", "글")]); assert.equal((await x.c.generate(q)).provider, "groq"); assert.equal(x.calls.length, 2); await x.c.generate(q); assert.equal(x.calls.length, 3); });
test("404면 같은 키로 다음 모델을 써 본다", async () => { const x = client(pool([["gemini", G]]), async (u, n) => n === 1 ? [404, { error: { message: "not found" } }] : [200, reply("gemini", "글")]), r = await x.c.generate(q); assert.equal(r.ok, true); assert.equal(r.model, "gemini-4-hydrogen"); });
test("Gemini 일일 한도를 분당 한도와 구분한다", () => {
  const f = id => C.classifyAIError(429, { error: { message: "quota", details: [{ violations: [{ quotaId: id }] }, { retryDelay: "20s" }] } }, null, { type: "gemini", now: NOW });
  const d = f("GenerateRequestsPerDayPerProjectPerModel-FreeTier"), m = f("GenerateRequestsPerMinutePerProject"); assert.equal(d.scope, "day"); assert.match(d.message, /오후 5시/); assert.ok(d.waitMs > 3600000); assert.equal(m.scope, "minute"); assert.equal(m.waitMs, 20000);
});
for (const [s, code, re] of [[401, "auth", /키가 거부/], [402, "billing", /크레딧/], [403, "auth", /키가 거부/], [404, "model", /모델/], [500, "server", /서버/], [503, "server", /서버/]]) test("오류 " + s + "를 한국어로 알린다", () => { const r = C.classifyAIError(s, { error: { message: "x" } }, null, { type: "groq" }); assert.equal(r.code, code); assert.match(r.message, re); });
test("네트워크 오류와 인터넷 끊김을 한국어로 알린다", async () => { const bad = async () => { throw new TypeError("Failed to fetch"); }; assert.match((await client(pool([["groq", Q]]), bad).c.generate(q)).message, /연결하지 못했습니다/); assert.match((await client(pool([["groq", Q]]), bad, { online: () => false }).c.generate(q)).message, /인터넷이 끊겨/); });
test("답이 없으면 정한 시간에 멈춘다", async () => { const c = C.createAIClient({ readPool: () => pool([["groq", Q]]), timeoutMs: 40, fetch: () => new Promise(() => {}) }), r = await c.generate(q); assert.equal(r.code, "timeout"); });
test("오류 글에서 키를 가린다", () => { const m = C.classifyAIError(400, { error: { message: "bad key " + Q } }, null, { type: "groq", key: Q }); assert.ok(!JSON.stringify(m).includes(Q)); assert.match(m.message, /\[키 가림\]/); assert.equal(C.redactKey("a " + G, G), "a [키 가림]"); });
test("키가 없으면 템플릿을 쓰라고 하고 아무 데도 보내지 않는다", async () => { const x = client("", async () => [200, {}]), r = await x.c.generate(q); assert.equal(r.code, "nokey"); assert.equal(x.calls.length, 0); assert.equal(C.aiBadge(C.parseAIPool("")), "기본 템플릿 모드"); assert.equal(C.parseAIPool("{깨짐").usable, 0); });
test("무료만 쓰기로 한 사람에게는 Claude를 부르지 않는다", () => { assert.equal(C.parseAIPool(pool([["groq", Q]], { mode: "free_only", claudeKey: K })).claude, null); assert.ok(C.parseAIPool(pool([["groq", Q]], { mode: "claude_last", claudeKey: K })).claude); });
test("앱이 AI를 써도 풀 저장소는 쓰지도 바꾸지도 않는다", async () => {
  const text = pool([["groq", Q]]), a = H.loadApp({ storage: { "sr.b1.onboarded": "1", han_free_ai_pool_v1: text }, fetch: async () => ({ ok: false, status: 429, headers: { get: () => null }, text: async () => "{}" }) });
  await a.win.SRFreeAI.generate(q); a.app.save(); assert.equal(a.storage.getItem("han_free_ai_pool_v1"), text); assert.ok(!a.storage.writes.includes("han_free_ai_pool_v1")); assert.ok(!a.storage.getItem(H.KEY).includes(Q));
});
const e = { name: "제17회 수원화성 전국시낭송대회", round: 17, date: "2027-05-15", start: "14:00", venue: "교육1964", addr: "수원시", awards: C.CONTESTS.SR16.preset, judges: 5, org: "수원시낭송가협회", chairLabel: "수원시낭송가협회 회장 정인성", phone: "", participants: 0, past: false, winners: [] };
for (const k of ["notice", "press", "greeting", "sms", "script"]) test("템플릿 초안: " + C.DRAFTS[k].name, () => { const t = C.draftTemplate(k, e, {}); assert.ok(t.length > 100); assert.ok(t.includes(e.name)); assert.match(t, /2027년 5월 15일\(토\)/); assert.doesNotMatch(t, /undefined|NaN|null|대회은|대회을/); });
test("AI로 보낼 때 이름·전화번호를 가렸다가 되살린다", () => { const s = "문의 김영자 010-1234-5678", m = C.maskPeople(s, ["김영자"]); assert.doesNotMatch(m.text, /김영자|010/); assert.equal(C.unmaskPeople(m.text, m.map).text, s); assert.equal(C.unmaskPeople("", m.map).missing, 2); });

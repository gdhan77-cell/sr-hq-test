"use strict";
/* index.html의 <script>를 꺼내 가짜 브라우저(vm)에서 실행한다. 외부 패키지 없음. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const FILE = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(FILE, "utf8");
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
const code = scripts[0];
const coreCode = code.slice(code.indexOf("/* SRCORE:START */"), code.indexOf("/* SRCORE:END */"));
const KEY = "sr.b1.v1";

/* vm 안에서 만든 객체를 deepEqual로 비교할 수 있게 바꾼다 */
const plain = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));

function loadCore() {
  /* document·localStorage가 없는 곳에서도 돌아야 한다 */
  const ctx = vm.createContext({ setTimeout, clearTimeout, AbortController });
  vm.runInContext(coreCode, ctx);
  return ctx.SRCore;
}

function fakeStorage(init, opt) {
  const map = new Map(Object.entries(init || {})), writes = [];
  return {
    writes, map,
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => {
      writes.push(k);
      if (opt && opt.full) { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; }
      map.set(k, String(v));
    },
    removeItem: k => { map.delete(k); }
  };
}
function fakeElement(id) {
  const cls = new Set(), attrs = {};
  return {
    id, innerHTML: "", textContent: "", value: "", style: {}, children: [], isConnected: true, clientWidth: 390,
    classList: {
      add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), contains: c => cls.has(c),
      toggle: (c, on) => { const v = on === undefined ? !cls.has(c) : !!on; v ? cls.add(c) : cls.delete(c); return v; }
    },
    setAttribute: (k, v) => { attrs[k] = String(v); }, getAttribute: k => k in attrs ? attrs[k] : null, removeAttribute: k => { delete attrs[k]; },
    addEventListener() {}, appendChild(c) { this.children.push(c); return c; }, remove() {}, focus() {}, blur() {}, click() {}, select() {},
    scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null
  };
}
/* 앱 전체를 띄운다. opt: {storage, full, now, fetch} → {S(), app, el(id), storage, core} */
function loadApp(opt) {
  opt = opt || {};
  const storage = fakeStorage(opt.storage, opt), els = {}, now = new Date(opt.now || "2026-12-27T15:00:00").getTime();
  class FakeDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(now); }
    static now() { return now; }
  }
  const el = id => els[id] || (els[id] = fakeElement(id));
  const document = {
    body: el("body"), head: el("head"), documentElement: el("html"), activeElement: null, hidden: false,
    getElementById: el, createElement: () => fakeElement(""), addEventListener() {}, querySelector: s => s === ".app" ? el("app") : null,
    querySelectorAll: () => [], execCommand: () => true
  };
  const win = {
    document, localStorage: storage, Date: FakeDate, navigator: { onLine: true, userAgent: "test" }, location: { href: "https://example.test/", protocol: "https:" },
    fetch: opt.fetch || (() => Promise.reject(new Error("시험에서는 인터넷을 쓰지 않는다"))), console, AbortController, Blob, URL,
    setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: false, addEventListener() {} }), print() {}
  };
  win.window = win;
  /* 제품 코드에는 시험용 구멍이 없다. 여기서만 닫는 줄 앞에 노출 코드를 끼운다. */
  const names = ["renderHome", "renderBoard", "renderTeam", "renderScore", "renderDocs", "renderRoster", "renderSettings", "renderGuide",
    "docProgram", "docBadges", "docSeats", "docScore", "docTally", "docCharter", "openTask", "openDraft", "openNewContest", "openContact", "swapState", "save", "render"];
  const at = code.lastIndexOf("})();");
  const run = code.slice(0, at) + ";window.__T={S:function(){return S;}," + names.map(n => n + ":" + n).join(",") + "};" + code.slice(at);
  vm.runInContext(run, vm.createContext(win), { filename: "index.html" });
  return { S: win.__T.S, app: win.__T, el, storage, core: win.SRCore, win };
}
module.exports = { FILE, html, scripts, code, coreCode, KEY, plain, loadCore, loadApp, fakeStorage };

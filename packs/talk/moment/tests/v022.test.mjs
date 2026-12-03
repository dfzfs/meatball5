// 0.22: 🎭 나는 — before my first line I may speak as another person, also when they spoke to me first. Invented names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

async function dom() {
    for (const p of ['../../../../node_modules/jsdom/lib/api.js', 'jsdom']) { try { const m = await import(p); return m.JSDOM ?? m.default?.JSDOM; } catch (e) { /* next */ } }
    return null;
}
async function page() {
    const JSDOM = await dom();
    if (!JSDOM) return null;
    const w = new JSDOM('<!doctype html><html><head></head><body><div id="chat"><div class="mes last_mes" mesid="1"><div class="mes_block"><div class="mes_text">x</div></div></div></div></body></html>', { pretendToBeVisual: true }).window;
    for (const k of ['window', 'document', 'Node', 'HTMLElement', 'Event', 'CustomEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
    w.Element.prototype.scrollIntoView ??= function () {};
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball_moment: { v: 16 } } }) };
    return { w, d: w.document, sheet: await import('../src/sheet.js') };
}
const BASE = { turn: 1, max: 0, busy: false, ended: false, user: '하나', mood: 'smile', face: '', myFace: '', faceOf: () => '', faceBy: () => '', items: ['우산', '단팥빵'], meter: 3, warm0: 2, question: '', gift: '', giving: '', cast: ['도윤'], options: [] };
const H = () => { const seen = []; return { seen, say: (...a) => seen.push(['say', ...a]), leave: () => seen.push(['leave']), give: (x) => seen.push(['give', x]), finish() {}, hide() {}, edit() {}, del() {}, rename() {}, suggest() {}, openBook() {}, skipBook() {} }; };
const click = (el) => el.dispatchEvent(new window.Event('click', { bubbles: true }));

test('🎭 나는: chips before my first line; picking one calls playAs; gone once I have spoken', async (t) => {
    const P = await page(); if (!P) { t.skip('no jsdom here'); return; }
    const { d, sheet } = P, seen = [], h = { ...H(), playAs: (n) => seen.push(n) };
    sheet.draw({ ...BASE, type: 'talk', who: '도윤', hook: true, asPick: ['하나', '세라'], as: '', log: [{ me: false, who: '도윤', text: '왔어?' }] }, h);
    const chips = [...d.querySelectorAll('.mbm-asrow .mbm-chip')];
    assert.deepEqual(chips.map((b) => b.textContent), ['하나', '세라']);
    assert.ok(chips[0].classList.contains('on'), 'myself by default');
    click(chips[1]); click(d.querySelector('.mbm-asrow .mbm-link'));
    assert.deepEqual(seen, ['세라', '']);
    sheet.draw({ ...BASE, type: 'talk', who: '도윤', asPick: ['하나', '세라'], as: '세라', log: [] }, h);
    assert.ok(d.querySelector('.mbm-asrow .mbm-chip.on').textContent === '세라');
    sheet.draw({ ...BASE, type: 'talk', who: '도윤', asPick: null, log: [{ me: true, text: '응.' }] }, h);
    assert.equal(d.querySelector('.mbm-asrow'), null);
    sheet.close();
});

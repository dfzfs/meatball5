// 🎮 chat cards: a failed call gives the button back; a purchase is counted once even when the story repeats it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, page } from '../../../tests/harness.mjs';
import { keep } from '../../../src/core/world.js';

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const CHAT = () => chatOf([{ user: '들어가자.' }, { reply: '작은 잡화점.' }], '달래');
function ctxFor(t, id, answers) {
    const i = t.E.lastReply(), m = t.chat[i];
    return { i, last: true, fp: t.fingerprint(m), text: m.mes, shown: m.mes, marks: [], env: t.E.envOf(id), state: () => t.E.state(id), ask: async () => answers.shift() ?? '', tap: (k, v) => t.E.envOf(id).tap(k, v), fix: (k, v) => t.E.fix(k, v), save() { t.E.touch(); }, toast() {}, redraw() {} };
}
const draw = (r, ctx) => { const el = document.createElement('div'); el.innerHTML = r.html; r.bind?.(el, ctx); return el; };

test('🛒 진열 보기: a failed call gives the button back; buying moves money and the thing once', async () => {
    page();
    const t = await setup({ apps: ['scene', 'wallet', 'bag', 'market'], chat: CHAT(), user: '하루' });
    keep(t.md, { money: { unit: '은화', pay: 2 } });
    t.record(1, [['loc', '항구 마을 > 잡화점'], ['cash', '=100']]);
    const def = t.E.reg.get('market'), answers = ['', '{"items":[{"name":"밧줄","price":30,"kg":1},{"name":"등불","price":45,"kg":0.5}]}'];
    let ctx = ctxFor(t, 'market', answers), el = draw(def.card(ctx), ctx);
    el.querySelector('[data-look]').click(); await wait();
    assert.equal(el.querySelector('[data-look]').disabled, false, 'given back');
    el.querySelector('[data-look]').click(); await wait();
    ctx = ctxFor(t, 'market', answers); el = draw(def.card(ctx), ctx);
    assert.match(el.textContent, /밧줄/);
    el.querySelector('[data-buy="0"]').click();
    assert.equal(t.state('wallet').cash, 70);
    assert.deepEqual(t.state('bag').items, ['밧줄']);
    // the newest reply's card stays open for more
    ctx = ctxFor(t, 'market', answers); el = draw(def.card(ctx), ctx);
    assert.ok(el.querySelector('[data-buy="1"]'));
    // the next reply writes the same purchase: not counted again
    t.chat.push({ is_user: true, name: '하루', mes: '고마워요.' }, { is_user: false, name: '달래', mes: '밧줄을 샀다.' });
    t.record(3, [['cash', '-30 | 밧줄'], ['got', '밧줄']]);
    assert.equal(t.state('wallet').cash, 70);
    assert.equal(t.state('bag').qty['밧줄'] ?? 1, 1);
});

test('🔨 the card offers what can be made now; a tap makes it and the materials go', async () => {
    page();
    const t = await setup({ apps: ['bag', 'craft'], chat: CHAT(), user: '하루' });
    t.record(1, [['got', '나뭇가지 ×2'], ['got', '돌 ×2'], ['got', '풀줄기 ×2']]);
    const def = t.E.reg.get('craft'), ctx = ctxFor(t, 'craft', []);
    const r = def.card(ctx);
    const el = draw(r, ctx);
    const b = el.querySelector('[data-make="돌도끼"]');
    assert.ok(b);
    b.click();
    assert.deepEqual(t.state('bag').items, ['돌도끼']);
    assert.deepEqual(t.state('craft').tools, ['돌도끼']);
});

test('5.1 icons: shop shelf · found things · recipes show the thing\'s picture, as the bag does', async () => {
    page();
    const t = await setup({ apps: ['scene', 'wallet', 'bag', 'market', 'loot'], chat: CHAT(), user: '하루' });
    t.record(1, [['loc', '항구 마을 > 잡화점'], ['cash', '=100']]);
    t.E.envOf('market').store.shops = { 잡화점: [{ name: '밧줄', price: 30, kg: 1 }, { name: '등불', price: 45, kg: 0.5 }] };
    const ctx = ctxFor(t, 'market', []), el = draw(t.E.reg.get('market').card(ctx), ctx);
    assert.equal(el.querySelectorAll('.mb5-ic').length, 2);
    assert.ok(el.querySelector('.mb5-ic svg, .mb5-ic .mb5-px'), 'a picture (or its stand-in until the set arrives)');
    const lctx = ctxFor(t, 'loot', []);
    t.E.envOf('loot').store.found = { [`${lctx.fp}:창고`]: [{ name: '녹슨 칼', kg: 1 }] };
    const lel = draw(t.E.reg.get('loot').marks.loot('창고', lctx), lctx);
    assert.equal(lel.querySelectorAll('.mb5-ic').length, 1);
});

test('🛒 5.1.1 money never written: not «0» with every button off — the card asks how much, once', async () => {
    page();
    const t = await setup({ apps: ['scene', 'wallet', 'bag', 'market'], chat: CHAT(), user: '하루' });
    t.record(1, [['loc', '항구 마을 > 잡화점']]);
    t.E.envOf('market').store.shops = { 잡화점: [{ name: '밧줄', price: 30, kg: 1 }, { name: '등불', price: 45, kg: 0.5 }] };
    let ctx = ctxFor(t, 'market', []), el = draw(t.E.reg.get('market').card(ctx), ctx);
    assert.equal(el.querySelector('[data-buy="0"]').disabled, false);
    el.querySelector('[data-cashin]').value = '40';
    el.querySelector('[data-setcash]').click();
    assert.equal(t.state('wallet').cash, 40);
    ctx = ctxFor(t, 'market', []); el = draw(t.E.reg.get('market').card(ctx), ctx);
    assert.equal(el.querySelector('[data-setcash]'), null);
    assert.equal(el.querySelector('[data-buy="1"]').disabled, true, 'now it is known: 45 is too dear');
});

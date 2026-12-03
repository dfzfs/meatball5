// 4.29: 채팅 속 카드 (an app's card at the story's mark and under a reply) and app themes. Made-up names only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, page, src } from './harness.mjs';

const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const toy = (seen) => ({
    api: 1, id: 'toyshop', name: '장난감 가게', icon: '🧸', cost: 'zero',
    keys: [{ id: 'toy', line: 'toy: a toy bought' }],
    start: () => ({ toys: [] }), reduce(S, { k, v }) { if (k === 'toy') S.toys.push(v); },
    marks: { shelf: (arg, ctx) => ({ html: `<div class="mb4-chatcard"><b>${arg || '가게'}</b><button data-buy>사기</button>${ctx.last ? '' : '<i>영수증</i>'}</div>`, bind: (el, c) => el.querySelector('[data-buy]').addEventListener('click', () => { seen.fix = c.fix('toy', '팽이'); }) }) },
    card: (ctx) => (ctx.last ? `<div class="mb4-chatcard">장난감 ${ctx.state().toys.length}개</div>` : ''),
});

test('a mark in a reply becomes the app\'s card there; the mark itself never shows; the newest reply gets a card under it', async () => {
    const dom = page(), d = dom.window.document, seen = {};
    const t = await setup({ apps: ['scene'], chat: chatOf([{ reply: '골목 끝에 작은 가게가 있었다.' }, { user: '들어가 보자' }, { reply: '종이 딸랑 울렸다.\n⟦shop:없는 가게⟧\n⟦shelf:달빛 장난감⟧\n"어서 와요."' }]) });
    t.E.add(toy(seen));
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: { on: true, hud: false, chips: true, apps: {} } }, getCurrentChatId: () => 'c1', saveMetadataDebounced() {}, chatMetadata: {} }) };
    d.getElementById('chat').innerHTML = [0, 1, 2].map((i) => `<div class="mes" mesid="${i}"><div class="mes_block"><div class="mes_text">${t.chat[i].mes.split('\n').map((l) => `<p>${l}</p>`).join('')}</div></div></div>`).join('');
    const F = await import(src('ui/frame.js'));
    F.mount(t.E); await wait();
    const last = d.querySelector('.mes[mesid="2"]');
    assert.doesNotMatch(last.querySelector('.mes_text').textContent, /⟦/, 'marks are hidden, also one no app knows');
    const mid = last.querySelector('.mb4-mid[data-app="toyshop"]');
    assert.ok(mid, 'the card sits where the mark was'); assert.match(mid.textContent, /달빛 장난감/);
    assert.equal(mid.previousElementSibling?.textContent, '종이 딸랑 울렸다.', 'right after the sentence before the mark');
    assert.match(last.querySelector('.mb4-cards').textContent, /장난감 0개/);
    assert.equal(d.querySelector('.mes[mesid="1"] .mb4-cards'), null, 'never under the person\'s message');
    assert.equal(d.querySelector('.mes[mesid="0"] .mb4-cards'), null, 'the app drew nothing for an older reply');
    mid.querySelector('[data-buy]').click();
    assert.equal(seen.fix, true, 'the newest reply\'s card may change what is kept');
    assert.deepEqual(t.state('toyshop').toys, ['팽이']);
    F.draw(); await wait();
    assert.match(last.querySelector('.mb4-cards').textContent, /장난감 1개/, 'drawn again when it changed');
    F.unmount();
    assert.equal(d.querySelector('.mb4-cards, .mb4-mid'), null, 'switched off: nothing of ours stays');
});

test('marks are taken out of what the reader reads and what the main model is sent', async () => {
    const T = await import(src('core/text.js'));
    const list = [{ mes: '문이 열렸다.\n⟦shelf:달빛⟧\n"안녕."' }, { mes: '그냥 ⟦shelf⟧ 걸었다.' }];
    assert.equal(T.tailsOut(list), 2);
    assert.equal(list[0].mes, '문이 열렸다.\n"안녕."'); assert.equal(list[1].mes, '그냥 걸었다.');
    assert.equal(T.cleanText('가게 ⟦shelf:x⟧ 앞'), '가게 앞');
    assert.deepEqual(T.marksIn('a ⟦shelf:달빛 장난감⟧ b ⟦dice⟧'), [{ name: 'shelf', arg: '달빛 장난감' }, { name: 'dice', arg: '' }]);
});

test('an app\'s themes: checked, listed while it is on, gone with it', async () => {
    const { checkDef } = await import(src('core/registry.js'));
    assert.equal(checkDef({ api: 1, id: 'x1', themes: [{ id: 'cozy-wood', name: '나무', css: '' }] }), '');
    assert.equal(checkDef({ api: 1, id: 'x1', themes: [{ id: 'Bad Id', name: '나무', css: '' }] }), 'bad-themes');
    assert.equal(checkDef({ api: 1, id: 'x1', marks: { shelf: 'no' } }), 'bad-marks');
    page();
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: { on: true, panel: { theme: 'cozy-wood' } } }, getCurrentChatId: () => 'c1' }) };
    const L = await import(src('st/look.js'));
    L.addThemes('x1', [{ id: 'cozy-wood', name: '나무', css: ':root.mb4-th-cozy-wood .mb4-ui{--mb-r2:0}' }]);
    assert.ok(L.allThemes().some(([k, n]) => k === 'cozy-wood' && n === '나무'));
    assert.ok(document.documentElement.classList.contains('mb4-th-cozy-wood'));
    assert.ok(document.getElementById('mb4-theme-x-cozy-wood'));
    L.dropThemes('x1');
    assert.equal(L.allThemes().some(([k]) => k === 'cozy-wood'), false);
    assert.equal(document.getElementById('mb4-theme-x-cozy-wood'), null);
    assert.equal(document.documentElement.classList.contains('mb4-th-cozy-wood'), false);
});

test('4.31.3 a mark split by the page (a theme wraps 「…」 in <q><span>) still becomes the card and never shows', async () => {
    const dom = page(), d = dom.window.document, seen = {};
    const t = await setup({ apps: ['scene'], chat: chatOf([{ reply: '골목.' }, { user: '들어가자' }, { reply: '문이 열렸다.\n⟦shelf:가게 「달빛」⟧\n"어서 와요."' }]) });
    t.E.add(toy(seen));
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: { on: true, hud: false, chips: true, apps: {} } }, getCurrentChatId: () => 'c1', saveMetadataDebounced() {}, chatMetadata: {} }) };
    d.getElementById('chat').innerHTML = `<div class="mes" mesid="0"><div class="mes_text"><p>골목.</p></div></div><div class="mes" mesid="1"><div class="mes_text"><p>들어가자</p></div></div>`
        + `<div class="mes" mesid="2"><div class="mes_text"><p>문이 열렸다.</p><p>⟦shelf:가게 <q><span class="lead">「달</span>빛」</q>⟧</p><p>옆 가게 <q>「해」</q>도 열었다. <q>"어서 와요."</q></p></div></div>`;
    const F = await import(src('ui/frame.js'));
    F.mount(t.E); await wait();
    const last = d.querySelector('.mes[mesid="2"]');
    const story = last.querySelector('.mes_text').cloneNode(true); story.querySelectorAll('.mb4-mid').forEach((x) => x.remove());
    assert.doesNotMatch(story.textContent, /⟦|⟧|달빛」/, 'none of the mark is left');
    assert.equal(story.querySelectorAll('p').length, 2, 'the line that held only the mark is gone');
    const mid = last.querySelector('.mb4-mid[data-app="toyshop"]');
    assert.ok(mid, 'the card is drawn'); assert.match(mid.textContent, /가게 「달빛」/);
    assert.equal(mid.previousElementSibling?.textContent, '문이 열렸다.', 'where the mark was');
    assert.match(last.querySelector('.mes_text').textContent, /옆 가게 「해」도 열었다/, 'other quoted words stay');
    F.unmount();
});

test('4.31.3 a translator that swaps a reply\'s text brings the card back at the mark', async () => {
    const dom = page(), d = dom.window.document, seen = {};
    const t = await setup({ apps: ['scene'], chat: chatOf([{ reply: '골목.' }, { user: '들어가자' }, { reply: 'The door opened.\n⟦shelf:Moon Toys⟧\n"Hello."' }]) });
    t.E.add(toy(seen));
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: { on: true, hud: false, chips: true, apps: {} } }, getCurrentChatId: () => 'c1', saveMetadataDebounced() {}, chatMetadata: {} }) };
    d.getElementById('chat').innerHTML = `<div class="mes" mesid="0"><div class="mes_text"><p>골목.</p></div></div><div class="mes" mesid="1"><div class="mes_text"><p>들어가자</p></div></div><div class="mes" mesid="2"><div class="mes_text"><p>The door opened.</p><p>⟦shelf:Moon Toys⟧</p><p>"Hello."</p></div></div>`;
    const F = await import(src('ui/frame.js'));
    F.mount(t.E); await wait();
    const text = d.querySelector('.mes[mesid="2"] .mes_text');
    assert.ok(text.querySelector('.mb4-mid'), 'drawn on the original');
    text.innerHTML = '<p>문이 열렸다.</p><p>⟦shelf:Moon Toys⟧</p><p>"안녕."</p>';   // the translation arrives
    await wait(400);
    assert.ok(text.querySelector('.mb4-mid'), 'drawn again on the translation');
    assert.doesNotMatch(text.textContent.replace(text.querySelector('.mb4-mid').textContent, ''), /⟦/);
    F.unmount();
});

test('5.1.1 a translator that drops the mark: the card comes back at the end of the reply, once', async () => {
    const dom = page(), d = dom.window.document, seen = {};
    const t = await setup({ apps: ['scene'], chat: chatOf([{ reply: '골목.' }, { user: '들어가자' }, { reply: '⟦shelf:Moon Toys⟧The door opened.\n"Hello."' }]) });
    t.E.add(toy(seen));
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: { on: true, hud: false, chips: true, apps: {} } }, getCurrentChatId: () => 'c1', saveMetadataDebounced() {}, chatMetadata: {} }) };
    d.getElementById('chat').innerHTML = `<div class="mes" mesid="0"><div class="mes_text"><p>골목.</p></div></div><div class="mes" mesid="1"><div class="mes_text"><p>들어가자</p></div></div><div class="mes" mesid="2"><div class="mes_text"><p>문이 열렸다.</p><p>"안녕."</p></div></div>`;
    const F = await import(src('ui/frame.js'));
    F.mount(t.E); await wait();
    const text = d.querySelector('.mes[mesid="2"] .mes_text');
    assert.equal(text.querySelectorAll('.mb4-mid').length, 1, 'drawn although the shown text has no mark');
    F.draw(); await wait();
    assert.equal(text.querySelectorAll('.mb4-mid').length, 1, 'never twice');
    F.unmount();
});

test('4.31.3 a cut never leaves half an emoji', async () => {
    const T = await import(src('core/text.js'));
    const c = T.clip('비 · 🌧 소나기', 5);
    assert.doesNotMatch(c, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    assert.equal(T.whole('a\ud83d'), 'a'); assert.equal(T.whole('🌧'), '🌧');
});

// 5.1: 색 아이콘 — things get colour (a pastel inside the line drawing), bag slots get pixel pictures; the frame stays line.
// Every name and thing here is made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { setup, chatOf, page, src } from './harness.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const sheet = (f) => readFileSync(new URL(`../${f}`, import.meta.url));

test('pixel words: a thing name finds its emoji (longest word, particles, counts); a place or nothing gets none', async () => {
    const D = await import(src('core/pxdict.js'));
    const want = { '단팥빵': '🍞', '낡은 열쇠 ×2': '🗝', '곡괭이를': '⛏', '회복 물약 3개': '🧪', '은화': '🪙', '장검': '🗡', '사과 (3)': '🍎', '마법 지팡이': '🪄', '주사위': '🎲', '3 potions': '🧪', '털실 뭉치': '🧶', '깃잎나무 열매': '🫐', '해바라기 씨앗': '🌱', '나뭇가지': '🪵' };
    for (const [n, e] of Object.entries(want)) assert.equal(D.emojiFor(n), e, n);
    assert.equal(D.emojiFor('이름 모를 것'), '');
    assert.equal(D.emojiFor(''), '');
    assert.ok(D.ROW_COUNT > 500, `${D.ROW_COUNT} rows`);
});
test('pixel sheet: every emoji the word lists use is on the sheet; the sheet is small and loaded only when needed', async () => {
    const [D, P, M] = await Promise.all([import(src('core/pxdict.js')), import(src('ui/pxdata.js')), import(src('core/pxmap.js'))]);
    const K = new Set(P.KEYS.split('\u0001'));
    const used = [...D.PX_ROWS.map((r) => r[0]), ...Object.values(M.LI_PX)].map((e) => e.replace(/\uFE0F/g, ''));
    assert.deepEqual(used.filter((e) => !K.has(e)), []);
    assert.ok(K.size > 1800, `${K.size} pictures`);
    const png = sheet('img/px/emoji.png');
    assert.equal(png.readUInt32BE(16), P.COLS * 9, 'sheet width = columns × 9');
    assert.equal(png.readUInt32BE(20), P.ROWS * 9, 'sheet height = rows × 9');
    assert.ok(statSync(new URL('../img/px/emoji.png', import.meta.url)).size < 160 * 1024);
    assert.match(read('img/px/LICENSE.txt'), /PixelTwemoji[\s\S]*Twemoji[\s\S]*Attribution 4\.0/);
    for (const f of ['index.js', 'src/ui/bigico.js', 'src/ui/bag.js', 'src/ui/panel.js', 'src/ui/frame.js', 'src/ui/win.js'])
        assert.equal(/^import [^;]*(pxdata|pxdict|pxmap|tint)\.js/m.test(read(f)) && !f.endsWith('bigico.js'), false, f);
    assert.match(read('src/ui/px.js'), /Promise\.all\(\[import\('\.\/pxdata\.js'\)/);
});

async function bigWith(icons) {
    const t = await setup({ apps: ['wallet', 'bag'], chat: chatOf([{ user: '안녕' }, { reply: '좋은 아침.' }], '도윤'), user: '하나', char: '도윤' });
    const dom = page();
    t.cfg.icons = icons;
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball5: t.cfg }, saveSettingsDebounced() {}, chatMetadata: {}, chat: t.chat }) };
    const big = await import(src('ui/bigico.js'));
    await big.load();
    return { big, d: dom.window.document, t };
}
test('색 아이콘 (default): a slot is a pixel picture at a whole scale; a small icon is the line drawing with its colour inside', async () => {
    const { big } = await bigWith(undefined);
    assert.equal(big.colorOn(), true, 'on by default');
    const PX = await import(src('ui/px.js')); await PX.load();
    const slot = big.thing('낡은 열쇠', 22, 'item', { slot: true });
    assert.match(slot, /class="mb5-px" style="--k:3;--c:\d+;--r:\d+"/);
    const small = big.thing('낡은 열쇠', 13);
    assert.match(small, /<svg data-duo="1"[^>]*stroke="#b07d12"/, 'gold line');
    assert.match(small, /<path fill="#ffe08a"/, 'pastel inside');
    assert.match(big.thing('이름 모를 것', 22, 'item', { slot: true }), /mb5-px[^>]*data-ico="package"/, 'a name nothing fits -> the pixel box');
    assert.doesNotMatch(big.thing('골목 빵집', 16, 'place'), /data-duo/, 'places stay plain line');
    assert.match(big.tinted('coins', 12), /data-duo="1"/);
    assert.doesNotMatch(big.tinted('settings', 12), /data-duo/, 'the frame stays line');
    assert.match(big.chipLine('💰 −3,000'), /data-duo="1"[\s\S]*<span>−3,000<\/span>/);
    assert.match(big.chipLine('📌 약속', 'pin'), /<svg[^>]*>.*<span>약속<\/span>/s);
    assert.equal(big.chipLine('🏷 키 큰'), '', 'an emoji with no drawing stays as it is');
});
test('선만 / 이모지: no colour, no pixel sheet', async () => {
    for (const v of ['line', 'emoji']) {
        const { big } = await bigWith(v);
        assert.equal(big.colorOn(), false, v);
        assert.doesNotMatch(big.thing('낡은 열쇠', 22, 'item', { slot: true }), /mb5-px|data-duo/, v);
        assert.doesNotMatch(big.tinted('coins', 12), /data-duo/, v);
    }
});
test('a slot drawn before the sheets arrive is filled in where it stands', async () => {
    const { big, d } = await bigWith('pic');
    const PX = await import(src('ui/px.js')); await PX.load();
    d.body.insertAdjacentHTML('beforeend', `<div id="s"><svg class="mb4-li" data-thing="해바라기 씨앗" data-kind="item" data-px="22" width="22"></svg></div>`);
    assert.ok(big.hydrate(d) >= 1);
    assert.ok(d.querySelector('#s .mb5-px'), 'became the pixel picture');
});

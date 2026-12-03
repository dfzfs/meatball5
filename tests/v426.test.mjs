// 4.26 leftovers (미트볼 순간 itself moved out to meatball4-moment in 4.30; see the 4.30 tests). Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { page } from './harness.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

function fakeST(es) {
    const box = document.createElement('div'); box.id = 'extensions_settings2'; document.body.appendChild(box);
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: es, saveSettingsDebounced() {}, chat: [], name1: '보라', characters: [], eventSource: { on() {}, removeListener() {} }, event_types: {} }) };
    return box;
}

test('phones have the side panel only: on a narrow screen 화면 꾸미기 and 설정 offer no corner layout', () => {
    const w = read('src/ui/win.js'), p = read('src/ui/panel.js');
    assert.match(p, /if \(narrow\(\)\) return 'drawer';/, 'a narrow screen never gets the corner layout');
    assert.match(w, /phone = panelMod\.narrow\(\), corner = !phone && P\.layout === 'corner'/);
    assert.match(w, /\$\{phone \? kit\.hint\('휴대폰에서는 가장자리 패널만 써요/);
    assert.match(w, /\$\{panelMod\.narrow\(\) \? '' : `<label class="mb4-label">배치<\/label>/);
});

test('답 끝 기록 한 줄 is hidden even when the emoji are drawn as pictures (<img alt="📅">), a real picture still stops it', async () => {
    const dom = page();
    const { stripDrawn } = await import('../src/st/tailhide.js');
    const mes = '비가 그쳤다.\n\n<meatball4>\n[ 📅 3월 2일 · 🕗 오후 · 📍 골목 빵집 ]\n📌 약속: 하나→보리=먼저 연락하기 💌\n</meatball4>';
    const em = (c) => `<img class="emoji" alt="${c}" src="e.svg">`;
    const el = document.createElement('div');
    el.innerHTML = `<p>비가 그쳤다.</p><p>[ ${em('📅')} 3월 2일 · ${em('🕗')} 오후 · ${em('📍')} 골목 빵집 ]</p><p>${em('📌')} 약속: 하나→보리=먼저 연락하기 ${em('💌')}</p>`;
    assert.ok(stripDrawn(el, mes));
    assert.equal(el.innerHTML, '<p>비가 그쳤다.</p>');
    const el2 = document.createElement('div');
    el2.innerHTML = `<p>비가 그쳤다.</p><p>${em('📌')} 약속: 하나→보리=먼저 연락하기 💌</p><img src="photo.png">`;
    assert.equal(stripDrawn(el2, mes), false);
    dom.window.close();
});

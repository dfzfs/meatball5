// 1.0: 미트볼 순간 is its own extension — one 미트볼 app (id moment): on = start, off = stop, its screen = its settings.
// Run from meatballstats4 (it holds jsdom):  node --test ../meatball4-moment/tests/*.test.mjs   Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { page } from '../../../../tests/harness.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function fakeST(es) {
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: es, saveSettingsDebounced() {}, chat: [], name1: '보라', characters: [], eventSource: { on() {}, removeListener() {} }, event_types: {} }) };
}

test('a manifest of its own; pictures come from 미트볼\'s img/ next door', () => {
    const m = JSON.parse(read('../manifest.json'));
    assert.equal(m.js, 'index.js'); assert.match(m.display_name, /미트볼/);
    assert.match(read('src/sheet.js'), /new URL\('\.\.\/\.\.\/\.\.\/\.\.\/img\/', import\.meta\.url\)/);
    for (const f of ['img/icons/icon_talk.png', 'img/mascot_idle.webp', 'img/meatcon/heart.webp']) assert.ok(existsSync(new URL(`../../../../${f}`, import.meta.url)), f);
});

test('it joins 미트볼 as an app that passes the check: on starts it, off stops it, the screen is its settings', async () => {
    page();
    const es = { meatball5: { on: true }, meatball_moment: {}, connectionManager: { profiles: [{ id: 'p1', name: '빠른 모델' }] } };
    fakeST(es);
    globalThis.MeatballApps = [];
    await import('../../index.js');
    const def = globalThis.MeatballApps.find((d) => d.id === 'moment');
    const { checkDef } = await import('../../../../src/core/registry.js');
    assert.equal(checkDef(def), '');
    const kit = await import('../../../../src/ui/kit.js');
    const el = document.createElement('div');
    def.render(el, { kit });
    assert.equal(el.querySelectorAll('.mb4-sw input[data-mbm]').length, 14);
    assert.equal(el.querySelector('select[data-mbm="profile"]').options.length, 2);
    const talk = el.querySelector('[data-mbm="talk"]');
    talk.checked = false; talk.dispatchEvent(new Event('change'));
    assert.equal(es.meatball_moment.talk, false);
    const M = await import('../moment.js');
    assert.equal(M.isRunning(), false);
    document.body.insertAdjacentHTML('beforeend', '<div id="mbm-settings"></div>');
    assert.equal(await M.start(), 'separate', 'the old separate extension is left to run on its own');
    const el2 = document.createElement('div'); def.render(el2, { kit });
    assert.match(el2.textContent, /옛 「미트볼 순간」/);
});

test('💡 내 답 선택지 can be switched off: the turn prompt asks for none (a 갈림길 keeps its choices)', async () => {
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: { meatball_moment: {} } }) };
    const P = await import('../src/parse.js');
    const a = { type: 'talk', who: '보리', cast: ['보리'], log: [{ who: '보리', text: '안녕' }], turn: 1 };
    assert.match(P.buildTurnPrompt(a, {}), /offer three new things/);
    assert.match(P.buildTurnPrompt(a, { opts: false }), /Offer no options/);
    assert.match(read('src/sheet.js'), /v\.type === 'choice' \|\| cfg\(\)\.opts !== false/);
    const b = { type: 'talk', who: '보리', cast: ['보리'], log: [{ who: '보리', text: '왔어?' }, { me: true, text: '응, 방금.' }] };
    assert.match(P.CONT.said(b, '하나'), /new paragraph \(a blank line\) every time the speaker changes/);
});

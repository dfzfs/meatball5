// 5.2.4 the phone's handle: its height is the person's, and it never sits under the top bar. Every name here is made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setup, chatOf, page, src } from './harness.mjs';

const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const click = (el) => el.dispatchEvent(new window.Event('click', { bubbles: true }));
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function phone({ W = 400, H = 800, bar = 50, form = 720 } = {}) {
    const dom = page(), d = dom.window.document;
    d.body.insertAdjacentHTML('beforeend', '<div id="top-bar"></div><div id="sheld"><div id="form_sheld"></div></div><div id="extensionsMenu"></div>');
    Object.defineProperty(dom.window, 'innerWidth', { get: () => W, configurable: true });
    Object.defineProperty(dom.window, 'innerHeight', { get: () => H, configurable: true });
    const rect = (top, bottom) => () => ({ top, bottom, left: 0, right: W, width: W, height: bottom - top, x: 0, y: top });
    d.getElementById('top-bar').getBoundingClientRect = rect(0, bar);
    d.getElementById('form_sheld').getBoundingClientRect = rect(form, H);
    return { dom, d };
}
function host(settings = {}) {
    const s = { meatball5: { v: 1, on: true, asked: true, apps: { scene: { on: true } }, ...settings } };
    let saved = 0;
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: s, saveSettingsDebounced() { saved++; }, name1: '하나', getCurrentChatId: () => 'c1', characters: [], getRequestHeaders: () => ({}) }) };
    return { c: s.meatball5, saved: () => saved };
}
const CHAT = () => chatOf([{ user: '안녕' }, { reply: '골목 빵집 문이 열렸다.' }], '도윤');

test('handle height: the usual 34%, the person\'s own share, and never above the top bar or under the input row', async () => {
    const { d } = phone(); const { c } = host();
    const t = await setup({ apps: ['scene'], chat: CHAT(), user: '하나', char: '도윤' });
    const panel = await import(src('ui/panel.js'));
    panel.draw(t.E); await wait();
    const h = d.getElementById('mb4-handle');
    assert.equal(h.style.top, `${Math.round(800 * 0.34)}px`, 'the usual height');
    assert.equal(panel.handleTop(60), 480);
    assert.equal(panel.handleTop(0), 58, 'under the top bar (50px) with a little room');
    assert.equal(panel.handleTop(100), 720 - 46 - 8, 'above the input row');
    assert.equal(panel.handleTop(null), 272, 'nothing saved: the usual');
    c.panel.handleY = 10; panel.draw(t.E); await wait();
    assert.equal(d.getElementById('mb4-handle').style.top, '80px');
    panel.unmount();
});

test('handle: a drag up or down moves it and is kept; the tap that ends a drag does not open the drawer', async () => {
    const { d } = phone(); const { c, saved } = host();
    const t = await setup({ apps: ['scene'], chat: CHAT(), user: '하나', char: '도윤' });
    const panel = await import(src('ui/panel.js'));
    panel.draw(t.E); await wait();
    const h = d.getElementById('mb4-handle');
    h.getBoundingClientRect = () => { const top = parseFloat(h.style.top) || 0; return { top, bottom: top + 46, left: 376, right: 400, width: 24, height: 46 }; };
    const ptr = (type, y) => { const e = new window.Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clientY', { value: y }); Object.defineProperty(e, 'pointerId', { value: 1 }); h.dispatchEvent(e); };
    const before = saved();
    ptr('pointerdown', 300); ptr('pointermove', 340); ptr('pointermove', 400); ptr('pointerup', 400); click(h);
    assert.equal(h.style.top, `${272 + 100}px`);
    assert.equal(c.panel.handleY, 46.5, 'kept as a share of the screen');
    assert.ok(saved() > before);
    assert.equal(d.getElementById('mb4-panel').classList.contains('is-open'), false, 'a drag is not a tap');
    // a small wobble is still a tap
    ptr('pointerdown', 400); ptr('pointermove', 403); ptr('pointerup', 403); click(h);
    assert.ok(d.getElementById('mb4-panel').classList.contains('is-open'));
    panel.unmount();
});

test('the drawer, its handle and its ⋯ menu lie over the application\'s top bar (z 3005), under its opened menus (4005)', () => {
    const css = read('style.css');
    const z = (sel) => +new RegExp(`${sel.replace(/[.#()]/g, '\\$&')} \\{[^}]*z-index: (\\d+)`).exec(css)?.[1];
    for (const sel of ['#mb4-panel.mb4-drawer', '#mb4-handle', '#mb4-handle.is-open', '.mb4-pmenu']) assert.ok(z(sel) > 3005 && z(sel) < 4005, `${sel}: ${z(sel)}`);
    assert.ok(z('.mb4-pmenu') > z('#mb4-panel.mb4-drawer'), 'the menu opens over the drawer');
    const w = read('win.css');
    assert.match(w, /\.mb4-ico\[hidden\] \{ display: none !important; \}/);
    assert.match(w, /\.mb4-sharekey \.mb4-link \{ flex: none; margin-left: auto; white-space: nowrap; \}/);
});

test('설정 › 화면: the handle height is a slider on a phone (and 처음대로), not shown on a wide screen', async () => {
    const { d } = phone(); const { c } = host();
    const t = await setup({ apps: ['scene'], chat: CHAT(), user: '하나', char: '도윤' });
    const md = { meatball5: t.md };
    const ctx0 = globalThis.SillyTavern.getContext();
    globalThis.SillyTavern = { getContext: () => ({ ...ctx0, chatMetadata: md, chat: t.chat, saveMetadataDebounced() {} }) };
    const panel = await import(src('ui/panel.js'));
    panel.draw(t.E); await wait();
    const R = { engine: t.E, isOn: (id) => t.E.reg.has(id), setApp: async () => '', externals: () => [], active: () => t.E.reg.list(), redrawFrame() {}, tailTodo: () => 0, tailCount: () => 0, kick() {} };
    const win = await import(src('ui/win.js'));
    await win.open(R, 'set:look'); await wait();
    const range = d.querySelector('#mb4-win [data-phandle]');
    assert.ok(range, 'a slider');
    range.value = '20'; range.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.equal(c.panel.handleY, 20);
    assert.equal(d.getElementById('mb4-handle').style.top, '160px', 'moved at once');
    click(d.querySelector('#mb4-win [data-phandle-reset]')); await wait();
    assert.equal(c.panel.handleY, undefined);
    win.close(); panel.unmount();
});

test('5.2.5 asked from inside SillyTavern\'s 확장 drawer, the drawer is put away first (it lies over us and took the window with it)', async () => {
    const dom = page(), d = dom.window.document;
    d.body.insertAdjacentHTML('beforeend', `<div id="top-settings-holder"><div id="extensions-settings-button" class="drawer"><div class="drawer-toggle"></div><div id="rm_extensions_block" class="drawer-content openDrawer"><div id="mb4-open-set"></div></div></div>
        <div id="other" class="drawer"><div class="drawer-toggle"></div><div class="drawer-content openDrawer pinnedOpen"><i id="pinned"></i></div></div></div>`);
    let closed = 0;
    d.querySelector('#extensions-settings-button > .drawer-toggle').addEventListener('click', () => { closed++; d.getElementById('rm_extensions_block').classList.replace('openDrawer', 'closedDrawer'); });
    d.querySelector('#other > .drawer-toggle').addEventListener('click', () => { closed += 10; });
    const { leaveStDrawer } = await import(src('st/host.js'));
    assert.equal(await leaveStDrawer(d.getElementById('mb4-open-set')), true);
    assert.equal(closed, 1);
    assert.equal(await leaveStDrawer(d.getElementById('mb4-open-set')), false, 'already away: nothing pressed again');
    assert.equal(await leaveStDrawer(d.getElementById('pinned')), false, 'a pinned drawer stays');
    assert.equal(closed, 1);
    assert.match(read('index.js'), /addEventListener\('click', async \(e\) => \{ await leaveStDrawer\(e\.currentTarget\); openWin\(/);
});

test('5.2.6 사탕 theme with SillyTavern\'s blur switched off: the glass is all but solid (no chat words showing through)', () => {
    const t = read('theme.css');
    assert.match(t, /:root\.mb4-th-candy body\.no-blur :is\(\.mb4-ui, \.mb4-pop\) \{ --mb-surface: color-mix\(in srgb, var\(--mb4-surface, #fffdf9\) 94%, transparent\); \}/);
    assert.match(t, /:root\.mb4-th-candy body\.no-blur \.mbm \{ --m-surface: color-mix\(in srgb, var\(--mb4-surface, #fffdf9\) 94%, transparent\); \}/);
});

// 5.0 🎮 묶음 · 테마 · 미트볼 4 설정 이어받기. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, page, src } from './harness.mjs';

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
async function world(settings = {}) {
    const dom = page(), d = dom.window.document;
    d.head.insertAdjacentHTML('beforeend', '<link id="mb4-win-css">');
    d.body.insertAdjacentHTML('beforeend', '<div id="sheld"><div id="form_sheld"><textarea id="send_box"></textarea></div></div><div id="extensionsMenu"></div>');
    const t = await setup({ apps: ['scene', 'bag'], chat: chatOf([{ user: '가자.' }, { reply: '숲길.' }], '달래'), user: '하루', char: '달래' });
    const s = { meatball5: { v: 1, on: true, asked: true, apps: { scene: { on: true }, bag: { on: true } }, ...settings } };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: s, saveSettingsDebounced() {}, saveMetadataDebounced() {}, chatMetadata: { meatball5: t.md }, chat: t.chat, name1: '하루', name2: '달래', getCurrentChatId: () => 'c1', characters: [], eventSource: { on() {}, removeListener() {} }, event_types: {} }) };
    const seen = [];
    const on = new Set(['scene', 'bag']);
    const R = { engine: t.E, isOn: (id) => on.has(id), setApp: async (id, v) => { if (!v) { on.delete(id); return ''; } seen.push(id); const ext = (await import(src('apps/catalog.js'))).BUILTIN.find((a) => a.id === id)?.ext; if (ext === 'meatball5-game') return 'not-installed'; if (v) on.add(id); return ''; }, externals: () => [], active: () => t.E.reg.list(), redrawFrame() {}, tailTodo: () => 0, tailCount: () => 0, kick() {}, missing: () => [], installed: () => false, fetched: () => false };
    return { d, t, R, s: s.meatball5, seen, on };
}

test('catalog: five bundles, every app they name is in the catalog; game apps live in meatball5-game', async () => {
    const C = await import(src('apps/catalog.js'));
    assert.deepEqual(C.BUNDLES.map((b) => b.id), ['rp', 'life', 'self', 'apoc', 'rpg']);
    for (const b of C.BUNDLES) for (const id of b.apps) assert.ok(C.BUILTIN.some((a) => a.id === id), `${b.id}: ${id}`);
    for (const id of C.GAME_APPS) assert.match(C.BUILTIN.find((a) => a.id === id).ext, /^meatball5-(game|world)$/);
    assert.ok(C.BUNDLES.find((b) => b.id === 'self').apps.includes('craft'));
    assert.equal(C.BUNDLES.some((b) => b.id !== 'self' && b.apps.includes('craft')), false, '🔨 제작 is for 자급자족 only');
});

test('앱스토어 › 🎮 게임처럼 켜기: a bundle switches its apps on and remembers its theme; apps not downloaded are named', async () => {
    const { d, R, s, seen, on } = await world();
    const W = await import(src('ui/win.js'));
    await W.open(R, 'market'); await wait();
    const root = d.getElementById('mb4-win');
    assert.match(root.textContent, /묶음으로 켜기/);
    on.add('market');   // a game app of another bundle, on from before
    root.querySelector('[data-bundle="self"]').click(); await wait(60);
    assert.ok(seen.includes('life') && seen.includes('craft'));
    assert.equal(on.has('market'), false, 'another game\'s app goes off');
    assert.ok(!seen.includes('scene'), 'what is on stays as it is');
    assert.equal(s.bundle, 'self'); assert.equal(s.bundleTheme, 'self');
    W.close();
});

test('💕 기본 롤플: no game app, no theme; choosing it turns the game apps of another bundle off', async () => {
    const C = await import(src('apps/catalog.js'));
    const B = C.BUNDLES.find((b) => b.id === 'rp');
    assert.equal(B.apps.some((id) => C.GAME_APPS.includes(id)), false);
    assert.equal(B.theme, undefined);
    const { d, R, s, seen, on } = await world({ bundle: 'rpg', bundleTheme: 'rpg' });
    const W = await import(src('ui/win.js'));
    await W.open(R, 'market'); await wait();
    on.add('skills'); on.add('job');
    d.getElementById('mb4-win').querySelector('[data-bundle="rp"]').click(); await wait(60);
    assert.ok(seen.includes('bonds') && seen.includes('life') && seen.includes('heart'));
    assert.equal(on.has('skills') || on.has('job'), false, 'game apps go off');
    assert.equal(s.bundle, 'rp'); assert.equal(s.bundleTheme, undefined);
    const L = await import(src('st/look.js'));
    assert.equal(L.themeNow({ panel: {}, bundleTheme: s.bundleTheme }), 'clean');
    W.close();
});

test('theme: the person\'s own pick first (even 깔끔), else the bundle\'s while a game app brings it, else 깔끔', async () => {
    await world();
    const L = await import(src('st/look.js'));
    assert.equal(L.themeNow({ panel: {}, bundleTheme: 'self' }), 'clean', 'no game app brings it yet');
    L.addThemes('craft', [{ id: 'self', name: '자급자족', css: '' }]); L.addThemes('home', [{ id: 'self', name: '자급자족', css: '' }]);
    assert.equal(L.themeNow({ panel: {}, bundleTheme: 'self' }), 'self');
    assert.equal(L.themeNow({ panel: { themeSet: true }, bundleTheme: 'self' }), 'clean', 'picked 깔끔 by hand');
    assert.equal(L.themeNow({ panel: { theme: 'candy' }, bundleTheme: 'self' }), 'candy');
    L.dropThemes('craft');
    assert.equal(L.themeNow({ panel: {}, bundleTheme: 'self' }), 'self', 'another game app still brings it');
    L.dropThemes('home');
    assert.equal(L.themeNow({ panel: {}, bundleTheme: 'self' }), 'clean', 'all off: back as it was');
});

test('미트볼 4 settings are copied once (theirs stay); 앨범 · 게임 모드 switches go where those parts went', async () => {
    const old = { on: true, asked: true, apps: { scene: { on: true }, album: { on: true }, gamemode: { on: true } }, panel: { theme: 'sim-life', side: 'left' } };
    const es = { meatball4: old };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: es, saveSettingsDebounced() {} }) };
    const H = await import(src('st/host.js'));
    const c = H.cfg();
    assert.equal(c.from4, true);
    assert.equal(c.apps.scene.on, true); assert.equal(c.apps.record.on, true); assert.equal(c.apps.mood.on, true);
    assert.equal(c.apps.album, undefined); assert.equal(c.apps.gamemode, undefined);
    assert.equal(c.panel.theme, undefined); assert.equal(c.bundleTheme, 'life'); assert.equal(c.panel.side, 'left');
    assert.equal(es.meatball4.apps.album.on, true, 'the old settings untouched');
});

test('미트볼 4 chat records are copied into the chat once (theirs stay)', async () => {
    const md = { meatball4: { v: 1, ev: { a: { L: [['loc', '숲']] } }, apps: {} } };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: {}, saveSettingsDebounced() {}, chatMetadata: md, getCurrentChatId: () => 'c1' }) };
    const H = await import(src('st/host.js'));
    const st = H.store(false);
    assert.deepEqual(st.ev, md.meatball4.ev);
    assert.equal(st.from4, true);
    st.ev.b = { L: [] };
    assert.equal(md.meatball4.ev.b, undefined, 'a copy');
});

test('📸 앨범\'s kept scenes come over into 📒 기록 with the chat', async () => {
    const md = { meatball4: { v: 1, ev: {}, apps: { album: { shots: [{ text: '노을 진 부두.', cap: '첫 항해' }] } } } };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: {}, saveSettingsDebounced() {}, chatMetadata: md, getCurrentChatId: () => 'c2' }) };
    const H = await import(src('st/host.js'));
    assert.equal(H.store(false).apps.record.shots[0].cap, '첫 항해');
});

test('5.0.1 only the bundle picked last reads 켜짐, even when another one\'s apps are all on too', async () => {
    const { d, R } = await world({ bundle: 'rpg' });
    for (const id of ['people', 'life', 'mood', 'bonds', 'heart', 'mind', 'calendar', 'record']) R.isOn = ((f) => (x) => x === id || f(x))(R.isOn);
    const W = await import(src('ui/win.js'));
    await W.open(R, 'market'); await wait();
    const root = d.getElementById('mb4-win');
    assert.equal(root.querySelector('[data-bundle="rp"]').textContent, '켜기');
    W.close();
});

// 5.0 👥 누구 상태: personal apps keep a state per followed person. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

const CHAT = () => chatOf([{ user: '가자.' }, { reply: '숲길.' }, { user: '응.' }, { reply: '오두막.' }], '달래');

test('who.js: modes are kept well formed (one needs a name, many holds three at most)', async () => {
    const W = await import(src('core/who.js'));
    assert.deepEqual(W.whoOf(null), { mode: 'me', people: [], noMe: false });
    assert.deepEqual(W.whoOf({ who: { mode: 'one', people: [] } }).mode, 'me');
    assert.deepEqual(W.whoOf({ who: { mode: 'many', people: ['가', '나', '다', '라', '마'] } }).people, ['가', '나', '다']);
    const c = W.cast(W.whoOf({ who: { mode: 'many', people: ['달래', '솔'] } }), '하루');
    assert.equal(c.main, '하루'); assert.deepEqual(c.others, ['달래', '솔']);
    const d = W.cast(W.whoOf({ who: { mode: 'many', people: ['달래', '솔'], noMe: true } }), '하루');
    assert.equal(d.main, '달래'); assert.deepEqual(d.others, ['솔']);
    assert.equal(W.cast(W.whoOf({ who: { mode: 'one', people: ['달래'] } }), '하루').main, '달래');
});

test('who.js split: «Name>» goes to that person, no name to the main one, anyone else is dropped, a counted head stays', async () => {
    const W = await import(src('core/who.js'));
    const c = W.cast(W.whoOf({ who: { mode: 'many', people: ['달래'] } }), '하루');
    assert.deepEqual(W.split('달래> 솔방울 ×2', c), { to: '달래', v: '솔방울 ×2' });
    assert.deepEqual(W.split('솔방울', c), { to: '', v: '솔방울' });
    assert.deepEqual(W.split('하루> 밧줄', c), { to: '', v: '밧줄' });
    assert.equal(W.split('보리> 밧줄', c), null, 'not followed');
    assert.deepEqual(W.split('상자 2 > 1', c), { to: '', v: '상자 2 > 1' }, 'a head with a count is a thing');
});

test('many: the bag and the wallet are counted per person; the place line is never split', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'wallet'], chat: CHAT(), user: '하루', char: '달래' });
    t.md.who = { mode: 'many', people: ['달래'] };
    t.record(1, [['loc', '숲 > 오솔길'], ['got', '솔방울 ×2'], ['got', '달래> 산딸기'], ['cash', '달래> +30 | 주움'], ['cash', '+5 | 거스름']]);
    t.record(3, [['lost', '달래> 산딸기'], ['got', '보리> 지팡이']]);
    t.E.touch();
    assert.deepEqual(t.state('bag').items, ['솔방울']);
    assert.deepEqual(t.E.state('bag', '달래').items, []);
    assert.equal(t.state('wallet').cash, 5);
    assert.equal(t.E.state('wallet', '달래').cash, 30);
    assert.match(JSON.stringify(t.state('scene')), /오솔길/);
});

test('one: the personal apps are about the directed character; env.user says so, unnamed lines are theirs', async () => {
    const t = await setup({ apps: ['bag'], chat: CHAT(), user: '하루', char: '달래' });
    t.E.setWho({ mode: 'one', people: ['달래'] });
    t.record(1, [['got', '바구니'], ['got', '하루> 우산']]);
    assert.deepEqual(t.state('bag').items, ['바구니'], 'the person\'s own character is not followed now');
    assert.equal(t.E.envOf('bag').user, '달래');
    assert.equal(t.E.envOf('bag').realUser, '하루');
});

test('the reader is told whose lines to name, only while someone else is followed, and sees their state', async () => {
    const { buildClassifierPrompt } = await import(src('core/prompt.js'));
    const t = await setup({ apps: ['scene', 'bag'], chat: CHAT(), user: '하루', char: '달래' });
    const p0 = buildClassifierPrompt({ reg: t.E.reg, states: t.E.states(), envOf: t.E.envOf, reply: '숲길.', who: t.E.who().c });
    assert.doesNotMatch(p0, /kept per person/);
    t.E.setWho({ mode: 'many', people: ['달래'] });
    t.record(1, [['got', '달래> 산딸기']]);
    const p = buildClassifierPrompt({ reg: t.E.reg, states: t.E.states(), envOf: t.E.envOf, reply: '숲길.', who: t.E.who().c });
    assert.match(p, /Lines of got, lost are kept per person\. A line about 달래 starts with that name/);
    assert.match(p, /\ngot: .*\(also «달래> …» for them\)/, 'the key line itself says so');
    assert.match(p, /달래> .*산딸기/);
});

test('the note tells the main model each followed person\'s things under their name', async () => {
    const t = await setup({ apps: ['bag'], chat: CHAT(), user: '하루', char: '달래' });
    t.E.setWho({ mode: 'many', people: ['달래'] });
    t.record(1, [['got', '밧줄'], ['got', '달래> 산딸기']]);
    const n = JSON.stringify(t.E.note());
    assert.match(n, /carries: 밧줄/);
    assert.match(n, /달래: .*산딸기/);
});

test('setting who puts the followed people on the roster (else the reader never names them)', async () => {
    const t = await setup({ apps: ['scene', 'people', 'bag'], chat: CHAT(), user: '하루', char: '달래' });
    t.md.roster = { v: 1, names: ['달래'], seed: 'card' };
    t.E.setWho({ mode: 'many', people: ['솔'] });
    assert.ok(t.md.roster.names.includes('솔'));
});

// ── on screen ──
import { page } from './harness.mjs';
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
function stage() {
    const dom = page(), d = dom.window.document;
    d.head.insertAdjacentHTML('beforeend', '<link id="mb4-win-css">');
    d.body.insertAdjacentHTML('beforeend', '<div id="sheld"><div id="form_sheld"><textarea id="send_box"></textarea></div></div><div id="extensionsMenu"></div>');
    Object.defineProperty(dom.window, 'innerWidth', { get: () => 1600, configurable: true });
    return d;
}
async function world(apps = ['scene', 'people', 'wallet', 'bag']) {
    const t = await setup({ apps, chat: chatOf([{ user: '가자.' }, { reply: '숲길.' }], '달래'), user: '하루', char: '달래' });
    t.md.roster = { v: 1, names: ['달래', '솔'], seed: 'card' };
    const s = { meatball5: { v: 1, on: true, asked: true, apps: Object.fromEntries(apps.map((id) => [id, { on: true }])) } };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: s, saveSettingsDebounced() {}, saveMetadataDebounced() {}, chatMetadata: { meatball5: t.md }, chat: t.chat, name1: '하루', name2: '달래', getCurrentChatId: () => 'c1', characters: [], eventSource: { on() {}, removeListener() {} }, event_types: {} }) };
    const R = { engine: t.E, isOn: (id) => t.E.reg.has(id), setApp: async () => '', externals: () => [], active: () => t.E.reg.list(), redrawFrame() {}, tailTodo: () => 0, tailCount: () => 0, kick() {} };
    t.record(1, [['got', '밧줄'], ['got', '달래> 산딸기']]);
    return { t, R };
}

test('설정 › 인물: pick 여럿, then a name — it is saved with the chat and put on the roster', async () => {
    const d = stage(); const { t, R } = await world();
    const W = await import(src('ui/win.js'));
    await W.open(R, 'set:people'); await wait();
    const root = d.getElementById('mb4-win');
    assert.match(root.textContent, /누구 상태/);
    root.querySelector('[data-whomode="many"]').click(); await wait();
    assert.equal(t.md.who.mode, 'many');
    root.querySelector('[data-whoname="달래"]').click(); await wait();
    assert.deepEqual(t.md.who.people, ['달래']);
    assert.ok(root.querySelector('[data-whonome]'), '나는 빼기');
    W.close();
});

test('설정 › 인물: a name not offered yet can be typed in (여럿 adds, 한 사람 replaces)', async () => {
    const d = stage(); const { t, R } = await world();
    const W = await import(src('ui/win.js'));
    await W.open(R, 'set:people'); await wait();
    let root = d.getElementById('mb4-win');
    root.querySelector('[data-whomode="many"]').click(); await wait();
    root = d.getElementById('mb4-win');
    root.querySelector('[data-whoadd]').value = '  보리 ';
    root.querySelector('[data-whoaddgo]').click(); await wait();
    assert.deepEqual(t.md.who.people, ['보리']);
    root = d.getElementById('mb4-win');
    root.querySelector('[data-whomode="one"]').click(); await wait();
    root = d.getElementById('mb4-win');
    root.querySelector('[data-whoadd]').value = '하루';
    root.querySelector('[data-whoaddgo]').click(); await wait();
    assert.deepEqual(t.md.who.people, ['보리'], 'my own name is not taken');
    root.querySelector('[data-whoadd]').value = '솔';
    root.querySelector('[data-whoadd]').dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'Enter' })); await wait();
    assert.equal(t.md.who.mode, 'one'); assert.deepEqual(t.md.who.people, ['솔']);
    W.close();
});

test('a personal app\'s window: a name row on top; tapping a name shows that person\'s things', async () => {
    const d = stage(); const { t, R } = await world();
    t.E.setWho({ mode: 'many', people: ['달래'] });
    const W = await import(src('ui/win.js'));
    await W.open(R, 'app:bag'); await wait();
    const root = d.getElementById('mb4-win');
    const bar = root.querySelector('.mb4-whobar');
    assert.ok(bar, 'name row');
    assert.deepEqual([...bar.querySelectorAll('[data-whopick]')].map((b) => b.textContent), ['하루', '달래']);
    assert.match(root.querySelector('.mb4-app').innerHTML, /밧줄/);
    bar.querySelector('[data-whopick="달래"]').click(); await wait();
    assert.match(root.querySelector('.mb4-app').innerHTML, /산딸기/);
    assert.doesNotMatch(root.querySelector('.mb4-app').innerHTML, /밧줄/);
    assert.equal(root.querySelector('[data-whopick="달래"]').getAttribute('aria-selected'), 'true');
    W.close();
});

test('panel 「나」: a name row while others are followed; a tap shows that person\'s bars and name', async () => {
    const d = stage(); const { t } = await world(['scene', 'wallet', 'bag', 'stats']);
    t.E.setWho({ mode: 'many', people: ['달래'] });
    t.record(1, [['stat', '달래> hp=-40']]);
    const P = await import(src('ui/panel.js'));
    P.draw(t.E); await wait();
    const me = () => d.querySelector('#mb4-panel [data-sec="me"]');
    if (!me()) { P.setOpen(true); await wait(); }
    assert.ok(me().querySelector('.mb4-whobar'), 'name row');
    me().querySelector('[data-whopick="달래"]').click(); await wait();
    assert.match(me().textContent, /달래/);
    assert.match(me().innerHTML, /체력 60/);
    P.unmount?.();
});

test('style.css stays under 32,000 letters (new parts go to their own files)', async () => {
    const { readFileSync } = await import('node:fs');
    assert.ok(readFileSync(new URL('../style.css', import.meta.url), 'utf8').length < 32000);
});

test('a personal line «Name> …» passes the app\'s own check (a gauge line for a followed person is kept)', async () => {
    const t = await setup({ apps: ['stats'], chat: chatOf([{ user: '가자.' }, { reply: '숲길.' }], '달래'), user: '하루', char: '달래', answers: ['<mb>\nstat: 달래> hp=-20\nfight: defeated 2 들쥐\n</mb>'] });
    t.E.setWho({ mode: 'many', people: ['달래'] });
    await t.arrive('달래가 다쳤다. 들쥐 둘을 쓰러뜨렸다.');
    assert.equal(t.E.state('stats', '달래').v.hp, 80);
    assert.equal(t.E.stats.dropped, 0);
});

test('5.0.1 while someone else is followed, 🫧 felt and 🎒 got/lost rules name them instead of forbidding them', async () => {
    const { buildClassifierPrompt } = await import(src('core/prompt.js'));
    const t = await setup({ apps: ['scene', 'bag', 'mood'], chat: CHAT(), user: '하루', char: '달래' });
    t.E.setWho({ mode: 'many', people: ['달래'] });
    const p = buildClassifierPrompt({ reg: t.E.reg, states: t.E.states(), envOf: t.E.envOf, reply: '달래 blushed and cried out; 하루 sighed in relief.', who: t.E.who().c });
    assert.match(p, /felt is about .* of 하루 and, starting with the name and >, of 달래/);
    assert.doesNotMatch(p, /Not other people's feelings/);
    assert.match(p, /own belongings \(or, starting with the name and >, 달래's\)/);
});

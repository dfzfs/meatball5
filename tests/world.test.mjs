// 5.0 🌍 세계 읽기: lists read once per chat, the plain ones until then. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

test('the prompt asks only for the parts the switched-on apps use; nothing asked -> no prompt', async () => {
    const W = await import(src('core/world.js'));
    assert.deepEqual(W.wanted([{ world: ['foes', 'money'] }, { world: ['money', 'jobs'] }, {}]), ['money', 'jobs', 'foes']);
    const p = W.worldPrompt(['money', 'foes'], '안개 낀 숲의 작은 마을.', '달래가 숲길을 걸었다.');
    assert.match(p, /"money":/); assert.match(p, /"foes":/); assert.doesNotMatch(p, /"jobs":/);
    assert.equal(W.worldPrompt([], 'x', 'y'), '');
});

test('an answer is cleaned part by part; a thin part is left out (the plain list stays)', async () => {
    const W = await import(src('core/world.js'));
    const got = W.parseWorld(['money', 'foes', 'materials', 'threat', 'utilities'], `여기요:\n{"money":{"unit":"조개","pay":"12"},"foes":[{"name":"안개여우","lv":2},{"name":"늪두꺼비","lv":1},{"name":"돌박쥐","lv":4},{"name":"잿빛곰","lv":9}],"materials":[{"name":"솔방울"}],"threat":{"name":"안개","words":["안개","물리면 아픈 것","mist"],"infects":false},"utilities":{"modern":false}}`);
    assert.deepEqual(got.money, { unit: '조개', pay: 12 });
    assert.deepEqual(got.foes.map((f) => f.name), ['늪두꺼비', '안개여우', '돌박쥐', '잿빛곰'], 'weak to strong');
    assert.equal(got.materials, undefined, 'too few: not taken');
    assert.deepEqual(got.threat.words, ['안개', 'mist'], 'a phrase is not a name');
    assert.deepEqual(got.utilities, { modern: false, water: false, power: false });
    assert.equal(W.parseWorld(['money'], 'no json here'), null);
});

test('names compare without spaces, case or an English plural', async () => {
    const W = await import(src('core/world.js'));
    assert.ok(W.sameName('Fog Foxes', 'fog fox'));
    assert.ok(W.sameName('안개 여우', '안개여우'));
    assert.equal(W.findNamed([{ name: '안개여우' }, { name: '돌박쥐' }], '안개 여우들')?.name, '안개여우');
});

test('apps read the chat\'s lists through env.world; the reader is told the names once something was read', async () => {
    const t = await setup({ apps: ['scene', 'bag'], chat: chatOf([{ user: '가자.' }, { reply: '숲길.' }], '달래'), user: '하루', char: '달래' });
    const W = await import(src('core/world.js'));
    t.E.reg.get('bag').world = ['materials'];   // (as a game app would say)
    assert.equal(t.E.envOf('bag').world('materials')[0].name, '나뭇가지', 'plain list');
    assert.equal(t.E.envOf('bag').worldRead('materials'), false);
    assert.equal(t.E.worldRule(), '');
    W.keep(t.md, { materials: [{ name: '솔방울' }, { name: '이끼돌' }] });
    assert.equal(t.E.envOf('bag').world('materials')[0].name, '솔방울');
    const { buildClassifierPrompt } = await import(src('core/prompt.js'));
    const p = buildClassifierPrompt({ reg: t.E.reg, states: t.E.states(), envOf: t.E.envOf, reply: '숲길.', worldRule: t.E.worldRule() });
    assert.match(p, /This world's own names .*materials: 솔방울, 이끼돌/);
    // a second reading for another part keeps the first
    W.keep(t.md, { money: { unit: '조개', pay: 3 } });
    assert.equal(t.E.envOf('bag').world('materials')[0].name, '솔방울');
});

// ── on screen ──
import { page } from './harness.mjs';
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
async function world(answers = []) {
    const dom = page(), d = dom.window.document;
    d.head.insertAdjacentHTML('beforeend', '<link id="mb4-win-css">');
    d.body.insertAdjacentHTML('beforeend', '<div id="sheld"><div id="form_sheld"><textarea id="send_box"></textarea></div></div><div id="extensionsMenu"></div>');
    const t = await setup({ apps: ['scene', 'bag'], chat: chatOf([{ user: '가자.' }, { reply: '숲길.' }], '달래'), user: '하루', char: '달래', answers });
    t.E.reg.get('bag').world = ['money', 'foes'];
    t.E.ask = async () => answers.shift() ?? '';
    const s = { meatball5: { v: 1, on: true, asked: true, apps: { scene: { on: true }, bag: { on: true } } } };
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: s, saveSettingsDebounced() {}, saveMetadataDebounced() {}, chatMetadata: { meatball5: t.md }, chat: t.chat, name1: '하루', name2: '달래', getCurrentChatId: () => 'c1', characterId: 0, characters: [{ description: '안개 낀 숲.' }], eventSource: { on() {}, removeListener() {} }, event_types: {} }) };
    const R = { engine: t.E, isOn: (id) => t.E.reg.has(id), setApp: async () => '', externals: () => [], active: () => t.E.reg.list(), redrawFrame() {}, tailTodo: () => 0, tailCount: () => 0, kick() {} };
    return { d, t, R };
}

test('설정 › 🌍 세계: the parts in use, 읽기 fills them (one call), a failed read gives the button back', async () => {
    const { d, t, R } = await world(['', '{"money":{"unit":"조개","pay":2},"foes":[{"name":"안개여우","lv":1},{"name":"늪두꺼비","lv":2},{"name":"돌박쥐","lv":3},{"name":"잿빛곰","lv":8}]}']);
    const W = await import(src('ui/win.js'));
    await W.open(R, 'set:world'); await wait();
    const root = d.getElementById('mb4-win');
    assert.match(root.textContent, /아직 안 읽었어요/);
    assert.match(root.textContent, /몬스터.*\(기본\)/s);
    root.querySelector('[data-wread]').click(); await wait(40);
    assert.equal(root.querySelector('[data-wread]').disabled, false, 'given back');
    assert.match(root.querySelector('[data-wread]').textContent, /세계 읽기/);
    assert.equal(t.md.world, undefined);
    root.querySelector('[data-wread]').click(); await wait(40);
    assert.equal(t.md.world.read.money.unit, '조개');
    assert.match(root.textContent, /안개여우/);
    // by hand, then back to the plain lists
    root.querySelector('[data-wedit]').click(); await wait();
    const box = root.querySelector('[data-wjson]'); const o = JSON.parse(box.value); o.money.unit = '솔잎'; box.value = JSON.stringify(o);
    root.querySelector('[data-wsave]').click(); await wait();
    assert.equal(t.md.world.read.money.unit, '솔잎');
    root.querySelector('[data-wreset]').click(); await wait();
    assert.equal(t.md.world, undefined);
    W.close();
});

// 5.2.3 「기본은 꺼 두기」: Meatball works only in chats switched on one by one. Every name and line here is made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, page, src } from './harness.mjs';

const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const CHAT = () => chatOf([{ user: '문 열었어요?' }, { reply: '골목 빵집 문이 열렸다.' }], '도윤');

test('engine: with 기본은 꺼 두기 a chat is resting until it is switched on; without it only a chat switched off rests', async () => {
    const t = await setup({ apps: ['scene'], chat: CHAT(), answers: ['<mb>\nloc: 바닷가 마을 > 골목 빵집\n</mb>'] });
    assert.equal(t.E.paused(), false, 'the usual way: on everywhere');
    t.cfg.offNew = true;
    assert.equal(t.E.paused(), true, 'off by default: a chat never switched on rests');
    assert.equal(await t.E.read(), 0, 'nothing is read (no call) while resting');
    t.md.off = true; t.md.chatOn = true;
    assert.equal(t.E.paused(), false, 'switched on here: works, whatever the old 「이 채팅에서만 끄기」 mark says');
    t.cfg.offNew = false; t.md.off = false;
    assert.equal(t.E.paused(), false);
    t.md.off = true;
    assert.equal(t.E.paused(), true, 'the usual way: a chat switched off rests');
    t.cfg.offNew = true; t.md.off = false; t.md.chatOn = true; t.cfg.paused = true;
    assert.equal(t.E.paused(), true, '⏸ 전체 멈춤 still wins');
});

function fakeST({ chatId = 'c1', settings = {} } = {}) {
    const md = {}, es = { meatball5: { v: 1, on: true, asked: true, apps: {}, ...settings } };
    let saved = 0;
    globalThis.SillyTavern = { getContext: () => ({ extensionSettings: es, chatMetadata: md, getCurrentChatId: () => chatId, saveSettingsDebounced() {}, saveMetadataDebounced() { saved++; }, name1: '하루', characters: [], getRequestHeaders: () => ({}) }) };
    return { md, cfg: es.meatball5, saved: () => saved };
}

test('host: setHere writes both marks, so a chat keeps its state when the default is changed later', async () => {
    const H = await import(src('st/host.js'));
    const f = fakeST({ settings: { offNew: true } });
    assert.equal(H.offHere(), true, 'no data yet, off by default: resting');
    assert.equal(f.md.meatball5, undefined, 'asking does not create this chat\'s data');
    assert.equal(H.setHere(true), true);
    assert.equal(H.offHere(), false);
    assert.deepEqual([f.md.meatball5.chatOn, f.md.meatball5.off], [true, false]);
    f.cfg.offNew = false;
    assert.equal(H.offHere(), false, 'switched on in one way stays on in the other');
    H.setHere(false);
    assert.equal(H.offHere(), true);
    f.cfg.offNew = true;
    assert.equal(H.offHere(), true, 'switched off stays off too');
    assert.equal(H.cfg().offNew, true);
    fakeST({ chatId: '' });
    assert.equal(H.setHere(true), false, 'no chat open: nothing to switch');
});

test('the panel ⋯ menu switches this chat on and off', async () => {
    const dom = page(), d = dom.window.document;
    d.body.insertAdjacentHTML('beforeend', '<div id="top-bar"></div><div id="sheld"><div id="form_sheld"></div></div><div id="extensionsMenu"></div>');
    const f = fakeST({ settings: { offNew: true, apps: { scene: { on: true } } } });
    const t = await setup({ apps: ['scene'], chat: CHAT() });
    const panel = await import(src('ui/panel.js'));
    panel.draw(t.E); await wait();
    const click = (el) => el.dispatchEvent(new window.Event('click', { bubbles: true }));
    const items = () => [...d.querySelectorAll('#mb4-pmenu button')].map((b) => b.textContent);
    click(d.querySelector('#mb4-panel [data-act="more"]'));
    assert.ok(items().includes('이 채팅에서 켜기'), items().join(' · '));
    click([...d.querySelectorAll('#mb4-pmenu button')].find((b) => b.textContent === '이 채팅에서 켜기'));
    assert.equal(f.md.meatball5?.chatOn, true);
    click(d.querySelector('#mb4-panel [data-act="more"]'));
    assert.ok(items().includes('이 채팅에서 끄기'));
    f.cfg.paused = true;
    click(d.querySelector('#mb4-panel [data-act="more"]')); click(d.querySelector('#mb4-panel [data-act="more"]'));
    assert.ok(!items().some((x) => x.startsWith('이 채팅에서')), 'while everything is paused, only 멈춤 풀기 is offered');
    panel.draw(null);
});

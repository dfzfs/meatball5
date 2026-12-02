// 4.31.1: the user's own direction gets its own last block in the note; 💰 the wallet tells its money word;
// 💌 the money a lover slips in follows the story's prices. Made-up names only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

test('a «must» line goes last, in its own block, after every other app\'s lines', async () => {
    const { compose, MUST_HEAD, NOW_HEAD } = await import(src('core/note.js'));
    const reg = { list: () => [{ id: 'a', note: () => ({ now: ['a line from an app'], must: ['This must happen in this reply: 비가 온다'] }) }, { id: 'b', note: () => ({ now: ['another app'] }) }] };
    const n = compose({ reg });
    assert.ok(n.now.indexOf(NOW_HEAD) < n.now.indexOf(MUST_HEAD));
    assert.ok(n.now.endsWith('- This must happen in this reply: 비가 온다'));
    assert.match(n.now, /another app[\s\S]*\[The user's own direction/);
    assert.deepEqual(compose({ reg: { list: () => [{ id: 'c', note: () => ({ now: ['only now'] }) }] } }).now, `${NOW_HEAD}\n- only now`);
});

test('🎬 a one-time direction reaches the main model in the last block', async () => {
    const t = await setup({ apps: ['director'], chat: chatOf([{ reply: '아침.' }]) });
    t.E.envOf('director').store.once = '창밖에 첫눈이 내린다'; t.E.touch(); t.E.refresh();
    const now = t.note().now;
    assert.match(now, /\[The user's own direction[^\n]*\n- This must happen in this reply: 창밖에 첫눈이 내린다$/);
});

test('💰 the wallet tells its money word; 💌 slips in a few usual spends\' worth', async () => {
    const t = await setup({ apps: ['wallet'], chat: chatOf([{ reply: '시장.' }]) });
    t.E.envOf('wallet').store.unit = '조개'; t.E.touch();
    t.record(0, [['cash', '-800 | 빵'], ['cash', '-1200 | 국밥'], ['cash', '+20000 | 품삯']]);
    assert.equal(t.state('wallet').unit, '조개');
    const T = await import('../../meatball5-talk/touch.js');
    const env = { cfg: {}, peek: (k) => (k === 'wallet' ? t.state('wallet') : null) };
    const lo = T.giftOf(env, () => 0), hi = T.giftOf(env, () => 0.999);
    assert.ok(lo >= 1200 * 2 * 0.95 && hi <= 1200 * 6 * 1.05, `${lo}..${hi}`);
    assert.equal(T.giftOf({ cfg: { gift: 30000 }, peek: () => null }, () => 0.5), 30000);
    assert.equal(T.giftOf({ cfg: {}, peek: () => ({ unit: '엔', log: [], cash: 0 }) }, () => 0.5), 4000);
});

test('4.31.3 💌 no money is slipped into a wallet that has never seen money in this story', async () => {
    const T = await import('../../meatball5-talk/touch.js');
    const env = (W, cfg = {}) => ({ cfg, peek: (k) => (k === 'wallet' ? W : null) });
    assert.equal(T.moneyKnown(env({ unit: '', cash: 0, log: [] })), false, 'an unused wallet on a desert island');
    assert.equal(T.moneyKnown(env({ unit: '', cash: 0, log: [] }, { gift: 500 })), true, 'the person set an amount');
    assert.equal(T.moneyKnown(env({ unit: '조개', cash: 0, log: [] })), true);
    assert.equal(T.moneyKnown(env({ unit: '', cash: 0, log: [{ d: -3 }] })), true);
});

// 5.0 🎒 인벤토리: counts in any spelling, weight and carrying, food going bad, and 「이미 셈함」. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

const CHAT = (n = 3) => chatOf(Array.from({ length: n }, (_, i) => [{ user: '응.' }, { reply: `장면 ${i}.` }]).flat(), '달래');

test('the same thing in another spelling is one thing; a Korean counter counts', async () => {
    const t = await setup({ apps: ['bag'], chat: CHAT(), user: '하루' });
    t.record(1, [['got', '솔방울 2개'], ['got', '솔 방울'], ['got', 'pine cones'], ['got', 'pine cone x2']]);
    const S = t.state('bag');
    assert.deepEqual(S.items, ['솔방울', 'pine cones']);
    assert.equal(S.qty['솔방울'], 2, 'named again without a count: still two');
    assert.equal(S.qty['pine cones'], 3);
    t.record(3, [['lost', '솔방울 2개']]);
    assert.deepEqual(t.state('bag').items, ['pine cones']);
});

test('weight: the story\'s weight per piece, a guess otherwise; too much -> the main model hears it', async () => {
    const t = await setup({ apps: ['bag'], chat: CHAT(), user: '하루' });
    t.record(1, [['got', '돌덩이 ×3 (8kg)']]);
    const B = await import(src('apps/bag.js'));
    assert.equal(B.load(t.state('bag')), 24);
    assert.match(JSON.stringify(t.note()), /carries too much \(24kg\)/);
    t.cfg.apps.bag = { cfg: { cap: 30 } };
    assert.doesNotMatch(JSON.stringify(t.note()), /too much/);
});

test('fresh food goes bad after two story days, unless kept cold', async () => {
    const t = await setup({ apps: ['scene', 'bag'], chat: CHAT(), user: '하루' });
    t.record(1, [['got', '생선 2마리'], ['got', '밧줄']]);
    t.record(3, [['time', '+30h']]);
    assert.deepEqual(t.state('bag').bad, {});
    t.record(5, [['time', '+20h']]);
    assert.deepEqual(t.state('bag').bad, { '생선': true });
    assert.match(JSON.stringify(t.note()), /Gone bad .*생선/);
    t.cfg.apps.bag = { cfg: { cold: true } }; t.E.touch();
    assert.deepEqual(t.state('bag').bad, {}, 'kept cold');
});

test('이미 셈함: a card\'s tap is counted once even when the next reply (or its reroll) writes it too', async () => {
    const t = await setup({ apps: ['bag', 'wallet'], chat: CHAT(2), user: '하루' });
    assert.ok(t.E.envOf('bag').tap('got', '밧줄'));
    assert.ok(t.E.envOf('bag').tap('cash', '-300 | 밧줄'));
    // the next reply: the story says it bought a rope too
    t.chat.push({ is_user: true, name: '하루', mes: '가자.' }, { is_user: false, name: '달래', mes: '밧줄을 샀다.' });
    t.record(5, [['got', '밧줄'], ['cash', '-300 | rope'], ['got', '등불']]);
    assert.equal(t.state('bag').qty['밧줄'] ?? 1, 1);
    assert.deepEqual(t.state('bag').items, ['밧줄', '등불']);
    assert.equal(t.state('wallet').cash, -300);
    // the reader of that reply was told
    const { tapRule } = await import(src('core/tapped.js'));
    assert.match(tapRule(t.md, 5), /Already counted .*got: 밧줄/);
    assert.equal(tapRule(t.md, 9), '', 'two replies later it is over');
});

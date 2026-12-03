// 5.0.1 relationship lines: someone the scene says is here counts, even as «he» or under another spelling. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { src } from './harness.mjs';

test('twoPeople: «you» + a person present in the scene, called «he» in the reply', async () => {
    const { peopleIn, twoPeople } = await import(src('core/cadence.js'));
    const env = (text, w = ['보리']) => ({ text, user: '하루', char: '카페 카드', peek: (id) => (id === 'scene' ? { with: w } : null) });
    const t = 'Bori wiped the counter. "You came late again," he said, looking at you.';
    assert.equal(peopleIn(env(t)), 2);
    assert.equal(twoPeople({}, env(t)), true);
    assert.equal(twoPeople({}, env(t, [])), false, 'nobody here: the old count');
    assert.equal(peopleIn(env('The rain kept falling over the empty pier.')), 0, 'no one speaks or is spoken to');
});

test('5.1.1 a Korean turn: the person\'s own message counts their character (no «당신» needed), so relation keys are asked', async () => {
    const { peopleIn } = await import(src('core/cadence.js'));
    const env = { user: '하루', text: '자리에 앉으며 도윤을 본다.\n도윤은 커피를 내렸다. "별일 아니에요."', peek: () => null, roster: ['도윤'] };
    assert.ok(peopleIn({ ...env, fromUser: true }) >= 2);
    assert.ok(peopleIn({ ...env, text: '도윤이 말했다. "그쪽이 더 피곤해 보여요."' }) >= 2, '«그쪽» is the person');
});

test('5.1.1 the glance row: no «💰 0» for a purse nothing was written into', async () => {
    const { pick } = await import(src('core/hudpick.js'));
    assert.equal(pick({ wallet: { cash: 0, log: [] } }).me.cash, null);
    assert.equal(pick({ wallet: { cash: 0, log: [{ d: -5 }] } }).me.cash, 0);
    assert.equal(pick({ wallet: { cash: 1200, log: [] } }).me.cash, 1200);
});

test('5.1.1 📌 a promise for a weekday: due from today\'s weekday (Wednesday -> Sunday is 4 days)', async () => {
    const { dueIn } = await import(src('apps/todo.js'));
    assert.equal(dueIn('일요일 저녁에 장부 보기', 3), 4);
    assert.equal(dueIn('다음 주 일요일', 3), 11);
    assert.equal(dueIn('on Wednesday', 3), 7);
    assert.equal(dueIn('일요일에', null), null, 'no weekday known: no deadline');
});

test('5.2 the version the code says is the one in manifest.json (style sheets are fetched by it)', async () => {
    const { readFileSync } = await import('node:fs');
    const man = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));
    const host = readFileSync(new URL('../src/st/host.js', import.meta.url), 'utf8');
    assert.match(host, new RegExp(`VERSION = '${man.version.replace(/\./g, '\\.')}'`));
});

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

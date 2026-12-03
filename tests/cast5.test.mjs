// 5.0.1 the card's own character by name, when the card's title is not a person. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

test('cardCast: the name the story will use, and the full name as «같은 사람»', async () => {
    const { cardCast } = await import(src('core/roster.js'));
    assert.deepEqual(cardCast('{{char}}: 윤보라, 27세. 빵집 주인.', '작은 빵집'), { names: ['보라'], alias: { '윤보라': '보라' } });
    assert.deepEqual(cardCast('{{char}}: 카이 렌트, 33세.', '등대 섬'), { names: ['카이'], alias: { '카이 렌트': '카이' } });
    assert.deepEqual(cardCast('Name: Ivy Moss\nAge: 22', 'Greenhouse'), { names: ['Ivy Moss'], alias: {} });
    assert.deepEqual(cardCast('{{char}} is a quiet baker.', '작은 빵집').names, []);
    assert.deepEqual(cardCast('{{char}}: 보라', '보라').names, [], 'the title is already the name');
});

test('roster: a new chat starts with the card\'s character by name; the full name counts as the same person', async () => {
    const { cardCast } = await import(src('core/roster.js'));
    const READ = '<mb>\nwith: =윤보라\n</mb>';
    const t = await setup({ apps: ['scene', 'people'], chat: chatOf([{ user: '안녕하세요' }], '작은 빵집'), user: '하나', char: '작은 빵집', answers: [READ] });
    t.E.host.cardCast = () => cardCast('{{char}}: 윤보라, 27세.', '작은 빵집');
    assert.deepEqual(t.E.roster(), ['보라']);
    assert.equal(t.md.apps.people.alias['윤보라'], '보라');
    await t.arrive('윤보라가 빵을 꺼낸다.');
    assert.equal(t.state('scene').with.length, 1, 'the full name passes the roster (not dropped)');
});

test('roster: an older chat seeded with the card title gets the card\'s character added, once', async () => {
    const { cardCast } = await import(src('core/roster.js'));
    const t = await setup({ apps: ['scene', 'people'], chat: chatOf([{ user: '안녕' }], '작은 빵집'), user: '하나', char: '작은 빵집' });
    t.md.roster = { v: 1, names: ['작은 빵집'], seed: 'card' };
    t.E.host.cardCast = () => cardCast('{{char}}: 윤보라, 27세.', '작은 빵집');
    assert.deepEqual(t.E.roster(), ['작은 빵집', '보라']);
    t.md.roster.names = ['작은 빵집'];   // taken off by hand afterwards: stays off
    assert.deepEqual(t.E.roster(), ['작은 빵집']);
});

test('roster: like SillyTavern, cast() gives the card title — the card\'s character still starts the roster (5.1.1)', async () => {
    const { cardCast } = await import(src('core/roster.js'));
    const t = await setup({ apps: ['scene', 'people'], chat: chatOf([{ user: '안녕하세요' }], '작은 빵집'), user: '하나', char: '작은 빵집' });
    t.E.host.cast = () => ['작은 빵집'];
    t.E.host.cardCast = () => cardCast('{{char}}: 윤보라, 27세.', '작은 빵집');
    assert.deepEqual(t.E.roster(), ['보라']);
});

test('roster: a 5.1.0 chat seeded with only the title (cast already marked) gets the character once more (5.1.1)', async () => {
    const { cardCast } = await import(src('core/roster.js'));
    const t = await setup({ apps: ['scene', 'people'], chat: chatOf([{ user: '안녕' }], '작은 빵집'), user: '하나', char: '작은 빵집' });
    t.md.roster = { v: 1, names: ['작은 빵집'], seed: 'card', cast: 1 };
    t.E.host.cast = () => ['작은 빵집'];
    t.E.host.cardCast = () => cardCast('{{char}}: 윤보라, 27세.', '작은 빵집');
    assert.deepEqual(t.E.roster(), ['작은 빵집', '보라']);
    t.md.roster.names = ['작은 빵집'];
    assert.deepEqual(t.E.roster(), ['작은 빵집']);
});

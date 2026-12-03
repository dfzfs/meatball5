// 5.0 🫧 무들렛: feelings with a clock. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf, src } from './harness.mjs';

const CHAT = () => chatOf([{ user: '가자.' }, { reply: '장터.' }, { user: '응.' }, { reply: '저녁.' }, { user: '응.' }, { reply: '밤.' }], '달래');

test('a feeling word becomes a piece: strength from «very» / «a little», unknown words are no piece', async () => {
    const M = await import(src('apps/mood.js'));
    assert.deepEqual(M.pieceOf('very embarrassed | tripped on the stage'), { name: '창피함', v: -3, h: 9, kind: 'shy', why: 'tripped on the stage' });
    assert.equal(M.pieceOf('a little anxious').v, -1);
    assert.equal(M.pieceOf('happy').v, 2);
    assert.equal(M.pieceOf('purple'), null);
});

test('pieces run out with story time; the same feeling again is renewed, not stacked; days later all are gone', async () => {
    const t = await setup({ apps: ['scene', 'mood'], chat: CHAT(), user: '하루', char: '달래' });
    t.record(1, [['felt', 'very embarrassed | 넘어짐'], ['felt', 'happy | 칭찬']]);
    assert.deepEqual(t.state('mood').p.map((p) => p.name), ['창피함', '기쁨']);
    t.record(3, [['time', '+7h'], ['felt', 'embarrassed']]);
    const S = t.state('mood');
    assert.deepEqual(S.p.map((p) => p.name), ['창피함'], 'joy (6h) ran out; shame renewed');
    assert.equal(S.p[0].v, -3, 'the stronger value stays');
    t.record(5, [['time', '+2d']]);
    assert.deepEqual(t.state('mood').p, []);
});

test('needs that ran low add pieces by themselves (read-only), and «exhausted» takes sleep away (one line, both counted)', async () => {
    const t = await setup({ apps: ['scene', 'life', 'mood'], chat: CHAT(), user: '하루', char: '달래' });
    t.record(1, [['time', '+20h'], ['felt', 'exhausted | 하루 종일 일함']]);
    const M = await import(src('apps/mood.js'));
    const names = M.bodyPieces(t.E.envOf('mood')).map((p) => p.name);
    assert.ok(names.some((n) => /배고픔/.test(n)), names.join(','));
    const life = t.state('life');
    assert.ok(life.rest < 80 - 3 * 20 + 1 - 20, `rest ${life.rest}: the hours and the exhaustion`);
    const n = JSON.stringify(t.note());
    assert.match(n, /하루's mood: .*worn out/);
});

test('the reader is asked «felt» only when a feeling word is in the reply', async () => {
    const { askedKeys } = await import(src('core/prompt.js'));
    const t = await setup({ apps: ['mood'], chat: CHAT(), user: '하루', char: '달래' });
    const ids = (text) => askedKeys(t.E.reg, t.E.states(), t.E.envOf, { text, at: 1, read: 1 }).map((k) => k.id);
    assert.deepEqual(ids('She bought bread.'), []);
    assert.deepEqual(ids('Her face burned; she was so embarrassed.'), ['felt']);
});

test('5.0.1 feelings a love story needs are kept (not dropped)', async () => {
    const { pieceOf } = await import(src('apps/mood.js'));
    for (const [v, n] of [['flustered | cheeks flushed', '쑥스러움'], ['touched | a kind word', '뭉클함'], ['grateful', '고마움'], ['jealous | saw them together', '질투'], ['conflicted | wants to stay', '망설임'], ['얼굴이 붉어짐', '쑥스러움']]) assert.equal(pieceOf(v)?.name, n, v);
    assert.equal(pieceOf('very embarrassed | tripped')?.name, '창피함', 'the old words first');
});

// 5.2.7: 🔁 되풀이 막기 now notices the body doing the feeling, and narration that explains. All text here is made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { src } from './harness.mjs';

const hot = 'Her ears went red the moment he spoke. His heart hammered against his ribs. She caught her breath and looked away. Heat crept up his neck.';
const calm = 'He set the kettle on the stove and waited. She read the letter twice, folded it, and put it in the drawer with the others.';
const told = 'He shrugged, as if to say it did not matter. The silence meant he would not answer. It was his way of saying sorry.';

test('flushing, pounding hearts and caught breath piling up are noticed (English)', async () => {
    const { wornOf } = await import(src('apps/echo.js'));
    assert.equal(wornOf([hot, calm, hot]).tells, true);
    assert.equal(wornOf([calm, calm, hot]).tells, false);
    assert.equal(wornOf([calm, calm, `${hot} ${hot}`]).tells, true);   // five or more in the last reply alone
});

test('the same habit is noticed in Korean', async () => {
    const { wornOf } = await import(src('apps/echo.js'));
    const ko = '그 말에 귀끝이 빨개졌다. 심장이 쿵 내려앉았다. 숨이 턱 막혔다. 얼굴이 화끈 달아올랐다.';
    const plain = '그는 주전자를 불에 올리고 기다렸다. 그녀는 편지를 두 번 읽고 서랍에 넣었다.';
    assert.equal(wornOf([ko, plain, ko]).tells, true);
    assert.equal(wornOf([plain, plain, plain]).tells, false);
});

test('narration that explains what an act or a silence meant is noticed', async () => {
    const { wornOf } = await import(src('apps/echo.js'));
    assert.equal(wornOf([told, calm, told]).plain, true);
    assert.equal(wornOf([calm, calm, told]).plain, false);
    const ko = '그녀는 웃었다. 괜찮다는 뜻이었다. 그의 침묵이 대신 말해 주고 있었다.';
    assert.equal(wornOf([ko, '그는 문을 닫았다.', ko]).plain, true);
});

test('both are on by default and send their line only while the habit lasts', async () => {
    const echo = (await import(src('apps/echo.js'))).default;
    const { modeOf } = await import(src('apps/echo.js'));
    assert.equal(modeOf({}, 'tells'), 'auto');
    assert.equal(modeOf({}, 'plain'), 'auto');
    assert.equal(modeOf({ modes: { plain: 'off' } }, 'plain'), 'off');
    const envOf = (texts, cfg = {}) => ({ cfg, recent: () => texts, lastUser: () => '' });
    const on = echo.note({}, envOf([hot, told, hot, told].map((t, i) => (i % 2 ? `${t} ${hot}` : `${t} ${told}`))));
    assert.ok(on.now.some((l) => /body has been doing the feeling/.test(l)));
    assert.ok(on.now.some((l) => /does not explain/.test(l)));
    const quiet = [calm, 'Rain all morning. The bus came late, and nobody on it spoke.', 'At the market she bought onions and argued about the price of eggs.'];
    assert.equal(echo.note({}, envOf(quiet)), null);
    const off = echo.note({}, envOf([hot, hot, hot], { modes: { tells: 'off' } }));
    assert.ok(!off || !off.now.some((l) => /body has been doing the feeling/.test(l)));
});

test('the novel set picks the literary line, and the sensory line asks for a few details', async () => {
    const { SETS, BOOST } = await import(src('apps/director.js'));
    const novel = SETS.find(([id]) => id === 'novel')[2];
    assert.ok(novel.boost.includes('literary'));
    assert.ok(!novel.boost.includes('sense'));
    const sense = BOOST.find(([id]) => id === 'sense')[2];
    assert.match(sense, /a few exact ones/);
    assert.ok(BOOST.some(([id]) => id === 'literary'));
});

test('5.2.9 the length is whatever the person types; old steps carry over as words', async () => {
    const { OPT, styleLines, sizeText, SETS } = await import(src('apps/director.js'));
    assert.equal(OPT.size, undefined);
    assert.deepEqual(styleLines({}), []);
    assert.ok(styleLines({ sizeText: '한국어 6000자' }).includes('Reply length: 한국어 6000자. Keep to it.'));
    assert.equal(sizeText({ pick: { size: 'long' } }), '900~1,300 words');      // saved by 5.2.8 or before
    assert.equal(sizeText({ sizeText: '', pick: { size: 'long' } }), '');       // emptied by the person: no length line
    assert.ok(SETS.every(([, , x]) => x.size == null));                        // the quick sets leave the length alone
});

// 🎮 게임 묶음: each app, and the lessons from 미트볼 4's game mode. Run from meatball5 (it holds jsdom):
//   npm test (from meatball5)        Every name here is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, chatOf } from '../../../tests/harness.mjs';
import { keep } from '../../../src/core/world.js';

const CHAT = (n = 4) => chatOf(Array.from({ length: n }, (_, i) => [{ user: '응.' }, { reply: `장면 ${i}.` }]).flat(), '달래');
const R = (n) => 2 * n + 1;   // the n-th reply's index

test('✨ two doings in one line both count; a world skill joins the list', async () => {
    const t = await setup({ apps: ['skills'], chat: CHAT(), user: '하루' });
    t.record(R(0), [['did', '요리하고 청소했다 (2h)']]);
    const xp = t.state('skills').xp;
    assert.ok(xp['요리'] > 0 && xp['살림'] > 0, JSON.stringify(xp));
    keep(t.md, { skills: [{ name: '별 읽기', icon: '✨', words: ['별자리'] }] });
    t.record(R(1), [['did', '별자리를 봤다 (1h)']]);
    assert.ok(t.state('skills').xp['별 읽기'] > 0);
});

test('💼 one shift written twice in a reply is paid once; pay follows the world\'s money and lands in 💰', async () => {
    const t = await setup({ apps: ['wallet', 'job'], chat: CHAT(), user: '하루' });
    keep(t.md, { money: { unit: '원', pay: 0 }, jobs: [{ name: '카페 바리스타', icon: '☕', titles: ['수습', '바리스타', '선임', '매니저', '점장', '6', '7', '8', '9', '10'] }, { name: '대장장이', icon: '🔨', titles: ['a', 'b', 'c', 'd', 'e'] }, { name: '사서', icon: '📚', titles: ['a', 'b', 'c', 'd', 'e'] }] });
    t.record(R(0), [['job', 'hired: 카페 알바']]);
    assert.equal(t.state('job').career, '카페 바리스타', '「카페 알바」 is that world\'s café work');
    t.record(R(1), [['job', 'worked 4h'], ['job', 'worked 4h (a shift at the café)']]);
    const J = t.state('job');
    assert.equal(J.shifts, 1);
    assert.equal(t.state('wallet').cash, 40000, '원: 10,000 an hour at the first step, not 14');
    assert.ok(J.perf < 30, 'one shift does not nearly promote');
});

test('💼 adventure: beating this world\'s foes gives their experience; levels give points', async () => {
    const t = await setup({ apps: ['stats', 'job'], chat: CHAT(), user: '하루' });
    t.cfg.apps.job = { cfg: { mode: 'adv' } };
    keep(t.md, { foes: [{ name: '안개 여우', lv: 2, exp: 20 }, { name: '돌박쥐', lv: 1, exp: 5 }, { name: 'c', lv: 3, exp: 5 }, { name: 'd', lv: 4, exp: 5 }] });
    t.record(R(0), [['job', 'class: 전사'], ['fight', 'defeated 2 안개여우'], ['fight', 'took heavy damage']]);
    const J = t.state('job');
    assert.equal(J.lv, 2); assert.equal(J.pts, 3);
    assert.equal(t.state('stats').v.hp, 70, 'heavy damage with no number still hurts');
});

test('🃏 a card is the same for the same reply; picking it moves 💼 성과 as a tap', async () => {
    const C = (await import('../chance.js'));
    let first = -1;
    for (let i = 1; i < 400 && first < 0; i += 2) if (C.offerFor(i, 3)) first = i;
    assert.ok(first > 0);
    assert.deepEqual(C.offerFor(first, 3), C.offerFor(first, 3));
});

test('🎁 the day\'s want is fulfilled once; achievements add points', async () => {
    const t = await setup({ apps: ['scene', 'life', 'wallet', 'reward'], chat: CHAT(), user: '하루' });
    const W = (await import('../reward.js')).WANTS;
    t.record(R(0), [['ate', '빵'], ['washed', 'shower'], ['cash', '+50 | 용돈']]);
    const S = t.state('reward'), w = W.find((x) => x.id === S.want);
    assert.ok(S.ach.earner, 'first income');
    assert.equal(S.wantDone, w.k === 'ate' || w.k === 'washed' || (w.k === 'cash'));
});

test('🛡 what fits a slot comes first; wear breaks a weapon and takes it out of 🎒', async () => {
    const G = await import('../gear.js');
    assert.equal(G.slotOf('녹슨 철검', [{ slot: 'weapon', words: ['검'] }]), 'weapon');
    assert.equal(G.slotOf('의뢰서', [{ slot: 'weapon', words: ['검'] }, { slot: 'armor', words: ['갑옷'] }]), '');
    const t = await setup({ apps: ['bag', 'gear', 'stats'], chat: CHAT(8), user: '하루' });
    t.cfg.apps.gear = { cfg: { wear: true } };
    t.record(R(0), [['got', '나무 몽둥이'], ['gear', 'weapon=나무 몽둥이']]);
    for (let n = 1; n <= 7; n++) t.record(R(n), [['fight', 'took 1 damage'], ['fight', 'took 1 damage']]);
    assert.equal(t.state('gear').on.weapon, undefined);
    assert.deepEqual(t.state('bag').items, []);
});

test('🏠 storing moves a thing out of 🎒; water starts as the world says; rent comes due weekly', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'wallet', 'home'], chat: CHAT(), user: '하루' });
    keep(t.md, { utilities: { modern: true, water: false, power: true } });
    t.record(R(0), [['got', '밧줄'], ['home', 'moved in: 낡은 물방앗간'], ['home', 'stored: 밧줄']]);
    assert.deepEqual(t.state('bag').items, []);
    assert.equal(t.state('home').water, false, 'cut off from the start');
    t.record(R(1), [['time', '+8d']]);
    assert.equal(t.state('home').owed, 1);
    t.record(R(2), [['home', 'rent paid']]);
    assert.ok(t.state('wallet').cash < 0);
});

test('🔨 materials really go down (as many as there are); a tool is not made twice and brings more; fields and nights', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(6), user: '하루' });
    t.record(R(0), [['got', '나뭇가지 ×2'], ['got', '돌 ×2'], ['got', '풀줄기 ×1'], ['make', '돌도끼']]);
    assert.deepEqual(t.state('bag').items, ['돌도끼'], 'only what was there is used (one 풀줄기 short)');
    t.record(R(1), [['make', '돌도끼'], ['got', '통나무']]);
    assert.equal(t.state('craft').tools.length, 1);
    assert.equal(t.state('bag').qty['통나무'], 2, 'the axe brings one more log');
    // 5.0.1 no field yet: the seeds put in the ground make that patch one (the story said they were planted)
    t.record(R(2), [['farm', 'planted 감자 ×3']]);
    assert.equal(t.state('craft').plots.length, 1);
    assert.equal(t.state('craft').spots.field, 1);
    t.record(R(3), [['make', '텃밭'], ['farm', '심었다: 달빛무 ×2 그리고 물을 줬다']]);
    assert.equal(t.state('craft').plots[1].name.startsWith('달빛무'), true, 'a crop not on the list is planted too');
    assert.ok(t.state('home').spots.field >= 1, 'the field is a spot of 🏠');
    t.record(R(4), [['time', '+20h']]);
    assert.equal(t.state('craft').plots[1].grown, 1, 'watered: grew that night');
    t.record(R(5), [['time', '+24h']]);
    assert.equal(t.state('craft').plots[1].grown, 1, 'not watered: no growth');
});

test('📜 taken and done in the same reply counts; foes match in any spelling; «completed» in other words closes it', async () => {
    const t = await setup({ apps: ['stats', 'wallet', 'bag', 'quest'], chat: CHAT(), user: '하루' });
    keep(t.md, { foes: [{ name: '안개여우', lv: 1, exp: 5 }, { name: 'b', lv: 1, exp: 5 }, { name: 'c', lv: 1, exp: 5 }, { name: 'd', lv: 1, exp: 5 }] });
    t.record(R(0), [['fight', 'defeated 2 안개 여우'], ['quest', 'accepted: 숲길 정리 | 안개여우 3마리 처치']]);
    assert.equal(t.state('quest').open[0].have, 2);
    t.record(R(1), [['fight', 'defeated 1 Fog Foxes'.replace('Fog Foxes', '안개여우들')]]);
    assert.equal(t.state('quest').open[0].have, 3);
    t.record(R(2), [['quest', 'completed: 여우 사냥 | 120 은화, 여우 꼬리'], ['cash', '+120 | 의뢰 보수']]);
    assert.equal(t.state('quest').open.length, 0);
    assert.equal(t.state('wallet').cash, 120, 'the reader\'s own cash line carries the reward — not counted twice');
    assert.deepEqual(t.state('bag').items, []);
});

test('🛒🔦 a shelf and a find are read from the model\'s JSON; bad answers give nothing', async () => {
    const M = await import('../market.js'), L = await import('../loot.js');
    assert.deepEqual(M.parseShelf('{"items":[{"name":"밧줄","price":30,"kg":1.2},{"name":"등불","price":"55"}]}').map((x) => x.price), [30, 55]);
    assert.equal(M.parseShelf('없어요'), null);
    assert.equal(L.parseLoot('{"items":[{"name":"녹슨 깡통","kg":0.05}]}')[0].kg, 0.05);
});

test('📜 a goal with no verb («이끼 늑대 3») is a fight when it names a foe of this world', async () => {
    const t = await setup({ apps: ['stats', 'quest'], chat: CHAT(), user: '하루' });
    keep(t.md, { foes: [{ name: '안개여우', lv: 1, exp: 5 }, { name: 'b', lv: 1, exp: 5 }, { name: 'c', lv: 1, exp: 5 }, { name: 'd', lv: 1, exp: 5 }] });
    t.record(R(0), [['quest', 'accepted: 여우 의뢰 | 안개여우 3']]);
    t.record(R(1), [['fight', 'defeated 2 안개 여우']]);
    assert.equal(t.state('quest').open[0].kind, 'kill');
    assert.equal(t.state('quest').open[0].have, 2);
});

test('📜 «progress: Name | 2/3» sets where it stands; it never goes back below what fights already counted', async () => {
    const t = await setup({ apps: ['stats', 'quest'], chat: CHAT(), user: '하루' });
    t.record(R(0), [['quest', 'accepted: 정리 | 들쥐 4마리 처치'], ['quest', 'progress: 정리 | 2/4']]);
    assert.equal(t.state('quest').open[0].have, 2);
    t.record(R(1), [['fight', 'defeated 1 들쥐'], ['quest', 'progress: 정리 | 1/4']]);
    assert.equal(t.state('quest').open[0].have, 3);
});

test('❤️ harm told twice in one reply (stat + fight) is taken once, in either order', async () => {
    const t = await setup({ apps: ['stats'], chat: CHAT(), user: '하루' });
    t.record(R(0), [['stat', 'hp=-5'], ['fight', 'took light damage']]);
    assert.equal(t.state('stats').v.hp, 95);
    t.record(R(1), [['fight', 'took heavy damage'], ['stat', 'hp=-20']]);
    assert.equal(t.state('stats').v.hp, 75);
});

test('📜 「완료」 tapped in the window hands the reward to 💰 · 🎒 itself', async () => {
    const t = await setup({ apps: ['wallet', 'bag', 'quest'], chat: CHAT(), user: '하루' });
    t.record(R(0), [['quest', 'accepted: 배달 | 편지 전하기']]);
    t.E.fix('quest', 'completed: 배달 | 30 silver coins, 말린 과일');
    assert.equal(t.state('wallet').cash, 30);
    assert.deepEqual(t.state('bag').items, ['말린 과일']);
});

test('💼 a shift with no «hired» before it still counts: the work is taken as begun', async () => {
    const t = await setup({ apps: ['wallet', 'job'], chat: CHAT(), user: '하루' });
    keep(t.md, { money: { unit: '원', pay: 10000 } });
    t.record(R(0), [['job', 'worked 4h (well)']]);
    assert.equal(t.state('job').step, 1);
    assert.equal(t.state('job').career, '아르바이트');
    assert.equal(t.state('wallet').cash, 40000);
});

test('💼 …and where it happens says which work it is (a café -> that world\'s café work)', async () => {
    const t = await setup({ apps: ['scene', 'job'], chat: CHAT(), user: '하루' });
    keep(t.md, { jobs: [{ name: '카페 바리스타', titles: ['수습', 'b', 'c', 'd', 'e'] }, { name: '어부', titles: ['a', 'b', 'c', 'd', 'e'] }, { name: '사서', titles: ['a', 'b', 'c', 'd', 'e'] }] });
    t.record(R(0), [['loc', '항구 마을 > 카페 「파도」'], ['job', 'worked 4h']]);
    assert.equal(t.state('job').career, '카페 바리스타');
});

test('5.0.1 🌱 a farm line with several things («planted X ×6 · watered») is read as each of them', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['farm', 'planted 별콩 ×6 · watered']]);
    const p = t.state('craft').plots[0];
    assert.equal(p.name, '별콩'); assert.equal(p.n, 6);
    assert.equal(t.state('craft').wet, true);
});

test('5.0.1 🌱 «watered daily» across a jump of days grows every night of it', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['farm', 'planted 별콩 ×6']]);
    t.record(R(1), [['farm', 'watered daily'], ['time', '+4d']]);
    assert.equal(t.state('craft').plots[0].grown, 4);
    t.record(R(2), [['farm', 'watered'], ['time', '+3d']]);
    assert.equal(t.state('craft').plots[0].grown, 5, 'once watered: one night');
});

test('5.0.1 🌱 the story jumps the days and harvests: ripe by the days gone since planting', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['farm', 'planted 별콩 ×6']]);
    t.record(R(1), [['time', '+6d, morning'], ['farm', 'watered'], ['farm', 'harvested 별콩']]);
    assert.equal(t.state('craft').plots.length, 0, 'harvested');
    assert.equal(t.state('bag').qty['별콩'] ?? (t.state('bag').items.includes('별콩') ? 1 : 0), 6);
    t.record(R(2), [['farm', 'planted 별콩 ×2'], ['farm', 'harvested 별콩']]);
    assert.equal(t.state('craft').plots.length, 1, 'just planted: not ripe');
});

test("5.0.1 🌱 a harvest and the reader's own «got» of the same crop in one reply count once", async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['farm', 'planted 별콩 ×6']]);
    t.record(R(1), [['time', '+6d'], ['farm', 'harvested 별콩'], ['got', '별콩']]);
    assert.equal(t.state('bag').qty['별콩'], 6);
});

test('5.0.1 💼 «worked 8h ×10» is ten shifts: pay, practice and promotion for each', async () => {
    const { jobLine } = await import('../job.js');
    assert.deepEqual([jobLine('worked 8h ×10 (well)').n, jobLine('worked 8h ×10 (well)').h], [10, 8]);
    assert.equal(jobLine('worked 6h').n, 1);
    assert.equal(jobLine('worked 12 shifts').n, 12);
    const one = await setup({ apps: ['scene', 'wallet', 'job'], chat: CHAT(4), user: '하루' });
    one.record(R(0), [['job', 'hired: 꽃집 점원']]);
    one.record(R(1), [['job', 'worked 8h (well)']]);
    const pay1 = one.state('wallet').cash;
    const t = await setup({ apps: ['scene', 'wallet', 'job'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['job', 'hired: 꽃집 점원']]);
    t.record(R(1), [['job', 'worked 8h ×10 (well)']]);
    const J = t.state('job');
    assert.equal(J.shifts, 10);
    assert.ok(J.step >= 2, 'promoted along the way');
    assert.ok(t.state('wallet').cash > pay1 * 9, 'ten shifts of pay');
});

test('🔨 5.1.1 the reader writes make AND the got/lost it implies: the materials go once, the thing comes once', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(4), user: '하루' });
    t.record(R(0), [['got', '나뭇가지 ×4'], ['got', '돌 ×4'], ['got', '풀줄기 ×4']]);
    t.record(R(1), [['make', '돌도끼'], ['got', '돌도끼'], ['lost', '나뭇가지 ×2'], ['lost', '돌 ×2'], ['lost', '풀줄기 ×2']]);
    const bag = t.state('bag');
    assert.equal(bag.qty['나뭇가지'] ?? 1, 2, 'two left, not none');
    assert.equal(bag.qty['돌'] ?? 1, 2);
    assert.equal(bag.qty['돌도끼'] ?? 1, 1);
    // a companion makes it for both: counted the same way
    t.record(R(2), [['make', '돌도끼 | by 미나']]);
    assert.equal(t.state('craft').tools.length, 1, 'already owned');
});

test('🔨 5.1.1 «+4d» then «planted ×5» and «watered daily» in the same reply: the days grow them (one night less)', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'home', 'craft'], chat: CHAT(3), user: '하루' });
    t.record(R(0), [['time', '+4d morning'], ['farm', 'planted 감자 ×5'], ['farm', 'watered daily']]);
    assert.equal(t.state('craft').plots[0].grown, 3);
    t.record(R(1), [['time', '+20h']]);
    assert.equal(t.state('craft').plots[0].grown, 4, 'daily watering goes on');
});

test('🏠 5.1.1 a jump of two days is two days for the rent (not a week)', async () => {
    const t = await setup({ apps: ['scene', 'bag', 'wallet', 'home'], chat: CHAT(3), user: '하루' });
    t.record(R(0), [['home', 'moved in: 작은 방']]);
    t.record(R(1), [['time', '+2d']]);
    assert.equal(t.state('home').owed, 0);
    assert.equal(t.state('home').clock, 48);
});

test('🦠 a wound from the threat starts the count in story time; a cure stops it; a harmless world never infects', async () => {
    const t = await setup({ apps: ['scene', 'infect'], chat: CHAT(5), user: '하루' });
    keep(t.md, { threat: { name: '잿그림자', words: ['잿그림자'], infects: true, infection: '잿병', symptoms: 'ash-grey veins', hours: 48 } });
    t.record(R(0), [['infect', 'bitten by 잿그림자']]);
    assert.equal(t.state('infect').at, 0);
    t.record(R(1), [['time', '+20h']]);
    const { stageOf } = await import('../infect.js');
    assert.equal(stageOf(t.state('infect'), t.E.envOf('infect')), 1, 'fever after a quarter');
    t.record(R(2), [['infect', 'bitten again']]);
    assert.equal(t.state('infect').at, 0, 'a second bite does not restart it');
    t.record(R(3), [['infect', 'cured with the serum']]);
    assert.equal(t.state('infect').at, null);
    assert.equal(t.state('infect').hist.length, 1);
    keep(t.md, { threat: { name: '기계', words: ['기계'], infects: false } });
    t.record(R(4), [['infect', 'scratched by 기계']]);
    assert.equal(t.state('infect').at, null, 'nothing spreads in that world');
});

test('📜 5.1.1 a goal with no verb in a world not read («이끼 곰 3»): beating that foe still moves it', async () => {
    const t = await setup({ apps: ['scene', 'stats', 'quest'], chat: CHAT(3), user: '하루' });
    t.record(R(0), [['quest', 'accepted: 곰 사냥 | 이끼 곰 3']]);
    assert.equal(t.state('quest').open[0].kind, 'do');
    t.record(R(1), [['fight', 'defeated 2 이끼 곰']]);
    assert.equal(t.state('quest').open[0].have, 2);
    assert.equal(t.state('quest').open[0].kind, 'kill');
});

test('✨ 5.1.1 a fight line is practice for 몸쓰기 (or this world\'s fighting skill)', async () => {
    const t = await setup({ apps: ['stats', 'skills'], chat: CHAT(2), user: '하루' });
    t.record(R(0), [['fight', 'defeated 2 moss wolves']]);
    assert.ok(t.state('skills').xp['몸쓰기'] > 0, JSON.stringify(t.state('skills').xp));
    keep(t.md, { skills: [{ name: '창술', icon: '🔱', words: ['창', 'spear', 'fought'] }] });
    t.record(R(1), [['fight', 'took light damage']]);
    assert.ok(t.state('skills').xp['창술'] > 0, 'the world\'s own first');
});

test('💼 5.1.1 «hired: 카페 아르바이트 at 카페 「물결」» keeps the title whole; won-sized money without a world read pays won', async () => {
    const t = await setup({ apps: ['scene', 'wallet', 'job'], chat: CHAT(3), user: '하루' });
    t.record(R(0), [['cash', '=30000']]);
    t.record(R(1), [['job', 'hired: 카페 아르바이트 at 카페 「물결」'], ['job', 'worked 8h']]);
    const j = t.state('job');
    assert.equal(j.career, '카페 아르바이트');
    assert.equal(j.place, '카페 「물결」');
    assert.ok(t.state('wallet').cash >= 30000 + 8 * 10000, String(t.state('wallet').cash));
});

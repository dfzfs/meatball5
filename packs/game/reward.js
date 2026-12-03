// 🎁 보상: points from three things — the day's want (one small wish each story morning), an aspiration (a long goal
// in four stages) and achievements (worked out from what the other apps already know). Points buy lasting perks in
// the 보상 상점 (src/core/traitlist.js PERKS: needs slower, bad moods shorter, skills faster, more to carry).
// No key of its own and no call: it hears other apps' lines. 🏆 앨범's achievements live here now.
import { esc, card, hint, acts, bar, rng, dayOf, advance } from './common.js';
import { PERKS } from '../../src/core/traitlist.js';

// the day's want: one is picked each story morning (the same day always gives the same one)
export const WANTS = [
    { id: 'eat', t: '맛있는 걸 먹기', k: 'ate', re: /./ },
    { id: 'clean', t: '깨끗이 씻기', k: 'washed', re: /./ },
    { id: 'sleep', t: '푹 자기', k: 'slept', re: /\d|full|푹/ },
    { id: 'cook', t: '뭔가 요리하기', k: 'did', re: /cook|bake|요리|굽|끓/i },
    { id: 'learn', t: '새로운 걸 배우기', k: 'did', re: /study|read|learn|공부|읽|배우/i },
    { id: 'move', t: '몸 움직이기', k: 'did', re: /run|train|exercise|walk|climb|swim|달리|운동|훈련|산책|걷/i },
    { id: 'make', t: '뭔가 만들기', k: ['did', 'make'], re: /make|made|build|craft|만들|짓|고쳤/i },
    { id: 'happy', t: '기분 좋은 일 하나', k: 'felt', re: /happy|joy|proud|excit|glad|기쁘|행복|뿌듯|신나|설레/i },
    { id: 'buy', t: '갖고 싶던 걸 얻기', k: 'got', re: /./ },
    { id: 'work', t: '일 잘 해내기', k: 'job', re: /well|great|잘/i },
];
// aspirations: four stages, each a count of something done
export const ASPIRE = [
    { id: 'chef', name: '요리의 달인', icon: '🍳', k: 'did', re: /cook|bake|요리|굽|끓/i, steps: [2, 5, 10, 20] },
    { id: 'wise', name: '아는 것이 힘', icon: '📚', k: 'did', re: /study|read|learn|research|공부|읽|배우|연구/i, steps: [2, 5, 10, 20] },
    { id: 'rich', name: '부자 되기', icon: '💰', k: 'cash', re: /^\s*\+/, steps: [3, 8, 15, 30] },
    { id: 'maker', name: '손으로 짓는 삶', icon: '🔨', k: 'make', re: /./, steps: [2, 5, 10, 18] },
    { id: 'friend', name: '마당발', icon: '🫂', k: 'with', re: /./, steps: [3, 8, 15, 30] },
    { id: 'brave', name: '용사의 길', icon: '⚔', k: 'fight', re: /defeat|kill|beat|slew|처치|물리쳤|쓰러뜨/i, steps: [2, 6, 12, 25] },
];
const WANT_PTS = 100, STAGE_PTS = 300, ACH_PTS = 200;
// achievements: [id, name, icon, (S) => true]
export const ACH = [
    ['first-want', '첫 바람', '🌱', (S) => S.wants >= 1],
    ['ten-wants', '바람 열 번', '🌳', (S) => S.wants >= 10],
    ['first-stage', '열망 첫걸음', '🪜', (S) => S.stage >= 1],
    ['top-stage', '열망을 이룸', '🏔', (S) => S.stage >= 4],
    ['earner', '첫 수입', '💵', (S) => S.n.cash >= 1],
    ['maker', '처음 만든 것', '🔨', (S) => S.n.make >= 1],
    ['fighter', '첫 승리', '⚔', (S) => S.n.win >= 1],
    ['quester', '의뢰 셋 완료', '📜', (S) => S.n.quest >= 3],
    ['collector', '물건 스무 개', '🎒', (S) => S.n.got >= 20],
    ['week', '이야기 속 일주일', '📅', (S) => S.day >= 7],
];
export const pointsOf = (S, bought = []) => S.earned - bought.reduce((a, id) => a + (PERKS.find((p) => p.id === id)?.cost ?? 0), 0);

export default {
    api: 2, id: 'reward', name: '보상', icon: '🎁', color: '#ffb703', cost: 'zero', personal: true,
    desc: '하루의 바람 · 열망 · 업적에서 점수가 쌓이고, 보상 상점에서 오래가는 혜택으로 바꿔요.',
    watch: ['time', 'did', 'ate', 'slept', 'washed', 'felt', 'got', 'job', 'cash', 'make', 'with', 'fight', 'quest'],
    start: (env) => ({ clock: 8, day: 0, want: WANTS[0].id, wantDone: false, wants: 0, asp: env.store.asp ?? '', cnt: 0, stage: 0, earned: 0, ach: {}, n: { cash: 0, make: 0, win: 0, quest: 0, got: 0 }, log: [] }),
    reduce(S, { k, v, i }) {
        const t = String(v);
        const log = (x) => { S.log.push({ t: x, i }); if (S.log.length > 12) S.log.shift(); };
        if (k === 'time') {
            // a new story day: a new want, picked in the morning (never by how the reply was split into lines)
            if (advance(S, t)) { const d = dayOf(S.clock); S.day = d; S.want = WANTS[Math.floor(rng(`want:${d}`)() * WANTS.length)].id; S.wantDone = false; }
        } else {
            if (k === 'cash' && /^\s*\+/.test(t)) S.n.cash++;
            if (k === 'make') S.n.make++;
            if (k === 'fight' && /defeat|kill|beat|slew|처치|물리쳤|쓰러뜨/i.test(t)) S.n.win++;
            if (k === 'quest' && /complet|done|finish|완료|해냈/i.test(t)) S.n.quest++;
            if (k === 'got') S.n.got++;
            const w = WANTS.find((x) => x.id === S.want);
            if (!S.wantDone && w && [w.k].flat().includes(k) && (k === 'make' || w.re.test(t))) { S.wantDone = true; S.wants++; S.earned += WANT_PTS; log(`바람 이룸 · ${w.t}`); }
            const a = ASPIRE.find((x) => x.id === S.asp);
            if (a && a.k === k && a.re.test(t)) { S.cnt++; while (S.stage < 4 && S.cnt >= a.steps[S.stage]) { S.stage++; S.earned += STAGE_PTS; log(`${a.name} ${S.stage}단계`); } }
        }
        for (const [id, name, , ok] of ACH) if (!S.ach[id] && ok(S)) { S.ach[id] = S.day + 1; S.earned += ACH_PTS; log(`업적 · ${name}`); }
    },
    note(S, env) {
        const w = WANTS.find((x) => x.id === S.want);
        return w && !S.wantDone ? { state: [`Today ${env.user || 'the user character'} would like to: ${w.t} (a small wish; only if it fits).`] } : null;
    },
    hud: (S) => (S.earned ? [`🎁 ${S.earned}`] : []),
    card(ctx) {
        if (!ctx.last) return '';
        const now = (ctx.state()?.log ?? []).filter((x) => x.i === ctx.i);
        return now.length ? `<div class="mb5-card">🎁 ${now.map((x) => esc(x.t)).join(' · ')}</div>` : '';
    },
    render(el, api) {
        const S = api.state() ?? {}, st = api.store, who = api.who && api.who() !== (api.env.who?.main ?? '') ? api.who() : '';
        const bought = who ? ((st.perBought ??= {})[who] ??= []) : (st.bought ??= []);
        const pts = pointsOf(S, bought), w = WANTS.find((x) => x.id === S.want), a = ASPIRE.find((x) => x.id === S.asp);
        el.innerHTML = `<div class="mb4-hero mb4-center"><div class="mb4-hero-n">🎁 ${pts}</div><small>쓸 수 있는 점수</small></div>
        ${card('오늘의 바람', w ? `<div class="mb4-row"><span class="mb4-row-k">${esc(w.t)}</span><span class="mb4-row-v">${S.wantDone ? '✅ 이뤘어요' : `+${WANT_PTS}`}</span></div>` : '')}
        ${card('열망', a ? `<div class="mb4-gauge"><span>${a.icon} ${esc(a.name)}</span>${bar((S.stage / 4) * 100)}<b>${S.stage}/4</b></div><small>다음 단계까지 ${Math.max(0, (a.steps[S.stage] ?? S.cnt) - S.cnt)}번</small>`
            : `<div class="mb4-chips">${ASPIRE.map((x) => `<button class="mb4-chipbtn" data-act="asp" data-v="${x.id}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>`)}
        ${card('업적', `<div class="mb4-chips">${ACH.map(([id, name, icon]) => `<span class="mb4-chip${S.ach?.[id] ? '' : ' mb4-dim'}" title="${S.ach?.[id] ? `${S.ach[id]}일째` : '아직'}">${icon} ${esc(name)}</span>`).join('')}</div>`)}
        ${card('보상 상점', PERKS.map((p) => `<div class="mb4-row"><span class="mb4-row-k">${p.icon} ${esc(p.name)} <small>${esc(p.desc)}</small></span><span class="mb4-row-v">${bought.includes(p.id) ? '✅' : `<button class="mb4-btn sm" data-act="buy" data-v="${p.id}" ${pts >= p.cost ? '' : 'disabled'}>${p.cost}점</button>`}</span></div>`).join(''))}
        ${hint('바람 +100 · 열망 한 단계 +300 · 업적 +200. 산 혜택은 이 채팅에서 계속 가요.')}`;
        acts(el, {
            asp: (id) => { st.asp = id; api.save(); api.redraw(); },
            buy: (id) => { const p = PERKS.find((x) => x.id === id); if (!p || pts < p.cost || bought.includes(id)) return; bought.push(id); api.toast(`${p.icon} ${p.name}을(를) 얻었어요.`); api.save(); api.redraw(); },
        });
    },
};

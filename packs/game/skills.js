// ✨ 기술: what the person's character does grows into skills, level 1 to 10. General skills that fit any story, plus
// the skills special to this world (🌍 세계 읽기 · skills). One key («did»), asked only when the reply shows doing.
// Others read the levels: 💼 직업 (promotion), 🔨 제작, 🛡 장비. 🧬 특성 · 🎁 보상 may make one grow faster.
import { esc, card, hint, bar, findNamed, modsIn, durationOf, pieces, clamp } from './common.js';

export const GENERAL = [
    { name: '요리', icon: '🍳', words: /cook|bake|fried|boil|stew|grill|roast|kitchen|coffee|brew|latte|espresso|barista|요리|굽|볶|끓|삶|반죽|부엌|커피|라떼|에스프레소|바리스타|내리/i },
    { name: '손재주', icon: '🔧', words: /make|made|build|built|craft|repair|fix|fixed|carve|sew|forge|smith|tinker|만들|만듦|고치|고쳤|수리|조립|깎|꿰매|대장/i },
    { name: '몸쓰기', icon: '💪', words: /run|ran|train|exercise|work(?:ed)? out|climb|swim|lift|fight|fought|spar|chop|haul|달리|뛰|운동|훈련|오르|헤엄|싸우|싸웠|도끼질|나르|들어 올/i },
    { name: '말솜씨', icon: '🗣', words: /talk|persuad|convinc|negotiat|charm|flirt|bargain|sold|sell|haggl|설득|흥정|협상|대화|말을 걸|팔았|판매/i },
    { name: '배움', icon: '📚', words: /study|studied|read|research|learn|lesson|class|공부|읽|배우|연구|수업/i },
    { name: '예술', icon: '🎨', words: /paint|draw|sing|sang|play(?:ed)? (?:the )?\w+|music|write|wrote|poem|dance|danc|그림|그렸|노래|연주|글을|시를|춤/i },
    { name: '살림', icon: '🧹', words: /clean|tidy|wash(?:ed)? the|laundry|garden|plant|water(?:ed)?|harvest|farm|청소|정리|빨래|설거지|텃밭|심었|물을 줬|수확|농사|밭/i },
    { name: '숨기', icon: '🥷', words: /sneak|snuck|hide|hid|stealth|pick(?:ed)? the lock|tiptoe|몰래|숨어|숨었|자물쇠|살금/i },
];
// cumulative experience for each level (level 1 = 0)
export const NEED = [0, 0, 40, 100, 180, 280, 400, 550, 730, 950, 1200];
export const levelOf = (xp) => { let l = 1; while (l < 10 && xp >= NEED[l + 1]) l++; return l; };
const UNLOCK = { 5: '능숙 — 이야기에서 실수가 줄어요', 10: '달인 — 이 일로 이름이 나요' };
// all skills of this chat: general + this world's (a world skill has words, or its own name is its word)
export function skillList(env) {
    let w = []; try { w = env?.world?.('skills') ?? []; } catch (e) { w = []; }
    return [...GENERAL, ...w.filter((x) => x?.name && !GENERAL.some((g) => g.name === x.name)).map((x) => ({ name: x.name, icon: x.icon || '✨', words: new RegExp([x.name, ...(x.words ?? [])].map((s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i'), world: true }))];
}
// what one «did» line teaches: { skill: experience } («커피 마시고 빵 먹음»: every piece counts)
export function gainsOf(v, env) {
    const list = skillList(env), h = durationOf(v) || 0.5, learn = modsIn(env).learn, out = {};
    // 5.1.1 this world's own skill first when it fits (기관 정비 before the general 손재주)
    for (const p of pieces(v)) { const s = list.find((x) => x.world && x.words.test(p)) ?? list.find((x) => x.words.test(p)) ?? findNamed(list, p); if (s) out[s.name] = Math.round(clamp(h, 0.25, 8) * 10 * (learn[s.name] ?? 1) * (learn.all ?? 1)); }
    return out;
}
const DID = /\b(?:did|made|cook|bake|build|repair|train|study|read|practi[cs]e|work(?:ed)?|clean|talk|sing|paint|write|run|climb|swim|fight|garden|craft|sneak)\w*|했|만들|만드|만든|요리|공부|연습|운동|청소|고쳤|그렸|불렀|썼|일했|싸웠|훈련|배웠|배운|일한/i;

export default {
    api: 2, id: 'skills', name: '기술', icon: '✨', color: '#f9c74f', cost: 'low', personal: true, world: ['skills'],
    desc: '한 일에서 경험치가 쌓여 기술 레벨(1~10)이 올라요. 일반 기술과 그 세계만의 기술.',
    keys: [{ id: 'did', line: 'did: what the user character did and for how long — "cooked dinner (1h)", "studied the old map (2h)", "sparred with a friend (30m)"', when: (S, env) => !env?.text || DID.test(env.text) }],
    rules: (env) => [`did is only ${env.user || 'the user character'}'s own activities that take some time (not eating, sleeping or washing). Two activities in one line are fine ("cooked and cleaned up (1h)").`],
    start: () => ({ xp: {}, log: [] }),
    // 5.1.1 a fight is practice too (the reader writes «fight», seldom a «did» for it)
    watch: ['fight'],
    reduce(S, { k, v, i }, env) {
        if (k !== 'did' && k !== 'fight') return;
        for (const [name, gain] of Object.entries(gainsOf(k === 'fight' ? `fought: ${String(v).split('|')[0]}` : v, env))) {
            const before = levelOf(S.xp[name] ?? 0);
            S.xp[name] = (S.xp[name] ?? 0) + gain;
            const after = levelOf(S.xp[name]);
            if (after > before) { S.log.push({ name, lv: after, i }); if (S.log.length > 12) S.log.shift(); }
        }
    },
    stateLines: (S) => { const top = Object.entries(S.xp ?? {}).map(([n, x]) => [n, levelOf(x)]).filter(([, l]) => l >= 2).sort((a, b) => b[1] - a[1]).slice(0, 6); return top.length ? [`skills: ${top.map(([n, l]) => `${n} ${l}`).join(', ')}`] : []; },
    note(S, env) {
        const top = Object.entries(S.xp ?? {}).map(([n, x]) => [n, levelOf(x)]).filter(([, l]) => l >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3);
        const up = (S.log ?? []).filter((x) => x.i === env.last);
        return { state: top.length ? [`${env.user || 'The user character'} is skilled at: ${top.map(([n, l]) => `${n} (level ${l}/10${l >= 10 ? ', a master' : l >= 5 ? ', capable' : ''})`).join(', ')}.`] : [], now: up.map((x) => `${env.user || 'The user character'} just got better at ${x.name} (level ${x.lv}); let it show a little.`) };
    },
    chip: ({ k, v }) => (k === 'did' ? `✨ ${pieces(v)[0]?.slice(0, 14) ?? ''}` : ''),
    hud: (S) => { const l = (S.log ?? []).at(-1); return l ? [`✨ ${l.name} ${l.lv}`] : []; },
    // card under the newest reply: a level just went up
    card(ctx) {
        if (!ctx.last) return '';
        const up = (ctx.state()?.log ?? []).filter((x) => x.i === ctx.i);
        return up.length ? `<div class="mb5-card">${up.map((x) => `✨ <b>${esc(x.name)}</b> 레벨 ${x.lv}${UNLOCK[x.lv] ? ` · ${esc(UNLOCK[x.lv])}` : ''}`).join('<br>')}</div>` : '';
    },
    render(el, api) {
        const S = api.state() ?? { xp: {} }, list = skillList(api.env);
        const rows = list.map((s) => { const x = S.xp?.[s.name] ?? 0, l = levelOf(x), lo = NEED[l], hi = NEED[Math.min(10, l + 1)]; return `<div class="mb4-gauge"><span>${s.icon} ${esc(s.name)}${s.world ? ' <small>세계</small>' : ''}</span>${bar(l >= 10 ? 100 : ((x - lo) / Math.max(1, hi - lo)) * 100)}<b>${l}</b></div>`; }).join('');
        el.innerHTML = `${card('기술 레벨', `<div class="mb4-gauges one">${rows}</div>`)}
        ${hint('이야기에서 한 일(요리 · 공부 · 운동 …)이 경험치가 돼요. 5레벨 능숙, 10레벨 달인. 🌍 세계를 읽으면 그 세계만의 기술이 더해져요.')}`;
    },
};

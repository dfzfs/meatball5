// 🧬 특성 · 🎁 보상의 혜택 (5.0): what a picked trait or a bought perk changes. Kept in the core so the apps it touches
// (🧸 생활 · 🫧 무들렛 · ✨ 기술 · 🎒 인벤토리) can read it from the picking app's saved data while the ledger is being added
// up (another app's state cannot be read then). Genre rules only — no game's or work's own names.
//
// needs: { food|rest|clean|social: speed }  ·  mood: { kind: { v: ×value, h: ×hours } }  ·  learn: { all|skill: speed }
// carry: +kg  ·  pts: what it costs in 점수제 (a bad trait gives points back)
export const TRAITS = [
    { id: 'cheerful', name: '명랑', icon: '😄', pts: 2, desc: '좋은 기분이 오래가고 슬픔은 짧아요.', mood: { happy: { h: 1.5 }, sad: { h: 0.6 } } },
    { id: 'gloomy', name: '울적', icon: '🌧', pts: -2, desc: '슬픔이 오래가요.', mood: { sad: { v: 1.5, h: 1.5 } } },
    { id: 'bookworm', name: '책벌레', icon: '📚', pts: 2, desc: '배우는 기술이 빨리 올라요.', learn: { 배움: 1.5, 예술: 1.2 } },
    { id: 'quick', name: '빠른 손', icon: '🖐', pts: 3, desc: '만들기 · 고치기 기술이 빨리 올라요.', learn: { 손재주: 1.5, 요리: 1.2 } },
    { id: 'athlete', name: '튼튼', icon: '💪', pts: 3, desc: '몸쓰기 기술이 빨리 오르고 짐을 더 들어요.', learn: { 몸쓰기: 1.5 }, carry: 5 },
    { id: 'charmer', name: '말솜씨', icon: '🗣', pts: 2, desc: '말솜씨가 빨리 오르고 외로움이 덜 차요.', learn: { 말솜씨: 1.5 }, needs: { social: 0.8 } },
    { id: 'loner', name: '혼자가 편함', icon: '🎧', pts: 1, desc: '외로움이 천천히 차요.', needs: { social: 0.5 } },
    { id: 'glutton', name: '먹보', icon: '🍖', pts: -2, desc: '배가 빨리 고파요.', needs: { food: 1.4 } },
    { id: 'light', name: '소식가', icon: '🥢', pts: 2, desc: '배가 천천히 고파요.', needs: { food: 0.7 } },
    { id: 'sleepy', name: '잠꾸러기', icon: '😴', pts: -2, desc: '금방 졸려요.', needs: { rest: 1.4 } },
    { id: 'neat', name: '깔끔', icon: '🧼', pts: -1, desc: '안 씻으면 금방 찝찝해요.', needs: { clean: 1.5 }, mood: { angry: { v: 1.3 } } },
    { id: 'brave', name: '담대', icon: '🦁', pts: 3, desc: '두려움이 짧고 약해요.', mood: { fear: { v: 0.6, h: 0.6 } } },
    { id: 'timid', name: '겁쟁이', icon: '🐭', pts: -3, desc: '두려움이 세고 오래가요.', mood: { fear: { v: 1.5, h: 1.5 } } },
    { id: 'hothead', name: '다혈질', icon: '🌶', pts: -2, desc: '화가 크게 나요.', mood: { angry: { v: 1.5 } } },
    { id: 'thick', name: '둔감', icon: '🪨', pts: 1, desc: '창피함을 잘 안 타요.', mood: { shy: { v: 0.5, h: 0.5 } } },
    { id: 'weak', name: '약골', icon: '🥀', pts: -3, desc: '짐을 덜 들고 쉽게 지쳐요.', carry: -5, needs: { rest: 1.2 } },
];
// 점수제: what one starts with (bad traits give points back, good ones cost)
export const POINTS = 6;
// 🎁 보상 상점: lasting perks bought with points
export const PERKS = [
    { id: 'stomach', name: '든든한 속', icon: '🥣', cost: 600, desc: '배가 천천히 고파요.', needs: { food: 0.8 } },
    { id: 'sleep', name: '꿀잠', icon: '🛏', cost: 600, desc: '졸림이 천천히 와요.', needs: { rest: 0.8 } },
    { id: 'mind', name: '단단한 마음', icon: '🧘', cost: 900, desc: '나쁜 기분이 짧아요.', mood: { sad: { h: 0.7 }, fear: { h: 0.7 }, angry: { h: 0.7 }, shy: { h: 0.7 } } },
    { id: 'learner', name: '빠른 배움', icon: '🎓', cost: 1200, desc: '모든 기술이 조금 빨리 올라요.', learn: { all: 1.2 } },
    { id: 'back', name: '튼튼한 등', icon: '🎒', cost: 800, desc: '짐을 5kg 더 들어요.', carry: 5 },
];

const one = (list, ids) => (Array.isArray(ids) ? ids : []).map((id) => list.find((t) => t.id === id)).filter(Boolean);
// everything picked or bought, folded into one set of changes
export function modsOf(traitIds = [], perkIds = []) {
    const all = [...one(TRAITS, traitIds), ...one(PERKS, perkIds)];
    const out = { needs: {}, mood: {}, learn: {}, carry: 0 };
    for (const t of all) {
        for (const [k, x] of Object.entries(t.needs ?? {})) out.needs[k] = (out.needs[k] ?? 1) * x;
        for (const [k, x] of Object.entries(t.learn ?? {})) out.learn[k] = (out.learn[k] ?? 1) * x;
        for (const [k, x] of Object.entries(t.mood ?? {})) { const m = (out.mood[k] ??= {}); if (x.v) m.v = (m.v ?? 1) * x.v; if (x.h) m.h = (m.h ?? 1) * x.h; }
        out.carry += t.carry ?? 0;
    }
    return out;
}
// what an app reads while adding up: the traits picked (🧬 on) and the perks bought (🎁 on), from their saved data
export function modsIn(env) {
    // 👥 a followed person (env.who is their name then) has picks of their own
    const name = typeof env?.who === 'string' ? env.who : '';
    let t = [], p = [];
    try { const s = env?.peekStore?.('traits'); t = (name ? s?.per?.[name] : s?.picked) ?? []; } catch (e) { t = []; }
    try { const s = env?.peekStore?.('reward'); p = (name ? s?.perBought?.[name] : s?.bought) ?? []; } catch (e) { p = []; }
    return modsOf(t, p);
}

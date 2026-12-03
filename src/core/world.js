// 🌍 세계 읽기 (5.0, part of the core): the lists the game apps act on — money, jobs, skills, materials, recipes,
// crops, animals, foes, the threat, gear, water and power, the season — come from THIS chat's world.
// One model call the person taps for reads the card and the recent story and fills only the parts that the apps
// switched on ask for (an app says `world: ['jobs', 'skills']`). Until it is read, a plain list that fits any world
// is used. Genre rules only: no list here belongs to any one game or work. Pure — no DOM, no call.

const clip = (s, n = 24) => { const t = String(s ?? '').trim(); if (t.length <= n) return t; const c = t.slice(0, n), sp = c.lastIndexOf(' '); return (sp >= n / 2 && !/\s/.test(t[n]) ? c.slice(0, sp) : c).replace(/[\s,·]+$/, ''); };
// one emoji, whole (never half of a pair or of a joined emoji)
const icon = (s, d) => { const t = String(s ?? '').trim(); if (!t) return d; try { const g = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)][0]?.segment; if (g) return g; } catch (e) { /* older engine */ } return Array.from(t)[0] ?? d; };
const num = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(a, Math.min(b, Math.round(n))) : d; };
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);

// a name as the code compares it: case, spaces, marks and an English plural do not matter («Reed Crabs» = «reed crab»)
const sing = (w) => w.replace(/(?:ves)$/, 'f').replace(/(?:ies)$/, 'y').replace(/(?:ches|shes|xes|ses)$/, (x) => x.slice(0, -2)).replace(/(?<![su])s$/, '');
export const normName = (t) => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).map(sing).join('');
export const sameName = (a, b) => { const x = normName(a), y = normName(b); return !!x && x === y; };
// the entry of `items` (objects with .name) a written name means: the same name, else one holding the other
export function findNamed(items, name) {
    const t = normName(name);
    if (!t) return null;
    return items.find((x) => normName(x.name) === t) ?? items.find((x) => { const n = normName(x.name); return n.length >= 2 && (t.includes(n) || n.includes(t)); }) ?? null;
}

export const SECTIONS = ['money', 'jobs', 'classes', 'skills', 'materials', 'recipes', 'crops', 'animals', 'foes', 'threat', 'gear', 'utilities', 'season'];

// ── the plain lists (any world) ──
export const FALLBACK = {
    money: { unit: '', pay: 0 },
    jobs: [
        { name: '장사', icon: '🛍', titles: ['심부름꾼', '점원', '숙련 점원', '가게 지기', '부점장', '점장', '상단 관리인', '큰손 상인', '상회 대표', '전설의 상인'] },
        { name: '요리', icon: '🍳', titles: ['설거지 담당', '주방 보조', '조리사', '부주방장 견습', '부주방장', '주방장', '수석 요리사', '이름난 요리사', '요리 명인', '전설의 요리사'] },
        { name: '학문', icon: '📚', titles: ['수습생', '조수', '연구원', '선임 연구원', '강사', '교수', '학장', '석학', '대학자', '전설의 학자'] },
        { name: '예술', icon: '🎨', titles: ['견습생', '거리 예술가', '작가', '전시 작가', '이름난 작가', '거장 제자', '거장', '대가', '살아 있는 전설', '불멸의 예술가'] },
        { name: '치안', icon: '🛡', titles: ['경비', '순찰', '고참 순찰', '조장', '대장', '부지휘관', '지휘관', '총지휘관', '수호자', '전설의 수호자'] },
        { name: '돌봄', icon: '🩺', titles: ['잔심부름', '조수', '돌봄이', '선임 돌봄이', '치료사', '수석 치료사', '원장 대리', '원장', '명의', '전설의 치유자'] },
    ],
    classes: [
        { name: '전사', icon: '🗡', main: 'STR', skills: [{ name: '강타', lv: 1, mp: 3 }, { name: '도발', lv: 3, mp: 4 }, { name: '회전베기', lv: 6, mp: 8 }, { name: '불굴', lv: 10, mp: 12 }] },
        { name: '마법사', icon: '🔮', main: 'INT', skills: [{ name: '불꽃', lv: 1, mp: 4 }, { name: '얼음창', lv: 3, mp: 6 }, { name: '번개', lv: 6, mp: 10 }, { name: '별비', lv: 10, mp: 20 }] },
        { name: '도적', icon: '🗝', main: 'DEX', skills: [{ name: '급소 찌르기', lv: 1, mp: 3 }, { name: '숨기', lv: 3, mp: 5 }, { name: '독 바르기', lv: 6, mp: 6 }, { name: '그림자 일격', lv: 10, mp: 14 }] },
        { name: '사제', icon: '✨', main: 'INT', skills: [{ name: '치유', lv: 1, mp: 4 }, { name: '축복', lv: 3, mp: 6 }, { name: '정화', lv: 6, mp: 8 }, { name: '되살림', lv: 10, mp: 30 }] },
    ],
    skills: [],
    materials: [
        { name: '나뭇가지', icon: '🪵', kind: 'wood', where: '숲 바닥' }, { name: '통나무', icon: '🪵', kind: 'wood', where: '나무를 베면' },
        { name: '돌', icon: '🪨', kind: 'stone', where: '바위 · 강가' }, { name: '부싯돌', icon: '🪨', kind: 'stone', where: '자갈밭' },
        { name: '풀줄기', icon: '🌿', kind: 'fiber', where: '풀밭' }, { name: '흙', icon: '🟫', kind: 'soil', where: '어디든' },
        { name: '열매', icon: '🍓', kind: 'food', where: '덤불' }, { name: '물', icon: '💧', kind: 'water', where: '샘 · 강' },
        { name: '광석', icon: '⛓', kind: 'ore', where: '동굴' },
    ],
    recipes: [
        { name: '돌도끼', icon: '🪓', kind: 'tool', needs: { '나뭇가지': 2, '돌': 2, '풀줄기': 2 }, boosts: ['통나무'] },
        { name: '모닥불', icon: '🔥', kind: 'spot', spot: 'fire', needs: { '나뭇가지': 5, '돌': 4 } },
        { name: '물통', icon: '🫙', kind: 'tool', needs: { '흙': 4 }, boosts: ['물'] },
        { name: '움막', icon: '🛖', kind: 'spot', spot: 'roof', needs: { '통나무': 6, '풀줄기': 8 } },
        { name: '돌곡괭이', icon: '⛏', kind: 'tool', needs: { '나뭇가지': 2, '부싯돌': 3, '풀줄기': 2 }, boosts: ['돌', '부싯돌', '광석'] },
        { name: '작업대', icon: '🪚', kind: 'spot', spot: 'bench', needs: { '통나무': 8, '돌': 4 } },
        { name: '텃밭', icon: '🌱', kind: 'spot', spot: 'field', needs: { '흙': 6, '나뭇가지': 4 } },
        { name: '울타리 우리', icon: '🚧', kind: 'spot', spot: 'pen', needs: { '통나무': 10 } },
        { name: '구운 열매', icon: '🍢', kind: 'food', needs: { '열매': 3 }, at: 'fire' },
    ],
    crops: [
        { name: '감자', icon: '🥔', days: 6, regrow: 0 }, { name: '콩', icon: '🫘', days: 8, regrow: 3 }, { name: '밀', icon: '🌾', days: 4, regrow: 0 },
        { name: '호박', icon: '🎃', days: 12, regrow: 0 }, { name: '토마토', icon: '🍅', days: 10, regrow: 4 }, { name: '약초', icon: '🌿', days: 5, regrow: 0 },
    ],
    animals: [{ name: '닭', icon: '🐔', product: '달걀', every: 1 }, { name: '염소', icon: '🐐', product: '젖', every: 2 }, { name: '양', icon: '🐑', product: '털', every: 3 }],
    foes: [
        { name: '들쥐', icon: '🐀', lv: 1, exp: 4, drop: '꼬리' }, { name: '들개', icon: '🐺', lv: 3, exp: 12, drop: '가죽' },
        { name: '산적', icon: '🗡', lv: 5, exp: 22, drop: '녹슨 칼' }, { name: '거대 거미', icon: '🕷', lv: 10, exp: 70, drop: '거미줄' },
        { name: '돌 거인', icon: '🗿', lv: 18, exp: 180, drop: '빛나는 돌' },
    ],
    threat: { name: '감염자', words: ['감염자', 'infected'], infects: true, infection: '감염', symptoms: 'chills, fever, a grey tinge' },
    gear: [
        { slot: 'weapon', words: ['칼', '검', '창', '활', '도끼', '몽둥이', '지팡이', 'sword', 'knife', 'axe', 'bow', 'spear', 'club', 'staff'] },
        { slot: 'armor', words: ['갑옷', '방패', '투구', '외투', '조끼', 'armor', 'shield', 'helmet', 'coat', 'vest'] },
        { slot: 'trinket', words: ['반지', '목걸이', '부적', '귀걸이', 'ring', 'amulet', 'charm', 'earring'] },
        { slot: 'tool', words: ['손전등', '망치', '밧줄', '곡괭이', '낚싯대', 'flashlight', 'hammer', 'rope', 'pickaxe', 'rod'] },
    ],
    utilities: { modern: true, water: true, power: true },
    season: '',
};

// ── what the model is asked: one small JSON part per section ──
const ASK = {
    money: '"money":{"unit":"the money word of this world","pay":what the lowest work pays for one hour, a plain number in that money}',
    jobs: '"jobs":[{"name":"a line of everyday work that exists here","icon":"one emoji","titles":["10 job titles, lowest to highest"]}] (6 of them)',
    classes: '"classes":[{"name":"an adventuring class or path here","icon":"one emoji","main":"STR|DEX|INT|VIT","skills":[{"name":"skill","lv":1,"mp":3}]}] (4-6, four skills each at levels 1, 3, 6, 10)',
    skills: '"skills":[{"name":"a skill special to this world","icon":"one emoji","words":["4-8 short words or word stems for doing it — in the story\'s language AND in English (e.g. \"수리\", \"repair\", \"tinker\")"]}] (0-4)',
    materials: '"materials":[{"name":"a raw material one can gather here","icon":"one emoji","kind":"wood|stone|fiber|soil|food|water|ore|special","where":"short"}] (10-14)',
    recipes: '"recipes":[{"name":"a thing one can make from those materials","icon":"one emoji","kind":"tool|spot|food|item","spot":"fire|roof|field|pen|bench (only when kind is spot)","needs":{"material":count},"at":"fire|bench or empty","boosts":["materials this tool gathers more of"]}] (12-16; early ones from raw materials only)',
    crops: '"crops":[{"name":"a crop that grows here","icon":"one emoji","days":days to grow,"regrow":days to grow again or 0}] (5-8)',
    animals: '"animals":[{"name":"an animal one can keep","icon":"one emoji","product":"what it gives","every":days}] (2-4)',
    foes: '"foes":[{"name":"a monster or foe of this world","icon":"one emoji","lv":level 1-40,"exp":experience,"drop":"what it drops"}] (10-14, weak to strong)',
    threat: '"threat":{"name":"what endangers people here (a plague, monsters, machines, war …)","words":["4-8 words the story uses for them"],"infects":true or false,"infection":"what a wound from them causes, or empty","symptoms":"in English, short","hours":story hours from such a wound to turning, or 0}',
    gear: '"gear":[{"slot":"weapon|armor|trinket|tool","words":["4-10 words for such things in this world"]}]',
    utilities: '"utilities":{"modern":true if this world had running water and power at all,"water":true if water runs NOW in the story,"power":true if power works NOW}',
    season: '"season":"spring|summer|autumn|winter, or empty"',
};
// the sections the switched-on apps ask for (an app's `world`), in a steady order
export const wanted = (apps = []) => SECTIONS.filter((s) => apps.some((a) => Array.isArray(a?.world) && a.world.includes(s)));

export function worldPrompt(sections, card, story) {
    const parts = sections.filter((s) => ASK[s]);
    if (!parts.length) return '';
    return `Read this roleplay's world and fill a list for a game layer that runs on top of it. Use the story's own language for names. Keep names short (1-3 words). Stay true to the world: nothing that would not exist there.
Character card / world notes:
"""${String(card ?? '').slice(0, 1800)}"""
Recent story:
"""${String(story ?? '').slice(-2200)}"""
Answer with ONE JSON object only, with exactly these parts:
{${parts.map((s) => ASK[s]).join(',\n')}}`;
}

// ── the answer: each part cleaned; a part missing or too thin is left out (the plain list stays for it) ──
export function parseWorld(sections, text) {
    const t = String(text ?? ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
    const out = {};
    for (const s of sections) { const v = cleanPart(s, o?.[s]); if (v != null) out[s] = v; }
    return Object.keys(out).length ? out : null;
}
export function cleanPart(s, v) {
    if (v == null) return null;
    const F = FALLBACK[s];
    switch (s) {
        case 'money': return { unit: clip(v?.unit, 8), pay: num(v?.pay, 0, 1e7, 0) };
        case 'jobs': {
            const j = list(v, 8).map((c) => ({ name: clip(c?.name, 16), icon: icon(c?.icon, '💼'), titles: list(c?.titles, 10).map((x) => clip(x, 18)).filter(Boolean) })).filter((c) => c.name && c.titles.length >= 5);
            for (const c of j) while (c.titles.length < 10) c.titles.push(`${c.titles.at(-1)} ${c.titles.length - 8}`);
            return j.length >= 3 ? j : null;
        }
        case 'classes': {
            const c = list(v, 6).map((x) => ({ name: clip(x?.name, 12), icon: icon(x?.icon, '⚔'), main: ['STR', 'DEX', 'INT', 'VIT'].includes(x?.main) ? x.main : 'STR', skills: list(x?.skills, 6).map((k) => ({ name: clip(k?.name, 14), lv: num(k?.lv, 1, 50, 1), mp: num(k?.mp, 0, 99, 5) })).filter((k) => k.name) })).filter((x) => x.name && x.skills.length);
            return c.length >= 2 ? c : null;
        }
        case 'skills': return list(v, 4).map((k) => ({ name: clip(k?.name, 12), icon: icon(k?.icon, '✨'), words: list(k?.words, 10).map((w) => clip(w, 16)).filter(Boolean) })).filter((k) => k.name);
        case 'materials': { const m = list(v, 16).map((r) => ({ name: clip(r?.name, 14), icon: icon(r?.icon, '📦'), kind: clip(r?.kind, 8) || 'special', where: clip(r?.where, 20) })).filter((r) => r.name); return m.length >= 5 ? m : null; }
        case 'recipes': {
            const r = list(v, 18).map((x) => ({ name: clip(x?.name, 14), icon: icon(x?.icon, '🔨'), kind: ['tool', 'spot', 'food', 'item'].includes(x?.kind) ? x.kind : x?.kind === 'building' ? 'spot' : 'item', ...(['fire', 'roof', 'field', 'pen', 'bench'].includes(x?.spot) ? { spot: x.spot } : {}), at: ['fire', 'bench'].includes(x?.at) ? x.at : '', needs: Object.fromEntries(Object.entries(x?.needs ?? {}).map(([k, n]) => [clip(k, 14), num(n, 1, 99, 1)]).slice(0, 4)), boosts: list(x?.boosts, 4).map((b) => clip(b, 14)).filter(Boolean) })).filter((x) => x.name && Object.keys(x.needs).length);
            for (const x of r) if (x.kind === 'spot' && !x.spot) x.spot = 'roof';
            return r.length >= 5 ? r : null;
        }
        case 'crops': { const c = list(v, 10).map((x) => ({ name: clip(x?.name, 12), icon: icon(x?.icon, '🌱'), days: num(x?.days, 1, 40, 6), regrow: num(x?.regrow, 0, 20, 0) })).filter((x) => x.name); return c.length ? c : null; }
        case 'animals': { const a = list(v, 5).map((x) => ({ name: clip(x?.name, 10), icon: icon(x?.icon, '🐾'), product: clip(x?.product, 12) || '산물', every: num(x?.every, 1, 7, 1) })).filter((x) => x.name); return a.length ? a : null; }
        case 'foes': { const f = list(v, 16).map((m) => ({ name: clip(m?.name, 14), icon: icon(m?.icon, '👾'), lv: num(m?.lv, 1, 99, 1), exp: num(m?.exp, 1, 99999, 10), drop: clip(m?.drop, 14) })).filter((m) => m.name).sort((x, y) => x.lv - y.lv); return f.length >= 4 ? f : null; }
        case 'threat': {
            const name = clip(v?.name, 14) || F.name;
            // only words: a phrase the model added («물리면 · 소리») is not a name of the threat
            const words = [...new Set([...list(v?.words, 10).map((w) => clip(w, 16)).filter((w) => w && w.split(/\s+/).length <= 2), name])];
            return { name, words, infects: v?.infects !== false, infection: clip(v?.infection, 24) || (v?.infects === false ? '' : '감염'), symptoms: clip(v?.symptoms, 120) || (v?.infects === false ? '' : F.symptoms), hours: num(v?.hours, 0, 24 * 60, 0) };
        }
        case 'gear': { const g = list(v, 4).filter((x) => ['weapon', 'armor', 'trinket', 'tool'].includes(x?.slot)).map((x) => ({ slot: x.slot, words: list(x?.words, 12).map((w) => clip(w, 14)).filter(Boolean) })).filter((x) => x.words.length); return g.length ? g : null; }
        case 'utilities': { const modern = v?.modern !== false; return { modern, water: modern && v?.water !== false, power: modern && v?.power !== false }; }
        case 'season': return ['spring', 'summer', 'autumn', 'winter'].includes(v) ? v : '';
        default: return null;
    }
}

// store: this chat's data. -> the part in use: what was read for this chat, else the plain one
export const worldOf = (store, s) => store?.world?.read?.[s] ?? FALLBACK[s];
export const isRead = (store, s) => store?.world?.read?.[s] != null;
// what was read, laid over what was read before (a second reading for a newly switched-on app keeps the rest)
export function keep(store, got) {
    if (!store || !got) return false;
    store.world = { at: Date.now(), read: { ...(store.world?.read ?? {}), ...got } };
    return true;
}

// The names the reader should use (so a line it writes meets the list: a foe, a material, a job, a skill).
// -> one rule line, or '' (nothing read for those parts)
export function nameRule(store, sections) {
    const take = { jobs: (v) => v.map((x) => x.name), classes: (v) => v.map((x) => x.name), skills: (v) => v.map((x) => x.name), materials: (v) => v.map((x) => x.name), recipes: (v) => v.map((x) => x.name), crops: (v) => v.map((x) => x.name), animals: (v) => v.map((x) => x.name), foes: (v) => v.map((x) => x.name), threat: (v) => v.words?.slice(0, 4) ?? [] };
    const label = { jobs: 'work', classes: 'classes', skills: 'skills', materials: 'materials', recipes: 'things made', crops: 'crops', animals: 'animals', foes: 'foes', threat: 'the threat' };
    const bits = [];
    let left = 40;
    for (const s of sections) {
        if (!take[s] || !isRead(store, s) || left <= 0) continue;
        const names = take[s](worldOf(store, s)).filter(Boolean).slice(0, left);
        if (names.length) { bits.push(`${label[s]}: ${names.join(', ')}`); left -= names.length; }
    }
    return bits.length ? `This world's own names — write them exactly so when the text means them (never translate them to English): ${bits.join('; ')}.` : '';
}

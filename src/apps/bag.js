// 🎒 가방 (4.24): what the user's character carries, as its own app. Until 4.23 the wallet counted money AND things;
// now 💰 지갑 is money only and this app owns the 「got · lost」 lines (old records fold here by themselves: a line
// belongs to whichever app asks for its key). Its screen is the inventory grid of src/ui/bag.js. No model call of its own.
import { clip } from '../core/text.js';
import { normName } from '../core/world.js';
import { modsIn } from '../core/traitlist.js';
import { esc } from '../ui/kit.js';
import * as BAG from '../ui/bag.js';

// "brass key ×2 | from Mara" -> { name, n, from, kg }
// 5.0: Korean counters count too («솔방울 2개»), and a weight in brackets is kept per piece («밧줄 (1.5kg)»)
const COUNTER = '개|마리|장|병|줌|자루|권|벌|켤레|알|포기|송이|덩이|묶음|통|봉지|캔';
export function itemOf(v) {
    const [head0, rest] = String(v).split('|').map((x) => x.trim());
    let head = head0, kg = 0;
    const w = head.match(/\s*\(\s*(<?\s*[\d.]+)\s*kg\s*\)\s*$/i);
    if (w) { kg = Math.max(0, Math.min(500, parseFloat(w[1].replace(/[<\s]/g, '')) || 0)); head = head.slice(0, w.index).trim(); }
    // a Latin «x» counts only after a space («key x2»), so «Box 2» or «Xbox 360» stay names; «×» may sit right on the name
    const m = head.match(new RegExp(`^(.*?)(?:\\s+x\\s*(\\d+)|\\s*×\\s*(\\d+)|\\s*\\((\\d+)\\)|\\s+(\\d+)\\s*(?:${COUNTER}))\\s*$`, 'i'));
    const from = (rest ?? '').match(/^(?:from|by|gift from)\s+(.+)$/i)?.[1] ?? '';
    return { name: clip(m ? m[1] : head, 60), n: Math.max(1, Math.min(999, +(m?.[2] ?? m?.[3] ?? m?.[4] ?? m?.[5] ?? 1))), from: clip(from, 40), counted: !!m, kg };
}
// The groups (second generation): gifts and keepsakes · food · clothes · the rest. Words only.
const FOOD = /bread|cake|apple|meat|fish|soup|tea|coffee|wine|ale|beer|milk|cheese|egg|rice|candy|snack|lunch|meal|food|빵|떡|사과|고기|생선|국|차|커피|술|맥주|우유|치즈|달걀|계란|밥|사탕|과자|도시락|음식/i;
const WEAR = /coat|cloak|dress|shirt|scarf|hat|boots|shoes|ring|necklace|earring|gloves|jacket|belt|ribbon|코트|망토|드레스|셔츠|목도리|모자|부츠|신발|반지|목걸이|귀걸이|장갑|재킷|허리띠|리본|옷/i;
export const kindOf = (it) => (it.from ? 'gift' : FOOD.test(it.name) ? 'food' : WEAR.test(it.name) ? 'wear' : 'etc');
// Which thing is meant: the same name first; else a name that holds it as whole words ("ring" is not in "earring"),
// the closest in length. Names without spaces between words (Korean) match as a part.
export function findItem(items, name) {
    const t = String(name).toLowerCase().trim(), low = items.map((x) => x.toLowerCase());
    const exact = low.indexOf(t);
    if (exact >= 0 || !t) return exact;
    // 5.0 the same thing written another way (spaces, an English plural): «쇠 못» = «쇠못», «ropes» = «rope»
    const nt = normName(t), same = items.findIndex((x) => normName(x) === nt);
    if (nt && same >= 0) return same;
    const latin = (s) => /^[\x00-\x7f]+$/.test(s);
    const inside = (a, b) => (latin(a) && latin(b) ? new RegExp(`(^|[^a-z0-9])${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(a) : a.includes(b));
    let best = -1;
    low.forEach((x, i) => { if ((inside(x, t) || inside(t, x)) && (best < 0 || Math.abs(x.length - t.length) < Math.abs(low[best].length - t.length))) best = i; });
    return best;
}
const label = (S, x) => `${x}${(S.qty?.[x.toLowerCase()] ?? 1) > 1 ? ` ×${S.qty[x.toLowerCase()]}` : ''}`;
export const listOf = (S, n = 15) => (S?.items ?? []).slice(-n).map((x) => label(S, x)).join(', ');

// 5.0 짐 · 상함: a weight per piece (the story's, or a guess by kind), how much one can carry, fresh food going bad
const GUESS = { food: 0.3, wear: 0.6, gift: 0.2, etc: 0.5 };
export const kgOf = (S, x) => { const key = x.toLowerCase(); return (S.kg?.[key] ?? GUESS[kindOf({ name: x, from: S.gift?.[key] })] ?? 0.5) * (S.qty?.[key] ?? 1); };
export const load = (S) => Math.round((S?.items ?? []).reduce((a, x) => a + kgOf(S, x), 0) * 10) / 10;
export const carryMax = (env) => { let n = Number(env?.cfg?.cap) || 20; try { n += modsIn(env).carry + Number(env?.peek?.('gear')?.carry ?? 0); } catch (e) { /* plain */ } return Math.max(1, n); };
const FRESH = /meat|fish|milk|egg|cream|berry|berries|fruit|salad|sandwich|고기|생선|우유|달걀|계란|크림|열매|딸기|과일|샐러드|샌드위치|회\b|두부|나물/i;
const SPOIL_H = 48;
const MADE = /\|\s*made\s*$/i;
function paired(S, i, k, name, made) {
    if (S._pr?.i !== i) S._pr = { i, m: {}, r: {} };
    const key = `${k}:${normName(name)}`, mine = made ? S._pr.m : S._pr.r, other = made ? S._pr.r : S._pr.m;
    if (other[key] > 0) { other[key]--; return true; }
    mine[key] = (mine[key] ?? 0) + 1;
    return false;
}
const JUMP = /\+\s*(?:\d+|\?)\s*(?:d|w|mo|y)/i;
const hoursIn = (v) => { const t = String(v).toLowerCase(), g = (re) => { const m = t.match(re); return m ? +m[1] : 0; }; return g(/\+\s*(\d+)\s*w/) * 168 + g(/\+\s*(\d+)\s*d/) * 24 + g(/\+\s*(\d+)\s*h/) + g(/\+\s*(\d+)\s*m(?:in)?\b/) / 60; };
// kept cold: switched on by hand, or a 🏠 거처 with a fridge and power (heard from its own lines while adding up;
// power starts as 🌍 says it is now)
const cold = (S, env) => env?.cfg?.cold === true || (!!S.fridge && S.power !== false);
const fmtKg = (n) => (n < 0.1 ? '<0.1' : String(Math.round(n * 10) / 10));

export default {
    api: 2,
    id: 'bag',
    personal: true,   // 5.0 👥 누구 상태: one for each person followed
    name: '인벤토리',
    icon: '🎒',
    color: '#c08552',
    cost: 'low',
    desc: '가진 물건을 코드가 세어서, 잃은 물건이 다시 나오거나 없는 물건을 꺼내 쓰지 않게 해요. 무게 · 들 수 있는 양 · 상하는 음식도.',
    keys: [
        { id: 'got', line: 'got: thing kept (×2 for several; | from Name if given; (1.5kg) if the text gives its weight)' },
        { id: 'lost', line: 'lost: thing used up, eaten, given, sold, broken or taken (×2 for several)' },
    ],
    watch: ['time', 'home'],
    rules: (env) => [`got and lost are only about ${env.user || 'the user character'}'s own belongings${env.who?.others?.length ? ` (or, starting with the name and >, ${env.who.others.join(', ')}'s)` : ''}, not money. One line per thing; a thing named again is the same thing. Things gathered, picked, chopped, caught, dug up or found and kept are got too (materials count).`],
    // a list of names (other apps read it so); counts, givers, weights and ages sit beside it
    start: (env) => ({ items: [...(env.store.startItems ?? env.peekStore?.('wallet')?.startItems ?? [])], qty: {}, gift: {}, kg: {}, age: {}, bad: {}, clock: 0, power: (() => { try { return env.world?.('utilities')?.power !== false; } catch (e) { return true; } })() }),
    check: ({ v }) => String(v).length <= 80,
    reduce(S, { k, v, i, derived, hand }, env) {
        // 5.1.1 a thing made (🔨 «| made») and the reader's own got/lost for that same making in the same reply: once
        if ((k === 'got' || k === 'lost') && !hand && (!derived || MADE.test(v)) && paired(S, i, k, itemOf(v).name, !!derived)) return;
        S.kg ??= {}; S.age ??= {}; S.bad ??= {}; S.clock ??= 0;
        if (k === 'time') {
            if (JUMP.test(String(v))) S.clock += 24 * 7; else S.clock += Math.min(hoursIn(v), 72);
            if (!cold(S, env)) for (const x of S.items) { const key = x.toLowerCase(); if (S.age[key] != null && !S.bad[key] && S.clock - S.age[key] >= SPOIL_H) S.bad[key] = true; }
            return;
        }
        if (k === 'home') {
            const t = String(v).toLowerCase();
            if (/fridge|cooler|냉장고|아이스박스/.test(t)) S.fridge = true;
            const p = t.match(/^(?:power|전기)\s*(on|off|들어옴|끊김)/); if (p) S.power = /on|들어옴/.test(p[1]);
            return;
        }
        if (k === 'got') {
            const it = itemOf(v), at = findItem(S.items, it.name), have = at >= 0 && normName(S.items[at]) === normName(it.name) ? S.items[at] : null, key = (have ?? it.name).toLowerCase();
            // the same thing named again is the same thing (a reader often repeats it); only an explicit count adds more
            if (have) { if (it.counted) S.qty[key] = (S.qty[key] ?? 1) + it.n; }
            else { S.items.push(it.name); if (it.n > 1) S.qty[key] = it.n; }
            if (it.from) S.gift[key] = it.from;
            if (it.kg) S.kg[key] = it.kg;
            if (FRESH.test(it.name)) { S.age[key] = S.clock; delete S.bad[key]; }
            if (S.items.length > 60) { const gone = String(S.items.shift()).toLowerCase(); for (const m of ['qty', 'gift', 'kg', 'age', 'bad']) delete S[m][gone]; }   // (its count goes with it)
        } else if (k === 'lost') {
            const it = itemOf(v), at = findItem(S.items, it.name);
            if (at < 0) return;
            const key = S.items[at].toLowerCase(), left = (S.qty[key] ?? 1) - it.n;
            if (left > 0) S.qty[key] = left; else { S.items.splice(at, 1); for (const m of ['qty', 'gift', 'kg', 'age', 'bad']) delete S[m]?.[key]; }
        }
    },
    stateLines: (S) => [`belongings: ${S.items.length ? listOf(S, 60) : '(none recorded)'}`],
    note(S, env) {
        const who = env.user || 'The user character', out = [];
        if (S.items.length) out.push(`${who} carries: ${listOf(S)}. Nothing else is carried.`);
        const bad = S.items.filter((x) => S.bad?.[x.toLowerCase()]);
        if (bad.length) out.push(`Gone bad (smell, mould; eating it makes one sick): ${bad.join(', ')}.`);
        if (env.cfg?.weight !== false && load(S) > carryMax(env)) out.push(`${who} carries too much (${fmtKg(load(S))}kg): slow, out of breath, cannot run.`);
        return { state: out, now: [] };
    },
    hud: (S, env) => (S.items.length ? [`🎒 ${S.items.length}${env?.cfg?.weight !== false && load(S) > carryMax(env) ? ' ⚠' : ''}`] : []),
    chip: ({ k, v }) => (k === 'got' ? `🎒 +${itemOf(v).name}` : k === 'lost' ? `🎒 −${itemOf(v).name}` : ''),
    widget: (S) => (S.items.length ? `<small>${esc(listOf(S, 6))}</small>` : '<small>비어 있어요</small>'),
    // the inventory grid, the same screen as the panel's 가방 window
    render(el, api) {
        // 5.0 🔨 제작 is off but the bag fills with raw materials: say once, in one line, that it could be switched on
        let raw = 0;
        try { const mats = api.env.world('materials').map((m) => normName(m.name)); raw = (api.state()?.items ?? []).filter((x) => mats.includes(normName(x))).length; } catch (e) { raw = 0; }
        const tip = raw >= 3 && !api.isOn?.('craft') && !api.cfg.noCraftTip ? `<p class="mb4-hint">🔨 재료를 모으고 있네요. 자급자족 이야기라면 <button class="mb4-btn ghost sm" data-crafttip="go">제작 켜러 가기</button> <button class="mb4-btn ghost sm" data-crafttip="no">괜찮아요</button></p>` : '';
        if (tip) { el.innerHTML = `${tip}<div></div>`; el.querySelector('[data-crafttip="go"]').addEventListener('click', () => api.go('market')); el.querySelector('[data-crafttip="no"]').addEventListener('click', () => { api.cfg.noCraftTip = true; api.save(); api.redraw(); }); el = el.lastElementChild; }
        BAG.draw(el, { hasChat: true, on: true, state: () => api.state(), fix: (k, v) => api.fix(k, v), toast: (t) => api.toast(t), redraw: () => api.redraw(), weight: api.env.cfg?.weight !== false ? { now: load(api.state() ?? {}), max: carryMax(api.env), fmt: fmtKg } : null });
    },
};

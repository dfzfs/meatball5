// 🛡 장비: slots (weapon · armor · trinket · tool) hold things from 🎒 인벤토리. What fits a slot is listed first
// (by this world's gear words — 🌍 · gear), the rest under 「다른 물건」. A bonus by what a thing is made of, and (if
// the person wants) wear: each fight takes a little, and at zero it breaks. One key («gear»), asked only when the
// reply shows putting something on or taking it off. Hears «fight» for the wear.
import { esc, card, hint, acts, normName, clamp, ico } from './common.js';

export const SLOTS = [['weapon', '무기', '🗡'], ['armor', '방어구', '🛡'], ['trinket', '장신구', '💍'], ['tool', '도구', '🔦']];
const STUFF = [[/mithril|adaman|미스릴|아다만/i, 6], [/steel|강철/i, 4], [/silver|은\b|은빛/i, 4], [/iron|쇠|철/i, 3], [/bronze|청동/i, 2], [/bone|stone|뼈|돌/i, 2], [/leather|가죽/i, 2], [/wood|나무|목검/i, 1]];
export const bonusOf = (name) => { for (const [re, n] of STUFF) if (re.test(name)) return n; return 1; };
// which slot a thing reads as (this world's words first, then the plain ones)
export function slotOf(name, gearWords = []) {
    const t = String(name).toLowerCase();
    for (const g of gearWords) if ((g.words ?? []).some((w) => w && t.includes(String(w).toLowerCase()))) return g.slot;
    return '';
}
// «weapon=iron sword» · «-armor» · «armor=-» -> { slot, thing } (thing '' = taken off)
export function gearLine(v) {
    const t = String(v).split('|')[0].trim(), off = t.match(/^-\s*([a-z]+)/i);
    if (off) return { slot: off[1].toLowerCase(), thing: '' };
    const m = t.match(/^([a-z]+)\s*=\s*(.*)$/i);
    if (!m) return null;
    const slot = m[1].toLowerCase(), thing = m[2].trim().replace(/^-$/, '');
    return SLOTS.some(([s]) => s === slot) ? { slot, thing: thing.slice(0, 40) } : null;
}
const BAG = /backpack|rucksack|배낭|큰 가방/i;

export default {
    api: 2, id: 'gear', name: '장비', icon: '🛡', color: '#6d597a', cost: 'low', personal: true, world: ['gear'],
    desc: '무기 · 방어구 · 장신구 · 도구 칸에 인벤토리 물건을 껴요. 능력치 보너스, 원하면 내구도.',
    keys: [{ id: 'gear', line: 'gear: weapon|armor|trinket|tool=the thing put on or taken in hand / -slot when taken off — the user character only', when: (S, env) => !env?.text || /wield|equip|draw(?:s|n)? (?:a|the|his|her) |put on|strap|don|took off|unequip|sheath|wear|wore|slipped on|pulled on|buckl|휘두|들었|들고|쥐고|쥐었|찼|차고|찬다|착용|입었|입고|입는|벗었|벗고|꼈|끼고|낀다|뺐|걸쳤|걸치|장착/i.test(env.text) }],
    watch: ['fight', 'lost'],
    start: () => ({ on: {}, dur: {}, broke: [], carry: 0 }),
    reduce(S, { k, v, i }, env) {
        if (k === 'gear') { const L = gearLine(v); if (!L) return; if (L.thing) { S.on[L.slot] = L.thing; S.dur[L.slot] = 10; } else { delete S.on[L.slot]; delete S.dur[L.slot]; } S.carry = BAG.test(S.on.tool ?? '') ? 10 : 0; return; }
        if (k === 'lost') { for (const [s, x] of Object.entries(S.on)) if (normName(x) === normName(String(v).split('|')[0])) { delete S.on[s]; delete S.dur[s]; } return; }
        if (k === 'fight' && env?.cfg?.wear) for (const s of ['weapon', 'armor']) if (S.on[s]) { S.dur[s] = (S.dur[s] ?? 10) - 1; if (S.dur[s] <= 0) { S.broke.push({ thing: S.on[s], i }); delete S.on[s]; delete S.dur[s]; return [['lost', `${S.broke.at(-1).thing} | broke`]]; } }
    },
    stateLines: (S) => { const L = Object.entries(S.on ?? {}); return L.length ? [`equipped: ${L.map(([s, x]) => `${s}=${x}`).join(', ')}`] : []; },
    note(S, env) {
        const L = Object.entries(S.on ?? {}), who = env.user || 'The user character';
        const out = L.length ? [`${who} has ${L.map(([s, x]) => `${x} (${s})`).join(', ')} at hand.`] : [];
        const now = (S.broke ?? []).filter((b) => b.i === env.last).map((b) => `${who}'s ${b.thing} breaks in this fight.`);
        return out.length || now.length ? { state: out, now } : null;
    },
    hud: (S) => (S.on?.weapon ? [`🗡 ${S.on.weapon}`] : []),
    chip: ({ k, v }) => { if (k !== 'gear') return ''; const L = gearLine(v); return L ? `🛡 ${L.thing || '벗음'}` : ''; },
    render(el, api) {
        const S = api.state() ?? { on: {}, dur: {} }, env = api.env, cfg = api.cfg;
        let words = []; try { words = env.world('gear'); } catch (e) { words = []; }
        const bag = api.env.peek?.('bag')?.items ?? [];
        const atk = bonusOf(S.on.weapon ?? '') * (S.on.weapon ? 1 : 0), def = bonusOf(S.on.armor ?? '') * (S.on.armor ? 1 : 0);
        const pick = (slot) => { const fit = bag.filter((x) => slotOf(x, words) === slot), rest = bag.filter((x) => slotOf(x, words) !== slot && !Object.values(S.on).includes(x)); return `<select class="mb4-input" data-act="put" data-slot="${slot}"><option value="">${S.on[slot] ? '— 벗기' : '— 고르기'}</option>${fit.length ? `<optgroup label="이 칸에 맞는 것">${fit.map((x) => `<option ${S.on[slot] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : ''}${rest.length ? `<optgroup label="다른 물건">${rest.map((x) => `<option>${esc(x)}</option>`).join('')}</optgroup>` : ''}</select>`; };
        el.innerHTML = `${card('장비', SLOTS.map(([s, n, ic]) => `<div class="mb4-row"><span class="mb4-row-k">${ic} ${n}${S.on[s] ? ` ${ico(S.on[s], 16)}<b>${esc(S.on[s])}</b>${cfg.wear ? ` <small>내구 ${S.dur[s] ?? 10}/10</small>` : ''}` : ''}</span><span class="mb4-row-v">${pick(s)}</span></div>`).join(''))}
        ${card('', `<div class="mb4-row"><span class="mb4-row-k">공격 보너스</span><span class="mb4-row-v">+${atk}</span></div><div class="mb4-row"><span class="mb4-row-k">방어 보너스</span><span class="mb4-row-v">+${def}</span></div>
            <label class="mb4-sw"><span><b>내구도</b><small>싸울 때마다 조금씩 닳고, 0이 되면 부서져요</small></span><input type="checkbox" data-act="wear" ${cfg.wear ? 'checked' : ''}></label>`)}
        ${bag.length ? '' : hint('🎒 인벤토리에 물건이 생기면 여기서 낄 수 있어요.')}`;
        el.querySelectorAll('select[data-slot]').forEach((s) => s.addEventListener('change', () => { api.fix('gear', s.value ? `${s.dataset.slot}=${s.value}` : `-${s.dataset.slot}`); }));
        acts(el, { wear: (v, b) => { cfg.wear = b.checked; api.save(); api.redraw(); } });
    },
};

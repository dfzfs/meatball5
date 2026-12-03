// 🔨 제작 — for a self-sufficient story only (the person switches it on). Make things from what 🎒 holds: the
// materials really go down (as many as there are), a tool already owned is not made again, and a tool brings more of
// the material it is for. Spots (fire · roof · field · pen · bench) go to 🏠 거처. A field is needed to plant, crops
// grow only on a night after watering (or rain), a pen is needed for animals. Lists from 🌍 (materials · recipes ·
// crops · animals); a crop not on the list is planted anyway. Keys «make» · «farm»; hears «got» · «did» · «time» · «weather».
import { esc, card, hint, acts, findNamed, normName, advance, ico } from './common.js';

// 5.1.1 every way the text says a thing was made (만든다 · 꼬아 · 깎아 too — 「만들」 alone missed 「만든다」)
const MAKE = /made|make|built|build|craft|carv|wove|weav|forg|assembl|plait|braid|knapp|sharpen|whittl|lash|fashion|만들|만드|만든|만듦|지었|짓|엮|깎|조립|꼬아|꼬았|꼬는|다듬|벼리/i;
const RAIN = /rain|storm|drizzle|shower|비|소나기|폭우|장마/i;
const TILL = /till|plough|plow|dug (?:a|the) (?:field|bed|garden)|밭을? (?:갈|일구|만들)|텃밭을? (?:만들|일구)/i;
// «planted 감자 ×4» · «watered» · «harvested 감자» · «got an animal: 닭» · «collected 달걀»
export function farmLine(v) {
    const t = String(v).split('|')[0].trim();
    let m;
    // «planted X ×2 and watered» in one line: the planting, and the water as well
    const t2 = t.replace(/\s*(?:,|\band\b|그리고|고)?\s*(?:물을?\s*줬다?|물\s*줌|watered(?:\s+(?:it|them))?)\s*$/i, '').trim();
    if ((m = t2.match(/^(?:planted|sowed|심었다?|심음)\s*[:：]?\s*(.+?)(?:\s*(?:×|x)\s*(\d+)|\s+(\d+)\s*(?:개|포기|알)?)?$/i))) return { kind: 'plant', what: m[1].trim(), n: +(m[2] ?? m[3] ?? 1), water: t2 !== t };
    if (/^(?:watered|물을? 줬|물 줌|매일 물|날마다 물)/i.test(t)) return { kind: 'water', daily: /daily|every ?day|each day|매일|날마다/i.test(t) };
    if ((m = t.match(/^(?:harvested|수확)\s*[:：]?\s*(.*)$/i))) return { kind: 'harvest', what: m[1].trim() };
    if ((m = t.match(/^(?:got an animal|animal|들였|가축)\s*[:：]?\s*(.+)$/i))) return { kind: 'animal', what: m[1].trim() };
    if ((m = t.match(/^(?:collected|거뒀|모았)\s*[:：]?\s*(.+)$/i))) return { kind: 'collect', what: m[1].trim() };
    return null;
}
const W = (env, s) => { try { return env.world(s) ?? []; } catch (e) { return []; } };
// can it be made from what is held? -> { ok, short: [[material, missing]] }
export function canMake(r, items, qty) {
    const short = [];
    for (const [m, n] of Object.entries(r.needs ?? {})) { const have = items.find((x) => normName(x) === normName(m)); const h = have ? (qty?.[have.toLowerCase()] ?? 1) : 0; if (h < n) short.push([m, n - h]); }
    return { ok: !short.length, short };
}

const APP = {
    api: 2, id: 'craft', name: '제작', icon: '🔨', color: '#8d6e63', cost: 'low', personal: true, world: ['materials', 'recipes', 'crops', 'animals'],
    desc: '자급자족일 때만 켜요. 인벤토리 재료를 실제로 줄여 만들고, 밭에 심고, 가축을 길러요.',
    keys: [
        { id: 'make', line: 'make: one thing the user character made or built — "a stone axe", "a shelter" (a companion making it for the two of them: add | by Name)', when: (S, env) => !env?.text || MAKE.test(env.text) },
        { id: 'farm', line: 'farm: planted potato ×4 · watered (watered daily, when days pass with watering every day) · harvested potato · got an animal: hen · collected eggs', when: (S, env) => !env?.text || /plant|sow|water|harvest|crop|field|seed|hen|goat|sheep|pen|egg|milk|심|씨앗|물을|수확|밭|닭|염소|양|우리|달걀|젖/i.test(env.text) },
    ],
    watch: ['got', 'did', 'time', 'weather'],
    rules: (env) => [`make and farm are what ${env.user || 'the user character'} did with their own hands, or a companion did for the two of them from what they share (then end the make line with | by Name). Use the names from this world's list when they fit.`],
    start: () => ({ tools: [], spots: {}, plots: [], animals: [], wet: false, clock: 8, log: [] }),
    reduce(S, { k, v, i, derived, hand }, env) {
        const log = (t) => { S.log.push({ t, i }); if (S.log.length > 12) S.log.shift(); };
        const t = String(v);
        if (k === 'weather') { if (RAIN.test(t)) S.wet = true; return; }
        if (k === 'did') { if (TILL.test(t) && !S.spots.field) { S.spots.field = 1; log('밭을 일굼'); return [['home', 'built: field']]; } return; }
        if (k === 'time') {
            const nights = advance(S, t);
            // crops grow only on a night with water (one watered night counts once)
            // 5.0.1 «watered daily» across a jump of days: every one of those nights counts
            if (nights && S.wet) { const g = S.wet === 'daily' ? nights : 1; for (const p of S.plots) { p.grown = Math.min(p.days, p.grown + g); p.g = i; } S.wet = false; }
            // 5.1.1 the reply that jumps days may tell the planting and the daily watering after its time line: kept to grow them then
            if (nights) S.jump = { i, nights };
            if (nights) for (const a of S.animals) a.ready = Math.min(5, (a.ready ?? 0) + nights);
            return;
        }
        if (k === 'got') {
            // a tool brings more of what it is for: one more, once per line (never for a line this app handed out itself)
            if (derived) return;
            const name = t.split('|')[0].replace(/\s*(?:×|x)\s*\d+\s*$|\s+\d+\s*개\s*$/i, '').trim();
            const tool = W(env, 'recipes').find((r) => r.kind === 'tool' && S.tools.includes(r.name) && (r.boosts ?? []).some((b) => normName(b) === normName(name)));
            return tool ? [['got', `${name} ×1 | ${tool.name}`]] : undefined;
        }
        if (k === 'make') {
            const what = t.split('|')[0].trim(), r = findNamed(W(env, 'recipes'), what);
            if (!r) { log(`만듦 · ${what.slice(0, 14)}`); return [['got', `${what} | made`]]; }
            if (r.kind === 'tool' && S.tools.includes(r.name)) return;   // a tool already owned is not made again
            if (r.at && !S.spots[r.at]) S.miss = { name: r.name, at: r.at, i };
            // the materials go down — as many as there are (🎒 counts what is really there)
            // «| made»: 🎒 pairs these with the reader's own got/lost for the same making in the same reply (counted once)
            const out = Object.entries(r.needs ?? {}).map(([m, n]) => ['lost', `${m} ×${n} | made`]);
            if (r.kind === 'tool') S.tools.push(r.name);
            if (r.kind === 'spot') { S.spots[r.spot] = (S.spots[r.spot] ?? 0) + 1; out.push(['home', `built: ${r.spot}`]); }
            else out.push(['got', `${r.name} | made`]);
            log(`만듦 · ${r.name}`);
            return out;
        }
        if (k === 'farm') {
            // 5.0.1 one line may hold several things, the way the key's own example does («planted X ×6 · watered»)
            const parts = String(t).split('|')[0].split(/\s+·\s+|\s*;\s*/).map((x) => x.trim()).filter(Boolean);
            if (parts.length > 1) {
                const out = [];
                for (const p of parts) { const r = APP.reduce(S, { k, v: p, i }, env); if (Array.isArray(r)) out.push(...r); }
                return out.length ? out : undefined;
            }
            const L = farmLine(t);
            if (!L) return;
            if (L.kind === 'water') {
                S.wet = L.daily ? 'daily' : (S.wet || true);
                // «+4d» came first in this same reply, then «planted … · watered daily»: those days grow them now (a crop
                // planted in this reply went in on the first of those days, so one night less)
                if (L.daily && S.jump?.i === i) for (const p of S.plots) if (p.g !== i) { p.grown = Math.min(p.days, p.grown + Math.max(0, S.jump.nights - (p.i === i ? 1 : 0))); p.g = i; }
                return;
            }
            if (L.kind === 'plant') {
                // 5.0.1 seeds put in the ground in the story make that patch a field (the story already said it grows there)
                let made = null;
                if (!S.spots.field) { S.spots.field = 1; log('밭이 생김 · 심은 자리'); made = [['home', 'built: field']]; }
                const c = findNamed(W(env, 'crops'), L.what);   // a crop not on the list is planted all the same
                S.plots.push({ name: c?.name ?? L.what.slice(0, 14), n: Math.max(1, Math.min(40, L.n)), days: c?.days ?? 6, regrow: c?.regrow ?? 0, grown: 0, at: S.clock ?? 8, i });
                if (S.plots.length > 12) S.plots.shift();
                log(`심음 · ${c?.name ?? L.what}`);
                if (L.water) S.wet = true;   // «심고 물을 줬다» in the same line
                return made ?? undefined;
            }
            if (L.kind === 'harvest') {
                // ripe by watered nights, or — the story is ahead of the count (a jump of days told by the person) — by the days gone since planting
                const ripe = (p) => p.grown >= p.days || (Number.isFinite(p.at) && Math.floor(((S.clock ?? 8) - p.at) / 24) >= p.days);
                const at = S.plots.findIndex((p) => ripe(p) && (!L.what || normName(p.name) === normName(L.what) || findNamed([p], L.what)));
                if (at < 0) return;
                const p = S.plots[at];
                if (p.regrow) p.grown = p.days - p.regrow; else S.plots.splice(at, 1);
                log(`수확 · ${p.name}`);
                return [['got', `${p.name} ×${p.n}`]];
            }
            if (L.kind === 'animal') { if (!S.spots.pen) { S.noPen = i; return; } const a = findNamed(W(env, 'animals'), L.what); S.animals.push({ name: a?.name ?? L.what.slice(0, 10), product: a?.product ?? '산물', every: a?.every ?? 1, ready: 0 }); log(`가축 · ${a?.name ?? L.what}`); return; }
            if (L.kind === 'collect') { const a = S.animals.find((x) => x.ready >= x.every && (normName(x.product) === normName(L.what) || normName(x.name) === normName(L.what))) ?? S.animals.find((x) => x.ready >= x.every); if (!a) return; const n = Math.floor(a.ready / a.every); a.ready = 0; return [['got', `${a.product} ×${n}`]]; }
        }
    },
    stateLines: (S) => [S.tools.length ? `tools made: ${S.tools.join(', ')}` : '', S.plots.length ? `crops: ${S.plots.map((p) => `${p.name} ${p.grown}/${p.days}`).join(', ')}` : ''].filter(Boolean),
    note(S, env) {
        const who = env.user || 'The user character', out = [];
        if (S.tools.length) out.push(`${who} has made: ${S.tools.join(', ')} (owned; not made again).`);
        const ripe = S.plots.filter((p) => p.grown >= p.days);
        if (ripe.length) out.push(`Ready to harvest: ${ripe.map((p) => p.name).join(', ')}.`);
        const now = [];
        if (S.noField === env.last) now.push(`${who} has no field yet: what they plant has nowhere to grow (they could till one first).`);
        if (S.miss?.i === env.last) now.push(`${S.miss.name} needs a ${S.miss.at} to be made properly.`);
        return out.length || now.length ? { state: out, now } : null;
    },
    hud: (S) => { const r = S.plots.filter((p) => p.grown >= p.days).length; return r ? [`🌾 ${r}`] : []; },
    chip: ({ k, v }) => (k === 'make' ? `🔨 ${String(v).split('|')[0].slice(0, 14)}` : k === 'farm' ? `🌱 ${String(v).split('|')[0].slice(0, 14)}` : ''),
    // under the newest reply: what can be made now (a tap makes it), and crops ready
    card(ctx) {
        if (!ctx.last) return '';
        const S = ctx.state(), bag = ctx.env.peek?.('bag');
        if (!S || !bag) return '';
        const can = W(ctx.env, 'recipes').filter((r) => !(r.kind === 'tool' && S.tools.includes(r.name)) && canMake(r, bag.items, bag.qty).ok).slice(0, 4);
        const ripe = S.plots.filter((p) => p.grown >= p.days);
        if (!can.length && !ripe.length) return '';
        return { html: `<div class="mb5-card">🔨 ${can.length ? `만들 수 있어요: ${can.map((r) => `<button class="mb4-btn sm" data-make="${esc(r.name)}">${ico(r.name, 14)}${esc(r.name)}</button>`).join(' ')}` : ''}${ripe.length ? `${can.length ? '<br>' : ''}🌾 거둘 때예요: ${ripe.map((p) => `<button class="mb4-btn sm" data-harvest="${esc(p.name)}">${ico(p.name, 14)}${esc(p.name)}</button>`).join(' ')}` : ''}</div>`,
            bind(el, c) {
                el.querySelectorAll('[data-make]').forEach((b) => b.addEventListener('click', () => { b.disabled = true; if (!c.tap('make', b.dataset.make)) { b.disabled = false; c.toast('가장 새 답에서만 돼요.'); } }));
                el.querySelectorAll('[data-harvest]').forEach((b) => b.addEventListener('click', () => { b.disabled = true; if (!c.tap('farm', `harvested ${b.dataset.harvest}`)) b.disabled = false; }));
            } };
    },
    render(el, api) {
        const S = api.state() ?? { tools: [], spots: {}, plots: [], animals: [] }, env = api.env, bag = env.peek?.('bag') ?? { items: [], qty: {} };
        const R = W(env, 'recipes');
        el.innerHTML = `${card('만들 것', R.map((r) => { const m = canMake(r, bag.items, bag.qty), own = r.kind === 'tool' && S.tools.includes(r.name); return `<div class="mb4-row"><span class="mb4-row-k">${ico(r.name)}${esc(r.name)} <small>${Object.entries(r.needs).map(([x, n]) => `${esc(x)} ${n}`).join(' · ')}${r.at ? ` · ${r.at === 'fire' ? '불' : '작업대'} 옆` : ''}</small></span><span class="mb4-row-v">${own ? '✅ 있음' : m.ok ? `<button class="mb4-btn sm" data-act="make" data-v="${esc(r.name)}">만들기</button>` : `<small>${m.short.map(([x, n]) => `${esc(x)} ${n} 모자람`).join(', ')}</small>`}</span></div>`; }).join(''))}
        ${card('밭', S.spots.field ? (S.plots.length ? S.plots.map((p) => `<div class="mb4-row"><span class="mb4-row-k">${ico(p.name)}${esc(p.name)} ×${p.n}</span><span class="mb4-row-v">${p.grown >= p.days ? '<b>다 자랐어요</b>' : `${p.grown}/${p.days}일`}</span></div>`).join('') + `<small>${S.wet ? '💧 오늘 밤 자라요' : '물을 줘야 밤에 자라요'}</small>` : hint('심은 게 없어요.')) : hint('밭이 없어요. 이야기에서 밭을 일구거나 텃밭을 만들면 생겨요.'))}
        ${S.animals.length ? card('가축', S.animals.map((a) => `<div class="mb4-row"><span class="mb4-row-k">${ico(a.name)}${esc(a.name)}</span><span class="mb4-row-v">${a.ready >= a.every ? `${esc(a.product)} 거둘 수 있어요` : '기다리는 중'}</span></div>`).join('')) : ''}
        ${hint('재료는 🎒 인벤토리에서 실제로 줄어요. 🌍 세계를 읽으면 그 세계의 재료와 만들 것으로 바뀌어요.')}`;
        acts(el, { make: (v) => api.fix('make', v) });
    },
};
export default APP;

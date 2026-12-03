// 🦠 감염 — for a story where a wound from this world's threat (🌍 · threat) spreads something. A bite or scratch from
// it starts a count in story time: a quiet start, then fever, then worse, and at the end the person turns (the world says
// what the infection is and how long it takes). A cure the story names, or a tap on the window, ends it. One key
// («infect»), asked only when the text shows a bite, a scratch or a cure. Hears «time». No call of its own.
import { esc, card, hint, acts, hoursOf } from './common.js';

const WOUND = /bit|bite|scratch|claw|gash|물렸|물림|물리|긁|할퀴|상처|감염|infect|cure|vaccine|antidote|serum|antibiotic|amputat|치료제|해독|백신|항생|혈청|절단/i;
const CURE = /cure|cured|vaccine|antidote|serum|healed|clean|치료|나았|해독|백신|혈청|절단|amputat/i;
const threatOf = (env) => { try { return env?.world?.('threat') ?? null; } catch (e) { return null; } };
// hours from a wound to turning: the world's own, else three days
export const hoursToTurn = (env) => { const t = threatOf(env); return Number(t?.hours) > 0 ? Number(t.hours) : 72; };
// where the count stands: 0 quiet · 1 fever · 2 worse · 3 turned
export function stageOf(S, env) {
    if (!S?.at && S?.at !== 0) return -1;
    const h = (S.clock ?? 0) - S.at, end = hoursToTurn(env);
    return h >= end ? 3 : h >= end * 0.66 ? 2 : h >= end * 0.25 ? 1 : 0;
}
const STAGE = ['잠복', '열', '악화', '변이'];
const left = (S, env) => Math.max(0, hoursToTurn(env) - ((S.clock ?? 0) - S.at));
export const leftText = (h) => (h >= 24 ? `${Math.floor(h / 24)}일 ${Math.round(h % 24)}시간` : `${Math.round(h)}시간`);

export default {
    api: 2, id: 'infect', name: '감염', icon: '🦠', color: '#7f9a65', cost: 'low', personal: true, world: ['threat'],
    desc: '아포칼립스일 때 켜요. 그 세계의 위협에게 물리거나 긁히면 이야기 시간으로 감염이 진행돼요. 치료하면 멈춰요.',
    keys: [{ id: 'infect', line: 'infect: bitten (or scratched) by what — only a wound from this world\'s threat; «cured» when the story cures or stops it', when: (S, env) => !env?.text || WOUND.test(env.text) }],
    rules: (env) => { const t = threatOf(env); return [`infect is only for ${env.user || 'the user character'}${t?.words?.length ? `, and only a wound from ${t.words.slice(0, 6).join(' / ')}` : ''}. A wound from anything else is not infect.`]; },
    watch: ['time'],
    start: () => ({ at: null, clock: 0, by: '', hist: [] }),
    reduce(S, { k, v, i }, env) {
        if (k === 'time') { S.clock += hoursOf(v); return; }
        if (k !== 'infect') return;
        const t = String(v).split('|')[0].trim();
        if (CURE.test(t)) { if (S.at != null) { S.hist.push({ by: S.by, i, end: 'cured' }); S.at = null; S.by = ''; } return; }
        if (threatOf(env)?.infects === false) return;
        if (S.at != null) return;   // already counting: a second bite does not start it again
        S.at = S.clock; S.by = t.replace(/^(?:bitten|scratched|bit|물림|긁힘)\s*(?:by)?\s*/i, '').slice(0, 20); S.i = i;
    },
    stateLines: (S, env) => (S?.at != null ? [`infected (${STAGE[stageOf(S, env)]}, ${Math.round(left(S, env))}h left)`] : []),
    note(S, env) {
        if (S?.at == null) return null;
        const t = threatOf(env), who = env.user || 'The user character', st = stageOf(S, env), name = t?.infection || 'the infection';
        const sym = t?.symptoms || 'chills, fever, a grey tinge';
        const line = [
            `${who} carries ${name} from a wound${S.by ? ` (${S.by})` : ''}: nothing shows yet but a sting and unease.`,
            `${who} has ${name}: ${sym} — getting harder to hide.`,
            `${who}'s ${name} is far along: ${sym}, fading in and out; little time is left.`,
            `${who} has turned (${name}) — the story decides what that means now.`,
        ][st];
        return { state: [line], now: S.i === env.last ? [`${who} has just been wounded by the threat: the count of ${name} starts now.`] : [] };
    },
    hud: (S, env) => (S?.at != null ? [`🦠 ${stageOf(S, env) >= 3 ? '변이' : leftText(left(S, env))}`] : []),
    chip: ({ k, v }) => (k === 'infect' ? `🦠 ${CURE.test(String(v)) ? '치료' : '감염'}` : ''),
    card(ctx) {
        const S = ctx.state();
        if (!S || S.at == null || S.i !== ctx.i) return '';
        return `<div class="mb5-card">🦠 <b>감염됐어요</b> · 이야기 시간으로 약 ${esc(leftText(left(S, ctx.env)))} 남았어요</div>`;
    },
    render(el, api) {
        const S = api.state() ?? {}, env = api.env, t = threatOf(env), on = S.at != null, st = stageOf(S, env);
        el.innerHTML = `${card('지금', on ? `<div class="mb4-row"><span class="mb4-row-k">🦠 ${esc(t?.infection || '감염')} · <b>${STAGE[st]}</b>${S.by ? ` <small>${esc(S.by)}</small>` : ''}</span><span class="mb4-row-v">${st >= 3 ? '변이' : `${esc(leftText(left(S, env)))} 남음`}</span></div>
            <div class="mb4-btnrow"><button class="mb4-btn sm" data-act="cure">치료됨으로 고치기</button></div>` : hint('감염되지 않았어요.'))}
        ${card('이 세계의 위협', t ? `<div class="mb4-row"><span class="mb4-row-k">${esc(t.name)}</span><span class="mb4-row-v">${t.infects === false ? '옮기지 않아요' : `${esc(leftText(hoursToTurn(env)))} 뒤 변이`}</span></div>${t.symptoms ? `<small>${esc(t.symptoms)}</small>` : ''}` : hint('🌍 세계를 읽으면 위협의 이름과 증상이 맞춰져요.'))}
        ${(S.hist ?? []).length ? card('지난 감염', S.hist.map((h) => `<div class="mb4-row"><span class="mb4-row-k">${esc(h.by || '상처')}</span><span class="mb4-row-v">치료함</span></div>`).join('')) : ''}`;
        acts(el, { cure: () => { api.fix('infect', 'cured'); } });
    },
};

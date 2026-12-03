// 🧬 특성: the person picks who their character is — three traits, or by points (good ones cost, bad ones give back).
// No key, no call (cost 0): the picks are saved, and the apps they touch read them (src/core/traitlist.js) —
// 🧸 생활 (how fast needs run down), 🫧 무들렛 (which feelings stick), ✨ 기술 (how fast skills grow), 🎒 (carrying).
import { esc, card, hint, acts } from './common.js';
import { TRAITS, POINTS } from '../../src/core/traitlist.js';

const MAX3 = 3;
// the picks of the person on show (👥: a followed person has their own)
const picksOf = (store, who) => (who ? (store.per ??= {})[who] ??= [] : (store.picked ??= []));
export const spent = (ids) => ids.reduce((a, id) => a + (TRAITS.find((t) => t.id === id)?.pts ?? 0), 0);

export default {
    api: 2, id: 'traits', name: '특성', icon: '🧬', color: '#90be6d', cost: 'zero', personal: true,
    desc: '성격 셋을 고르거나 점수로 골라요. 욕구 빠르기, 잘 드는 기분, 기술 오르는 빠르기가 달라져요.',
    start: (env) => { const name = typeof env.who === 'string' ? env.who : ''; return { picked: [...(name ? env.store.per?.[name] ?? [] : env.store.picked ?? [])] }; },
    note(S, env) {
        const L = (S.picked ?? []).map((id) => TRAITS.find((t) => t.id === id)).filter(Boolean);
        return L.length ? { state: [`${env.user || 'The user character'}'s nature: ${L.map((t) => t.name).join(', ')} (${L.map((t) => t.desc).join(' ')}) — let it show in small ways.`] } : null;
    },
    render(el, api) {
        const st = api.store, who = api.who && api.who() !== (api.env.who?.main ?? '') ? api.who() : '';
        const mine = picksOf(st, who), mode = st.mode === 'points' ? 'points' : 'three';
        const left = POINTS - spent(mine);
        const can = (t) => mine.includes(t.id) || (mode === 'three' ? mine.length < MAX3 : left - t.pts >= 0);
        el.innerHTML = `<div class="mb4-seg"><button class="${mode === 'three' ? 'on' : ''}" data-act="mode" data-v="three">셋 고르기</button><button class="${mode === 'points' ? 'on' : ''}" data-act="mode" data-v="points">점수제</button></div>
        ${card(mode === 'three' ? `고른 특성 ${mine.length}/${MAX3}` : `남은 점수 ${left}`, `<div class="mb4-chips">${TRAITS.map((t) => `<button class="mb4-chipbtn${mine.includes(t.id) ? ' on' : ''}" data-act="pick" data-v="${t.id}" aria-pressed="${mine.includes(t.id)}" ${can(t) ? '' : 'disabled'} title="${esc(t.desc)}">${t.icon} ${esc(t.name)}${mode === 'points' ? ` <small>${t.pts > 0 ? `-${t.pts}` : `+${-t.pts}`}</small>` : ''}</button>`).join('')}</div>`)}
        ${mine.length ? card('', mine.map((id) => TRAITS.find((t) => t.id === id)).filter(Boolean).map((t) => `<div class="mb4-row"><span class="mb4-row-k">${t.icon} ${esc(t.name)}</span><span class="mb4-row-v"><small>${esc(t.desc)}</small></span></div>`).join('')) : ''}
        ${hint(mode === 'points' ? `점수 ${POINTS}에서 시작해요. 좋은 특성은 점수를 쓰고, 나쁜 특성은 점수를 돌려줘요.` : '세 개까지 골라요. 채팅마다 따로예요.')}`;
        acts(el, {
            mode: (v) => { st.mode = v; if (v === 'three' && mine.length > MAX3) mine.length = MAX3; if (v === 'points') { while (POINTS - spent(mine) < 0) mine.pop(); } api.save(); api.redraw(); },
            pick: (id) => { const at = mine.indexOf(id); if (at >= 0) mine.splice(at, 1); else mine.push(id); api.save(); api.redraw(); },
        });
    },
};

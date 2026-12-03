// 🃏 찬스 카드: now and then a shift brings something to decide (about one shift in six). Decided in code — no key,
// no call. The card sits under the reply of that shift; a tap rolls the odds and the outcome goes to 💼 직업
// (and 💰 지갑 when money is in it) as a tap («이미 셈함»). Once picked, the card stays as a receipt.
import { esc, rng, hashOf } from './common.js';

export const EVENTS = [
    { id: 'rush', t: '일이 갑자기 몰렸어요.', a: [['남아서 끝낸다', 0.7, 15, 0, -10], ['내일로 미룬다', 1, 0, 0, 0]] },
    { id: 'cover', t: '동료가 자기 실수를 덮어 달래요.', a: [['덮어 준다', 0.5, 10, 0, -20], ['윗사람에게 말한다', 0.8, 10, 0, -5]] },
    { id: 'guest', t: '단골이 크게 화가 났어요.', a: [['정중하게 사과한다', 0.75, 10, 0, -10], ['맞받아친다', 0.3, 20, 0, -25]] },
    { id: 'task', t: '윗사람이 새 일을 맡기려 해요.', a: [['맡는다', 0.6, 25, 0, -15], ['정중히 거절한다', 1, 0, 0, 0]] },
    { id: 'idea', t: '일하다 더 나은 방법이 떠올랐어요.', a: [['바로 제안한다', 0.55, 20, 1, -5], ['조용히 혼자 써 본다', 0.8, 10, 0, 0]] },
    { id: 'tip', t: '손님이 웃돈을 주려 해요.', a: [['고맙게 받는다', 0.9, 0, 1, -5], ['사양한다', 1, 10, 0, 0]] },
];
// the shift of reply i brings a card? (the same reply always gives the same answer; a reroll is a new reply)
export function offerFor(i, shifts) {
    const r = rng(`chance:${i}:${shifts}`);
    return shifts >= 2 && r() < 1 / 6 ? EVENTS[Math.floor(r() * EVENTS.length)] : null;
}

export default {
    api: 2, id: 'chance', name: '찬스 카드', icon: '🃏', color: '#f3722c', cost: 'zero', personal: true,
    desc: '근무 중에 가끔 고를 일이 생겨요. 고른 대로 성과 · 돈이 바뀌어요.',
    watch: ['job'],
    start: () => ({ offers: {}, shifts: 0 }),
    reduce(S, { k, v, i }) {
        if (k !== 'job' || !/work|shift|근무|일했|출근|알바/i.test(String(v)) || S.offers[i]) return;
        S.shifts++;
        const e = offerFor(i, S.shifts);
        if (e) S.offers[i] = e.id;
    },
    card(ctx) {
        const id = ctx.state()?.offers?.[ctx.i], e = EVENTS.find((x) => x.id === id);
        if (!e) return '';
        const done = ctx.env.store.done?.[ctx.fp];
        if (done) return `<div class="mb5-card">🃏 ${esc(e.t)} → <b>${esc(e.a[done.pick][0])}</b> · ${done.ok ? '잘 됐어요' : '잘 안 됐어요'}</div>`;
        if (!ctx.last) return '';
        return { html: `<div class="mb5-card">🃏 <b>${esc(e.t)}</b><div class="mb4-btnrow">${e.a.map(([t, p], n) => `<button class="mb4-btn sm" data-ch="${n}">${esc(t)} <small>${Math.round(p * 100)}%</small></button>`).join('')}</div></div>`,
            bind(el, c) {
                el.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => {
                    const n = +b.dataset.ch, [, p, up, cash, down] = e.a[n], ok = rng(hashOf(`${c.fp}:${n}`))() < p;
                    if (!c.tap('job', `bonus ${ok ? `+${up}` : down}`)) { c.toast('가장 새 답에서만 고를 수 있어요.'); return; }
                    if (ok && cash) c.tap('cash', `+${Math.max(1, Math.round((c.env.peek?.('job')?.step ?? 1) * 0.5 * (c.env.world?.('money')?.pay || 10)))} | 찬스`);
                    (c.env.store.done ??= {})[c.fp] = { pick: n, ok };
                    c.save();
                }));
            } };
    },
};

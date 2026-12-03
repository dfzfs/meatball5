// 🔦 뒤지기: an abandoned place (the story's mark ⟦loot:place⟧) can be searched. 「뒤지기」 asks the model once for
// what is left there (with weights); taking puts the thing in 🎒 as a tap. 「더 뒤지기」 looks again (one more call).
// The card on the newest reply stays open after taking; older ones are receipts.
import { esc, cut, ico } from './common.js';

const placeOf = (ctx) => String(ctx.env.peek?.('scene')?.loc ?? '').split('>').map((x) => x.trim()).filter(Boolean).at(-1) ?? '';
export function lootPrompt(place, story, again = []) {
    return `In this roleplay the user character searches «${place}». List what is still there to take, fitting the world and the state of the place (often little; some junk).${again.length ? ` Already found here before: ${again.join(', ')} — list other things.` : ''}
Recent story:
"""${String(story ?? '').slice(-1500)}"""
Answer with JSON only: {"items":[{"name":"the thing itself in 1-3 words, in the story's language (no words for its state such as dusty or torn; a count goes in n)","n":how many,"kg":weight of one in kg}]} with 2-6 items.`;
}
export function parseLoot(text) {
    const t = String(text ?? ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
    const items = (Array.isArray(o?.items) ? o.items : []).slice(0, 8).map((x) => ({ name: cut(String(x?.name ?? '').trim(), 18), n: Math.max(1, Math.min(99, Math.round(Number(x?.n) || 1))), kg: Math.max(0, Math.min(200, Number(x?.kg) || 0)) })).filter((x) => x.name);
    return items.length ? items : null;
}
const kgText = (kg) => (kg < 0.1 ? '<0.1kg' : `${Math.round(kg * 10) / 10}kg`);

export default {
    api: 2, id: 'loot', name: '뒤지기', icon: '🔦', color: '#6c757d', cost: 'tap',
    desc: '버려진 곳을 뒤져 남은 물건을 챙겨요. 무게를 보고 골라요.',
    note: () => ({ state: ['When the user character starts searching an abandoned or looted place, write ⟦loot:the place⟧ once at that moment (hidden from the reader).'] }),
    marks: {
        loot(arg, ctx) {
            // 5.1.1 «the hardware store» (the story's English) under a Korean scene: the scene's own name for it
            const a = String(arg).trim(), place = /^(?:the place|here)$/i.test(a) || !a || (/^the\s/i.test(a) && /[가-힣]/.test(placeOf(ctx))) ? placeOf(ctx) || '여기' : a.slice(0, 24);
            const st = ctx.env.store, key = `${ctx.fp}:${place}`, found = st.found?.[key], took = st.took?.[key] ?? [];
            if (!ctx.last) return found ? `<div class="mb5-card">🔦 ${esc(place)}${took.length ? ` · 챙긴 것: ${took.map(esc).join(', ')}` : ''}</div>` : '';
            const html = `<div class="mb5-card mb5-loot">🔦 <b>${esc(place)}</b>
                ${found ? found.map((x, n) => `<div class="mb4-row"><span class="mb4-row-k">${ico(x.name)}${esc(x.name)}${(x.n ?? 1) > 1 ? ` ×${x.n}` : ''} <small>${kgText(x.kg * (x.n ?? 1))}</small></span><span class="mb4-row-v">${took.includes(x.name) ? '✅' : `<button class="mb4-btn sm" data-take="${n}">챙기기</button>`}</span></div>`).join('') + '<button class="mb4-btn ghost sm" data-search>더 뒤지기 (AI 1번)</button>'
                    : '<button class="mb4-btn sm" data-search>뒤지기 (AI 1번)</button>'}</div>`;
            return { html, bind(el, c) {
                el.querySelector('[data-search]')?.addEventListener('click', async (e) => {
                    const b = e.currentTarget, was = b.textContent; b.disabled = true; b.textContent = '뒤지는 중…';
                    let items = null;
                    try { items = parseLoot(await c.ask(lootPrompt(place, c.shown || c.text, (found ?? []).map((x) => x.name)), 700)); } catch (err) { items = null; }
                    if (!items) { b.disabled = false; b.textContent = was; c.toast('아무것도 못 찾았어요. 다시 눌러 볼까요?'); return; }
                    ((c.env.store.found ??= {})[key] = [...(found ?? []), ...items].slice(0, 12)); c.save();
                });
                el.querySelectorAll('[data-take]').forEach((b) => b.addEventListener('click', () => {
                    const x = found[+b.dataset.take];
                    if (!x || !c.tap('got', `${x.name}${(x.n ?? 1) > 1 ? ` ×${x.n}` : ''} (${x.kg}kg)`)) return;
                    ((c.env.store.took ??= {})[key] ??= []).push(x.name); c.save();
                }));
            } };
        },
    },
};

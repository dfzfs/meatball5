// 🛒 마켓: a shop scene (or the story's mark ⟦market:shop name⟧) gets a card. 「진열 보기」 asks the model ONCE per
// shop for what is on its shelves at this world's prices; buying takes the money from 💰 지갑 and puts the thing in
// 🎒 인벤토리 — both as taps, so the story writing the same purchase in the next reply does not count it twice.
// The card on the newest reply stays open after a purchase; older ones are receipts.
import { esc, cut, money, ico } from './common.js';

const SHOP = /shop|store|market|stall|bakery|café|cafe|pharmacy|smith|forge|merchant|grocer|inn\b|가게|상점|시장|마트|편의점|빵집|카페|약국|대장간|상인|노점|잡화점|매점|주점/i;
const placeOf = (ctx) => { const loc = String(ctx.env.peek?.('scene')?.loc ?? ''); return loc.split('>').map((x) => x.trim()).filter(Boolean).at(-1) ?? ''; };
export function shelfPrompt(shop, unit, story) {
    return `A shop in this roleplay: «${shop}». List what is for sale there right now, fitting the story's world and its prices.
Money word: ${unit || 'the story\'s own money'}.
Recent story:
"""${String(story ?? '').slice(-1500)}"""
Answer with JSON only: {"items":[{"name":"the thing itself in 1-3 words, in the story's language","price":number,"kg":weight in kg}]} with 6-9 items, cheap to dear.`;
}
export function parseShelf(text) {
    const t = String(text ?? ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
    const items = (Array.isArray(o?.items) ? o.items : []).slice(0, 10).map((x) => ({ name: cut(String(x?.name ?? '').trim(), 18), price: Math.max(0, Math.round(Number(x?.price) || 0)), kg: Math.max(0, Math.min(200, Number(x?.kg) || 0)) })).filter((x) => x.name && x.price > 0);
    return items.length >= 2 ? items : null;
}
function shopCard(ctx, shop) {
    const st = ctx.env.store, shelf = st.shops?.[shop], unit = (() => { try { return ctx.env.world('money').unit; } catch (e) { return ''; } })();
    // 5.1.1 money never written in this chat (no starting money, no line yet): not «0» — it is asked here once
    const w = ctx.env.peek?.('wallet'), wst = ctx.env.peekStore?.('wallet') ?? {};
    const known = !!w && ((w.log?.length ?? 0) > 0 || (wst.startCash !== undefined && wst.startCash !== '' && wst.startCash !== null));
    const cash = known ? w.cash : null;
    const bought = st.bought?.[ctx.fp] ?? [];
    if (!ctx.last) return bought.length ? `<div class="mb5-card">🛒 ${esc(shop)} · 산 것: ${bought.map(esc).join(', ')}</div>` : '';
    const html = `<div class="mb5-card mb5-shop">🛒 <b>${esc(shop)}</b>${cash != null ? ` <small>가진 돈 ${esc(money(cash, unit))}</small>` : w ? `<div class="mb4-btnrow"><small>가진 돈을 아직 몰라요</small><input class="mb4-input mb4-short" type="number" min="0" data-cashin placeholder="얼마"><button class="mb4-btn sm ghost" data-setcash>정하기</button></div>` : ''}
        ${shelf ? `<div class="mb5-shelf">${shelf.map((x, n) => `<div class="mb4-row"><span class="mb4-row-k">${ico(x.name)}${esc(x.name)} <small>${x.kg ? `${x.kg < 0.1 ? '<0.1' : x.kg}kg` : ''}</small></span><span class="mb4-row-v">${esc(money(x.price, unit))} <button class="mb4-btn sm" data-buy="${n}" ${cash != null && cash < x.price ? 'disabled' : ''}>사기</button></span></div>`).join('')}</div>`
            : '<button class="mb4-btn sm" data-look>진열 보기 (AI 1번)</button>'}
        ${bought.length ? `<small>산 것: ${bought.map(esc).join(', ')}</small>` : ''}</div>`;
    return { html, bind(el, c) {
        el.querySelector('[data-look]')?.addEventListener('click', async (e) => {
            const b = e.currentTarget; b.disabled = true; b.textContent = '보는 중…';
            let items = null;
            try { items = parseShelf(await c.ask(shelfPrompt(shop, unit, c.shown || c.text), 900)); } catch (err) { items = null; }
            if (!items) { b.disabled = false; b.textContent = '진열 보기 (AI 1번)'; c.toast('진열을 못 받았어요. 다시 눌러 주세요.'); return; }   // the button comes back
            (c.env.store.shops ??= {})[shop] = items; c.save();
        });
        el.querySelector('[data-setcash]')?.addEventListener('click', () => {
            const n = Math.max(0, Math.round(Number(el.querySelector('[data-cashin]')?.value)));
            if (!Number.isFinite(n) || el.querySelector('[data-cashin]')?.value === '') return;
            if (!c.tap('cash', `=${n} | 가진 돈`)) { c.toast('가장 새 답에서만 정할 수 있어요.'); return; }
            c.save();
        });
        el.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
            const x = shelf[+b.dataset.buy];
            if (!x) return;
            if (!c.tap('cash', `-${x.price} | ${x.name}`)) { c.toast('가장 새 답에서만 살 수 있어요.'); return; }
            c.tap('got', `${x.name}${x.kg ? ` (${x.kg}kg)` : ''}`);
            ((c.env.store.bought ??= {})[c.fp] ??= []).push(x.name);
            c.save(); c.toast(`${x.name} 샀어요.`);
        }));
    } };
}

export default {
    api: 2, id: 'market', name: '마켓', icon: '🛒', color: '#2a9d8f', cost: 'tap', world: ['money'],
    desc: '가게 장면에서 진열을 보고(처음 한 번 AI) 사요. 돈은 지갑에서, 물건은 인벤토리로.',
    // the main model is asked to mark the moment the user character walks into a shop
    note: () => ({ state: ['When the user character walks into a shop, market stall or trader, write ⟦market:the shop\'s name⟧ once at that moment (hidden from the reader).'] }),
    marks: { market: (arg, ctx) => { const a = String(arg).trim(); return shopCard(ctx, /^(?:the place|here|shop)$/i.test(a) || !a || (/^the\s/i.test(a) && /[가-힣]/.test(placeOf(ctx))) ? placeOf(ctx) || '가게' : a.slice(0, 24)); } },
    card(ctx) {
        if (ctx.marks?.some?.((m) => m.name === 'market' || m[0] === 'market')) return '';
        const place = placeOf(ctx);
        return place && SHOP.test(place) ? shopCard(ctx, place) : '';
    },
};

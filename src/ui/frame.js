// What is visible around the chat: the edge panel (src/ui/panel.js), and small labels under each reply showing what
// was written down for it. Mounted while the master switch is on.
// Message text is never touched: labels are our own element next to it.
import { cfg, saveChat, toast } from '../st/host.js';
import { esc, isReply, cleanText, fingerprint, MARK, marksIn as marksOf, body } from '../core/text.js';
import { chipHtml } from './ico.js';
import { chipThing, chipLine } from './bigico.js';
import { APP_LI } from './lico.js';
// 5.1 a label's icon: the thing's own (🎒), else the line icon of its emoji or app; the emoji as it is with 「이모지」
const chipOf = (c) => {
    if (cfg().icons === 'emoji') return chipHtml(c.text, c.app, E.reg.get(c.app)?.icon);
    const own = E.reg.get(c.app)?.icon, t = String(c.text ?? '');
    return chipThing(t) || chipLine(t, own && t.replace(/^❓ /, '').startsWith(own) ? APP_LI[c.app] : '') || esc(t);
};
import { watchTheme } from '../st/look.js';
import { stripDrawn } from '../st/tailhide.js';
const unwatchTheme = () => watchTheme(false);

let E = null, watcher = null, timer = null, panel = null, panelLoading = null;
const later = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };
const open = (view) => document.dispatchEvent(new CustomEvent('mb4:open', { detail: { view } }));
const chatKey = () => { try { return String(globalThis.SillyTavern?.getContext?.().getCurrentChatId?.() ?? ''); } catch (e) { return ''; } };

function labels() {
    const chat = document.getElementById('chat');
    if (!chat) return;
    const on = cfg().chips !== false;
    const byIndex = on ? new Map(E.log().map((e) => [e.i, e])) : new Map();
    const mesList = [...chat.querySelectorAll('.mes[mesid]')];
    for (const mes of mesList) {
        const entry = byIndex.get(Number(mes.getAttribute('mesid')));
        let box = mes.querySelector(':scope .mb4-msg');
        const chips = entry ? E.chips(entry) : [];
        // one small line «변화 n ▸»; a tap unfolds the labels. A label that waits for a yes · no (❓) and «못 읽음» stay in view.
        const html = (chips.length ? `<span class="mb4-mc mb4-mc-sum" role="button" aria-label="변화 ${chips.length}개 펼치기">변화 ${chips.length} <i aria-hidden="true">▸</i></span>` : '') + chips.map((c, n) => `<span class="mb4-mc${c.hold ? ' mb4-mc-hold' : ''}" role="button" data-n="${n}">${chipOf(c)}</span>`).join('') + (entry?.fail ? '<span class="mb4-mc mb4-mc-warn">⚠ 못 읽음</span>' : '');
        if (!html) { box?.remove(); continue; }
        if (!box) {
            const host = mes.querySelector('.mes_block') ?? mes;
            box = document.createElement('div');
            box.className = 'mb4-msg';
            box.addEventListener('click', (e) => {
                e.stopPropagation();
                if (e.target.closest('.mb4-mc-sum')) { box.classList.toggle('mb4-msg-show'); return; }
                const chip = e.target.closest('.mb4-mc[data-n]'), i = Number(mes.getAttribute('mesid'));
                if (chip) pop(chip, i, +chip.dataset.n); else pop(e.target.closest('.mb4-mc') ?? box, i, -1);
            });
            // 「미트볼 순간」 keeps ONE row of small chips under the newest reply: our label joins it there (first in the line)
            const row = host.querySelector(':scope > .mbm-acts');
            if (row) row.prepend(box); else host.append(box);
        }
        if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
        box.dataset.n = String(chips.length);
    }
}

// ── 4.29 채팅 속 카드: an app's own card IN the chat — where the story dropped its mark (⟦name:arg⟧, `marks` in the app's
// definition) and under a reply (`card`). Each returns '' (nothing), a string of HTML, or { html, bind(el, ctx) }.
// Drawn again only when the HTML changed, so a card's buttons keep working between draws. Never on the person's messages.
const CARD_SPAN = 40;   // the newest replies only: older ones keep whatever they drew last time
function cardCtx(def, i, m) {
    const last = i === E.lastReply();
    return {
        i, last, fp: fingerprint(m), text: cleanText(m.mes),
        // 4.31.3 what the person reads: a translation shown in place of the reply, when there is one
        shown: cleanText(m.extra?.display_text || m.mes), marks: marksOf(body(m.mes)), env: E.envOf(def.id), state: () => E.state(def.id),
        // a change to what is kept goes on the newest reply only (like a hand correction); older cards are receipts
        fix: (k, v) => (last ? E.fix(k, v) : false),
        // 5.0 「이미 셈함」: a card's tap — like fix, and the next reply will not count the same thing again
        tap: (k, v) => (last ? E.envOf(def.id).tap(k, v) : false),
        ask: (prompt, max) => E.ask(prompt, max),
        save: () => { saveChat(); E.touch(); E.refresh(); later(); },
        redraw: later, toast,
        // put words in the input box (never sent by us)
        say: (text) => { const box = document.getElementById('send_textarea'); if (!box) return false; box.value = box.value ? `${box.value.trimEnd()}\n${text}` : String(text); box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); return true; },
        open: (view) => open(view),
    };
}
const asCard = (r) => (!r ? null : typeof r === 'string' ? { html: r } : r.html ? r : null);
function paintCard(el, r, ctx) {
    // 4.31.3 the same HTML in another chat is drawn (and bound) again: a card bound while the chat was switching kept
    // the old chat's store, so a tap there went nowhere
    const key = `${chatKey()}\u0000${r.html}`;
    if (el.dataset.h === key) return;
    el.innerHTML = r.html; el.dataset.h = key;
    try { r.bind?.(el, ctx); } catch (e) { console.warn('[meatball] card bind', e); }
}
// 5.1.1 a translator (blue-lemonade, the browser's) put its own words in place of the reply and the ⟦mark⟧ went with
// them: the cards the story's own text marks are put back at the end of the reply text (one per mark, never twice)
function lostMarks(text, i, m, apps) {
    if (!text || text.textContent.includes('⟦')) return;
    const want = marksOf(m.mes).filter((p) => apps.some((a) => a.marks?.[p.name]));
    if (!want.length) return;
    const have = [...text.querySelectorAll('.mb4-mid')].map((b) => `${b.dataset.mark}|${b.dataset.arg ?? ''}`);
    let k = have.length;
    for (const p of want) {
        const key = `${p.name}|${p.arg}`, at = have.indexOf(key);
        if (at >= 0) { have.splice(at, 1); continue; }
        const def = apps.find((a) => a.marks?.[p.name]);
        const box = document.createElement('div');
        box.className = 'mb4-mid mb4-ui'; box.dataset.app = def.id; box.dataset.mark = p.name; box.dataset.arg = p.arg; box.dataset.k = String(k++);
        const ctx = { ...cardCtx(def, i, m), mark: p.name, arg: p.arg };
        let r = null;
        try { r = asCard(def.marks[p.name](p.arg, ctx)); } catch (e) { console.warn(`[meatball] ${def.id} mark ${p.name}`, e); }
        if (!r) continue;
        paintCard(box, r, ctx);
        text.append(box);
    }
}
function marksIn(text, i, m, apps) {
    if (!text || !text.textContent.includes('⟦')) return;
    // 4.31.3 a mark may be split over several text nodes: a theme or a regex can wrap 「…」 or "…" inside it in <q> or
    // <span>. So the marks are found in each block's whole text, then cut out of the nodes they cover.
    const textNodes = (root) => { const w = root.ownerDocument.createTreeWalker(root, 4 /* text nodes */), out = []; for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n); return out; };
    const blocks = [];
    for (const n of textNodes(text)) {
        if (!n.nodeValue.includes('⟦')) continue;
        const b = (n.parentElement?.closest('p, li, div') ?? n.parentElement);
        const block = b && text.contains(b) ? b : text;
        if (!blocks.includes(block)) blocks.push(block);
    }
    let k = 0;
    for (const block of blocks) {
        const nodes = textNodes(block), full = nodes.map((n) => n.nodeValue).join('');
        const parts = [...full.matchAll(MARK)];
        if (!parts.length) continue;
        let at = block;
        for (const p of parts) {
            const def = apps.find((a) => a.marks?.[p[1]]);
            if (!def) continue;
            const box = document.createElement('div');
            box.className = 'mb4-mid mb4-ui'; box.dataset.app = def.id; box.dataset.mark = p[1]; box.dataset.arg = (p[2] ?? '').trim(); box.dataset.k = String(k++);
            const ctx = { ...cardCtx(def, i, m), mark: p[1], arg: (p[2] ?? '').trim() };
            let r = null;
            try { r = asCard(def.marks[p[1]](ctx.arg, ctx)); } catch (e) { console.warn(`[meatball] ${def.id} mark ${p[1]}`, e); }
            if (!r) continue;
            paintCard(box, r, ctx);
            at.after(box); at = box;
        }
        // the mark itself is never shown (also one no app knows): only the card
        const cut = parts.map((p) => [p.index, p.index + p[0].length]);
        let pos = 0;
        for (const n of nodes) {
            const v = n.nodeValue, s0 = pos; pos += v.length;
            if (!cut.some(([a, b]) => a < pos && b > s0)) continue;
            let out = '';
            for (let j = 0; j < v.length; j++) if (!cut.some(([a, b]) => s0 + j >= a && s0 + j < b)) out += v[j];
            n.nodeValue = out.replace(/[ \t]{2,}/g, ' ');
        }
        // wrappers the cut left empty (a <q> or <span> that held only the mark's words)
        for (const el of [...block.querySelectorAll('q, span, em, i, b, strong, font')].reverse()) if (!el.textContent && !el.querySelector('img, .mb4-mid')) el.remove();
        if (block !== text && !block.textContent.trim() && !block.querySelector('img, .mb4-mid')) block.remove();
    }
}
function cards() {
    const chat = document.getElementById('chat');
    if (!chat) return;
    const C = E.host.chat(), apps = E.reg.list().filter((a) => typeof a.card === 'function' || (a.marks && typeof a.marks === 'object'));
    const mesList = [...chat.querySelectorAll('.mes[mesid]')].slice(-CARD_SPAN);
    for (const mes of mesList) {
        const i = Number(mes.getAttribute('mesid')), m = C[i];
        const text = mes.querySelector('.mes_text');
        if (!m || !isReply(m)) { mes.querySelector(':scope .mb4-cards')?.remove(); continue; }
        if (apps.length) { marksIn(text, i, m, apps); lostMarks(text, i, m, apps); }
        // cards already standing at a mark are drawn again (the mark itself is gone from the page by now)
        for (const box of mes.querySelectorAll(':scope .mb4-mid')) {
            const def = apps.find((a) => a.id === box.dataset.app && a.marks?.[box.dataset.mark]);
            if (!def) { box.remove(); continue; }
            const ctx = { ...cardCtx(def, i, m), mark: box.dataset.mark, arg: box.dataset.arg ?? '' };
            let r = null;
            try { r = asCard(def.marks[box.dataset.mark](ctx.arg, ctx)); } catch (e) { console.warn(`[meatball] ${def.id} mark`, e); }
            if (r) paintCard(box, r, ctx);
        }
        // cards under the reply, one box per app, in the order the apps were switched on
        const want = [];
        for (const def of apps) {
            if (typeof def.card !== 'function') continue;
            const ctx = cardCtx(def, i, m);
            let r = null;
            try { r = asCard(def.card(ctx)); } catch (e) { console.warn(`[meatball] ${def.id} card`, e); }
            if (r) want.push([def, r, ctx]);
        }
        let box = mes.querySelector(':scope .mb4-cards');
        if (!want.length) { box?.remove(); continue; }
        if (!box) {
            box = document.createElement('div'); box.className = 'mb4-cards mb4-ui';
            (text ?? mes).after(box);
        }
        const keep = new Set(want.map(([d]) => d.id));
        for (const el of [...box.children]) if (!keep.has(el.dataset.app)) el.remove();
        for (const [def, r, ctx] of want) {
            let el = box.querySelector(`:scope > [data-app="${def.id}"]`);
            if (!el) { el = document.createElement('div'); el.className = 'mb4-cardbox'; el.dataset.app = def.id; box.append(el); }
            paintCard(el, r, ctx);
        }
    }
}

// ── a label was tapped: fix it right there (take the line out · change its value · read the reply again · open 📒) ──
let popEl = null, popOff = null;
export function closePop() { popEl?.remove(); popEl = null; popOff?.(); popOff = null; }
function pop(anchor, i, n) {
    closePop();
    const entry = E?.log().find((e) => e.i === i);
    if (!entry) { open('app:record'); return; }
    const c = n >= 0 ? E.chips(entry)[n] : null;
    const el = document.createElement('div');
    el.id = 'mb4-pop'; el.className = 'mb4-pop'; el.setAttribute('role', 'menu');
    el.innerHTML = `${c?.hold ? `<div class="mb4-pop-h"><b>${esc(c.text)}</b><small>값이 크게 뛰어서 아직 세지 않았어요. 맞나요?</small></div>
        <button data-p="yes">✔ 맞아요, 세 주세요</button>
        <button data-p="no">✕ 아니에요, 버려요</button>` : c ? `<div class="mb4-pop-h"><b>${esc(c.text)}</b><small>${c.fixed ? '손으로 고친 줄' : '이 답에서 읽은 줄'}</small></div>
        <button data-p="cut">✂ 이 줄 빼기</button>
        <button data-p="edit">✏️ 값 고치기</button>
        <div class="mb4-pop-ed" hidden><input value="${esc(c.v)}" maxlength="300" aria-label="새 값"><button data-p="save">저장</button><small>모양은 그대로 두고 내용만 바꿔 주세요.</small></div>` : `<div class="mb4-pop-h"><b>#${i} 답</b><small>${entry.fail ? '읽지 못한 답' : '이 답의 기록'}</small></div>`}
        <button data-p="again">🔄 이 답 다시 읽기 <small>AI 1번</small></button>
        <button data-p="book">📒 기록에서 보기</button>`;
    document.body.append(el);
    const r = anchor.getBoundingClientRect(), w = el.offsetWidth || 220, h = el.offsetHeight || 180;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left))}px`;
    el.style.top = `${r.bottom + h + 12 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
    const say = (t) => { try { globalThis.toastr?.info?.(t, '미트볼'); } catch (e) { /* optional */ } };
    el.addEventListener('click', async (e) => {
        e.stopPropagation();
        const b = e.target.closest('[data-p]'); if (!b) return;
        const what = b.dataset.p;
        if (what === 'edit') { const ed = el.querySelector('.mb4-pop-ed'); ed.hidden = !ed.hidden; if (!ed.hidden) ed.querySelector('input').focus(); return; }
        if ((what === 'yes' || what === 'no') && c) { E.settle(i, c.k, c.v, what === 'yes'); closePop(); return; }
        if (what === 'cut' && c) { c.fixed ? E.unfix(i, c.k, c.v) : E.cut(i, c.k, c.v); closePop(); return; }
        if (what === 'save' && c) {
            const to = el.querySelector('.mb4-pop-ed input').value.trim();
            if (!to || to === c.v) { closePop(); return; }
            if (!E.amend(i, c.k, c.v, to, c.fixed)) { say('그 값은 넣을 수 없어요.'); return; }
            closePop(); return;
        }
        if (what === 'again') { b.disabled = true; b.firstChild.textContent = '읽는 중… '; try { await E.reread(i); } catch (x) { /* shown as ⚠ */ } closePop(); return; }
        if (what === 'book') { closePop(); open('app:record'); }
    });
    el.querySelector('.mb4-pop-ed input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.querySelector('[data-p="save"]').click(); });
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !el.contains(e.target)) closePop(); };
    const t = setTimeout(() => { document.addEventListener('click', away); document.addEventListener('keydown', away); }, 0);
    popOff = () => { clearTimeout(t); document.removeEventListener('click', away); document.removeEventListener('keydown', away); };
    popEl = el;
}

// 🧷 the edge panel (src/ui/panel.js): fetched once, then drawn again on every change. It stays on the screen through
// setting changes, chat switches and a pause; only 「패널 숨기기」 (or the master switch) takes it away.
function edge() {
    if (panel) { panel.draw(E); return; }
    panelLoading ??= import('./panel.js').then((m) => { panel = m; if (E) panel.draw(E); }).catch((e) => { panelLoading = null; console.warn('[meatball] panel', e); });
}
// 🪄 「😼 미트볼」: on the screen <-> away (a narrow screen: the drawer out <-> in)
export async function togglePanel() {
    if (!panel) { try { panel = await import('./panel.js'); } catch (e) { return false; } }
    if (!E) return false;
    if (!panel.shown()) { panel.show(true); panel.setOpen(true); return true; }
    if (panel.narrow()) { panel.setOpen(!panel.isOpen()); return true; }
    panel.show(false); return false;
}
export function draw() {
    if (!E) return;
    // each part on its own: a hiccup in one never takes the others off the screen
    for (const part of [labels, cards, edge]) { try { part(); } catch (e) { console.warn('[meatball] chat screen', part.name, e); } }
    // 🌐 screen translation of the strip and the labels (never the reply text itself); fetched only when picked
    const m = cfg().tr?.mode;
    if (m === 'free' || m === 'ai') import('../st/tr.js').then((T) => { for (const h of document.querySelectorAll('#mb4-panel .mb4-pscroll, #mb4-corners')) T.apply(h, E); document.querySelectorAll('.mb4-msg').forEach((b) => T.apply(b, E)); }).catch(() => {});
}

export function mount(engine) {
    E = engine;
    if (!watcher) {
        document.addEventListener('mb4:update', later);
        document.addEventListener('mb4:icons', later);
        document.addEventListener('mb4:settings', later);
        watchTheme(true, later);   // the SillyTavern theme changed: colours are painted again, then the panel is drawn again
        const chat = document.getElementById('chat');
        if (chat && typeof MutationObserver !== 'undefined') {
            // other tools and the application itself add, remove and re-render messages: redraw our labels after them
            // 4.31.3 and inside a message: a translator that swaps the shown text brings the story's ⟦mark⟧ back (and drops
            // the card that stood there), so text that carries a mark is drawn again too
            const ours = (n) => n.classList?.contains('mb4-msg') || n.classList?.contains('mb4-cards') || n.classList?.contains('mb4-mid') || n.closest?.('.mb4-cards, .mb4-mid');
            // 5.2.1 and the record block at a reply's end: a translator drawing its own words for it shows it again —
            // it is taken out again (only from the drawn copy)
            let tailT = null;
            const tails = () => { clearTimeout(tailT); tailT = setTimeout(() => { try { const c = globalThis.SillyTavern?.getContext?.(); (c?.chat ?? []).forEach((m, i) => { if (m && !m.is_user) stripDrawn(chat.querySelector(`.mes[mesid="${i}"] .mes_text`), m.mes); }); } catch (e) { /* next time */ } }, 120); };
            watcher = new MutationObserver((list) => {
                if (list.some((m) => m.target !== chat && [...m.addedNodes].some((n) => (n.nodeType === 3 || (n.nodeType === 1 && !ours(n))) && n.textContent?.trim()))) tails();
                if (list.some((m) => (m.target === chat
                    ? [...m.addedNodes].some((n) => n.nodeType === 1 && !ours(n))
                    : [...m.addedNodes].some((n) => (n.nodeType === 3 || (n.nodeType === 1 && !ours(n))) && n.textContent?.includes('⟦'))))) later();
            });
            watcher.observe(chat, { childList: true, subtree: true });
        } else watcher = { disconnect() {} };
    }
    draw();
}
export function unmount() {
    document.removeEventListener('mb4:update', later);
    document.removeEventListener('mb4:icons', later);
    document.removeEventListener('mb4:settings', later);
    panel?.unmount();
    watcher?.disconnect(); watcher = null;
    clearTimeout(timer); closePop();
    document.getElementById('mb4-hud')?.remove(); unwatchTheme();
    document.querySelectorAll('.mb4-msg, .mb4-cards, .mb4-mid').forEach((el) => el.remove());
    E = null;
}

// 「답 끝에 기록 한 줄」 must never show on screen. A regex script normally hides it (runtime.js tailRegex), but the person
// (or a tool that switches every regex script off at once) can turn that script off. So Meatball also takes the block
// out of what is drawn itself: only the drawn copy changes, the stored reply keeps its line for the memory extension.
import { hasTail, tailOf } from '../core/text.js';


const bare = (s) => String(s ?? '').replace(/[\s​ ]+/g, '');
// 4.26 an emoji drawn as a picture (a theme or another extension turns 📅 into <img alt="📅">) counts as its letters
const EMOJI_IMG = (n) => n?.nodeType === 1 && n.nodeName === 'IMG' && (n.getAttribute('alt') ?? '').length > 0 && (n.getAttribute('alt') ?? '').length <= 8;
const words = (n) => (n.nodeType === 3 ? n.nodeValue : EMOJI_IMG(n) ? n.getAttribute('alt') : n.nodeType === 1 ? [...n.childNodes].map(words).join('') : '');
const KEEP = 'img, iframe, video, canvas, svg, input, button, textarea, select';
// 4.26.3 a real picture (or anything else that is not words) inside `n`: an emoji picture does not count
const keeps = (n) => n?.nodeType === 1 && [...n.querySelectorAll(KEEP)].some((x) => !EMOJI_IMG(x));
// What to take off the end of `node` so that exactly `want` (letters only, no spaces) goes: a list of nodes to
// remove, or null when the end of the drawn text is not the block. A theme may split a line into several pieces
// (a quote drawn as <q><span>…</span>…</q>), so only the letters are compared, never the pieces.
function plan(node, want, out) {
    const kids = [...node.childNodes];
    for (let j = kids.length - 1; j >= 0 && want; j--) {
        const k = kids[j], t = bare(words(k));
        if (k.nodeType === 1 && !EMOJI_IMG(k) && k.matches?.(KEEP)) return null;          // something that is not words: leave it all alone
        if (!t) { out.push(k); continue; }                              // a <br> or spaces between the pieces
        if (want.endsWith(t)) { if (keeps(k)) return null; out.push(k); want = want.slice(0, -t.length); continue; }
        if (t.endsWith(want) && k.nodeType === 1) return plan(k, want, out) === null ? null : '';
        if (t.endsWith(want) && k.nodeType === 3) { out.push({ text: k, cut: want }); return ''; }
        return null;
    }
    return want;
}
// 5.2.1 a translator (blue-lemonade, the browser's) drew its own words for the block too: «[ 🕗 afternoon · 📍 … ]»
// came back as «[ 🕘 오후 · 📍 … ]», so the letters no longer match. The reply's stored text says a block is there, so
// the block is found by its shape near the end instead: from the last «[ … 📅/🕗/📍 … ]» bar (or the block's own first
// sign — 🏷 · 📌 · 👤 …) to the end, when that part is about as long as the block and holds nothing but its lines.
const SIGNS = ['👤', '🚪', '🏷', '🤝', '📌', '✅'];
const BAR = /\[[^\[\]]*(?:📅|📍|[\u{1F550}-\u{1F567}]|⏰|🕰)[^\[\]]*\]/u;
function looseWant(el, mes) {
    const tail = tailOf(mes), seen = bare(words(el)), t = bare(tail);
    if (!t || seen.length < 2) return '';
    const room = Math.max(t.length * 2.5, t.length + 40), from = Math.max(0, seen.length - Math.ceil(room));
    const end = seen.slice(from);
    const first = /^\s*\[/.test(tail) ? '[' : SIGNS.find((x) => tail.trimStart().startsWith(x));
    if (!first) return '';
    for (let i = end.indexOf(first); i >= 0; i = end.indexOf(first, i + 1)) {
        const rest = end.slice(i);
        if (first === '[' && !BAR.test(rest.slice(0, rest.indexOf(']') + 1))) continue;
        let after = first === '[' ? rest.slice(rest.indexOf(']') + 1) : rest;
        // what follows the bar: only the block's own lines (each opens with one of its signs)
        if (after && !SIGNS.some((x) => after.startsWith(x))) continue;
        return rest;
    }
    return '';
}
// Takes the block out of one drawn message. -> true when something was taken out
export function stripDrawn(el, mes) {
    if (!el || !hasTail(mes)) return false;
    let want = bare(tailOf(mes));
    if (!want) return false;
    const seen = bare(words(el));
    if (!seen.endsWith(want)) want = looseWant(el, mes);   // the rule already hid it, or a translator reworded it
    if (!want) return false;
    const out = [];
    if (plan(el, want, out) !== '') return false;
    for (const x of out) {
        if (x.text) {   // a text piece that also holds story words: cut only the block's letters off its end
            let v = x.text.nodeValue, need = x.cut.length;
            let i = v.length;
            while (i > 0 && need > 0) { i--; if (!/[\s​ ]/.test(v[i])) need--; }
            x.text.nodeValue = v.slice(0, i).replace(/[\s ]+$/, '');
        } else x.remove();
    }
    for (const x of [...el.querySelectorAll('p, meatball4, meatball5, span, div, q, em, strong, b, i')].reverse()) if (!bare(words(x)) && !keeps(x)) x.remove();
    while (el.lastChild && ((el.lastChild.nodeType === 3 && !el.lastChild.nodeValue.trim()) || el.lastChild.nodeName === 'BR')) el.lastChild.remove();
    return true;
}

// Every drawn reply of the chat that still shows its block. -> how many were changed
export function hideDrawn(chat, root = typeof document !== 'undefined' ? document : null) {
    if (!root || !Array.isArray(chat)) return 0;
    let n = 0;
    chat.forEach((m, i) => {
        if (!m || m.is_user || !hasTail(m.mes)) return;
        const el = root.querySelector(`#chat .mes[mesid="${i}"] .mes_text`);
        if (stripDrawn(el, m.mes)) n++;
    });
    return n;
}

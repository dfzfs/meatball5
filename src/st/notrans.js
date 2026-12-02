// 5.0.1 a page translator (the browser's, or an extension that translates the whole page) must not rewrite Meatball's
// own screens: «MP» came back as «국회의원», «User» as «사용자». Every Meatball root gets translate="no" (children
// inherit it) and the «notranslate» class the common translators also honour. The story text is never touched.
const ROOTS = '.mb4-ui, .mb5-card, [id^="mb4-"], [class^="mb4-"], [class^="mb5-"]';
const mark = (el) => { if (el.getAttribute?.('translate') === 'no') return; el.setAttribute('translate', 'no'); el.classList.add('notranslate'); };
let watching = null;
export function guardTranslate(doc = globalThis.document) {
    if (!doc?.body || watching) return;
    doc.querySelectorAll(ROOTS).forEach(mark);
    const MO = doc.defaultView?.MutationObserver ?? globalThis.MutationObserver;
    if (!MO) return;
    watching = new MO((list) => {
        for (const m of list) for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.matches?.(ROOTS)) mark(n);
            else if (n.firstElementChild) n.querySelectorAll?.(ROOTS).forEach(mark);
        }
    });
    watching.observe(doc.body, { childList: true, subtree: true });
}
export const stopGuard = () => { watching?.disconnect(); watching = null; };

// 「이미 셈함」 (5.0): something counted by a tap (a card bought it, made it, took it) must not be counted again when
// the story then writes it too. Two guards, both pure:
//  1. the reader is told, for the reply after the tap (and a reroll of it), what was already counted;
//  2. while adding up, the first reader line in those replies that says the same thing is passed over.
// A tap is kept in the chat's data: { k, v, at } — `at` is the reply the tap's own line hangs on.
import { normName } from './world.js';

const KEEP = 12, AHEAD = 2;   // a tap guards its own reply and the next reply (a reroll of either too)
// the thing a line is about, for comparing: «칡줄 ×2 | from …» -> «칡줄»; money keeps its sign and number
const what = (k, v) => {
    const s = String(v ?? '').split('|')[0].trim();
    if (k === 'cash') return s.replace(/\s+/g, '');
    return normName(s.replace(/(?:\s+x\s*\d+|\s*×\s*\d+|\s*\(\d+\)|\s*\d+\s*(?:개|마리|장|병|줌|자루|권|벌|켤레))\s*$/i, '').replace(/\s*\([\d.]+\s*kg\)\s*$/i, ''));
};
export function remember(store, k, v, at) {
    if (!store || !Number.isInteger(at)) return;
    (store.taps ??= []).push({ k, v: String(v).slice(0, 80), at });
    if (store.taps.length > KEEP) store.taps.splice(0, store.taps.length - KEEP);
}
// the taps that still guard a reply at index `i`
export const guarding = (store, i) => (store?.taps ?? []).filter((t) => i >= t.at && i <= t.at + AHEAD);
// one rule line for the reader reading reply `i` ('' when nothing guards it)
export function tapRule(store, i) {
    const g = guarding(store, i);
    return g.length ? `Already counted by the user's own taps — do not write these again even if the text mentions them: ${g.map((t) => `${t.k}: ${t.v}`).join('; ')}.` : '';
}
// for one sum: -> (k, v, i, hand) => true when this reader line repeats a tap (each tap swallows one line at most)
export function skipper(store) {
    const taps = store?.taps ?? [];
    if (!taps.length) return () => false;
    const used = new Set();
    return (k, v, i, hand) => {
        if (hand) return false;
        const w = what(k, v);
        const t = taps.findIndex((x, n) => !used.has(n) && x.k === k && i > x.at && i <= x.at + AHEAD && what(x.k, x.v) === w);
        if (t < 0) return false;
        used.add(t);
        return true;
    };
}

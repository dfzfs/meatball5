// 🎮 게임 묶음의 함께 쓰는 작은 도구들. 미트볼 5 본체(옆 폴더 meatball5)의 것을 빌려 써요.
export { esc, card, hint, acts, bar, pill, row, empty } from '../../src/ui/kit.js';
export { normName, sameName, findNamed } from '../../src/core/world.js';
export { modsIn } from '../../src/core/traitlist.js';
import { thing } from '../../src/ui/bigico.js';
import { storyHours } from '../../src/core/clock.js';
// a thing's picture in a slot (shop shelf · found things · recipe · crop): pixel with 「색 아이콘」, line otherwise —
// the same picture the 🎒 bag gives that name
export const ico = (name, px = 18) => `<span class="mb5-ic">${thing(name, px, 'item', { slot: true })}</span>`;

export const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
export const JUMP = /\+\s*(?:\d+|\?)\s*(?:d|w|mo|y)/i;
// 5.1.1 the hours a «time» line moves the story on — the same count the scene's clock uses (+4d is four days, not a week)
export const hoursOf = (v) => { const h = storyHours(v); return h ? Math.min(h, 24 * 30) : JUMP.test(String(v)) ? 24 : 0; };
export const hoursIn = (v) => { const t = String(v).toLowerCase(), g = (re) => { const m = t.match(re); return m ? +m[1] : 0; }; return g(/\+\s*(\d+)\s*w/) * 168 + g(/\+\s*(\d+)\s*d/) * 24 + g(/\+\s*(\d+)\s*h/) + g(/\+\s*(\d+)\s*m(?:in)?\b/) / 60; };
// «cooked dinner (1h)» · «30m» · «8 hours» -> hours (0 when none is written)
export function durationOf(v) {
    const t = String(v).toLowerCase();
    const h = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours|시간)\b/), m = t.match(/(\d+)\s*(?:m|min|mins|minutes|분)\b/);
    return (h ? +h[1] : 0) + (m ? +m[1] / 60 : 0);
}
// a line that holds several doings: «coffee and bread» · «커피 마시고 빵 먹음» · «a, b / c» -> pieces
export function pieces(v) {
    return String(v).split('|')[0].split(/\s*(?:,|\/|;|\band then\b|\band\b|\bthen\b|그리고|하고\s|고\s+(?=\S)|며\s+(?=\S))\s*/i).map((x) => x.trim()).filter((x) => x.length >= 2);
}
// 조사: 받침이 있으면 앞, 없으면 뒤. Latin names by their sound (Kalen이 · Mira가).
export function josa(w, pair) {
    const t = String(w ?? '').trim(), [a, b] = { 이가: ['이', '가'], 을를: ['을', '를'], 은는: ['은', '는'], 와과: ['과', '와'], 으로: ['으로', '로'] }[pair] ?? ['', ''];
    const last = t.at(-1) ?? '', c = last.charCodeAt(0) - 0xac00;
    let has;
    if (c >= 0 && c < 11172) has = c % 28 !== 0 && !(pair === '으로' && c % 28 === 8);
    else if (/[a-z]/i.test(last)) has = /(?:[bcdgkmnpqt]|ng|ck|ll)$/i.test(t) && !/e$/i.test(t);
    else if (/\d/.test(last)) has = /[013678]$/.test(t);
    else has = false;
    return `${t}${has ? a : b}`;
}
export function hashOf(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = (typeof seed === 'number' ? seed : hashOf(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// money in the world's own word: 「12,000원」 · 「30 조개」
export const money = (n, unit = '') => `${Number(n).toLocaleString('en-US')}${unit ? (/^[a-z$€£¥₩]/i.test(unit) ? ` ${unit}` : unit) : ''}`;
// the lowest pay of an hour in this world: what was read, else by the money word, else a plain 10
export function basePay(env, seen = 0) {
    let m = {}; try { m = env?.world?.('money') ?? {}; } catch (e) { m = {}; }
    if (m.pay > 0) return m.pay;
    // 5.1.1 the world not read: the wallet's own word, else the size of the money already written («=30000» is won-like)
    let w = null; try { w = env?.peek?.('wallet'); } catch (e) { w = null; }
    const u = String(m.unit || w?.unit || '');
    if (!u) { const big = Math.max(Number(seen) || 0, Math.abs(Number(w?.cash) || 0), ...(w?.log ?? []).map((x) => Math.abs(Number(x?.d) || 0))); if (big >= 5000) return 10000; if (big >= 500) return 1000; }
    return /원|₩|krw/i.test(u) ? 10000 : /円|엔|yen/i.test(u) ? 1000 : /달러|\$|usd/i.test(u) ? 12 : 10;
}
// cut to n letters without leaving half an emoji
export const cut = (s, n) => { const a = Array.from(String(s ?? '')); return a.length <= n ? a.join('') : `${a.slice(0, n).join('')}…`; };
// a name for the newest story day (clock hours -> day number)
export const dayOf = (clock) => Math.floor((clock ?? 0) / 24);
// Story time for an app that counts days: the clock starts in the morning (08:00 of day 0). A «time» line moves it by
// hours (+20h, +2d; 5.1.1: as many as written, up to a month), and a new morning after an evening or night
// starts the next day even when no hours were written. -> how many nights went by
const MORN = /\b(?:dawn|morning)\b|새벽|아침/i, LATE = /\b(?:evening|night|midnight)\b|저녁|밤|한밤/i;
export function advance(S, v) {
    const t = String(v), before = dayOf(S.clock ??= 8);
    const h = hoursOf(t);
    S.clock += h;
    if (!h && MORN.test(t) && LATE.test(S.tod ?? '')) S.clock = (dayOf(S.clock) + 1) * 24 + 7;
    if (MORN.test(t) || LATE.test(t)) S.tod = (t.match(MORN) ?? t.match(LATE))[0];
    return Math.max(0, dayOf(S.clock) - before);
}

// 📌 고정 명단 (4.22): the fixed roster. Only the people on it are recorded, updated and shown. Pure — no DOM, no call.
// A line the reader writes about anyone else is not kept at all; lines already recorded about someone who is not on
// the roster stay in the chat's data but are passed over when the ledger is added up, so ticking that person again
// brings everything back. The person's own character is always allowed.
import { resolve, bare, WITH_SPLIT } from './names.js';

const NOBODY = /^(?:\(?(?:none|nobody|no one|alone|empty)\)?)$/i;
const ME = /^(?:\{\{user\}\}|user|you|the user|me|나|너|당신|player|protagonist)$/i;
// where the names sit in a line: A>B=… · A-B=… · Name=… · a list
export const PAIR = ['touch', 'move', 'feel', 'refuse', 'yield', 'press', 'aside', 'call', 'lie', 'owe'];
export const ONE = ['lead', 'wear', 'body', 'mark', 'carry', 'pos', 'npc', 'gone', 'know', 'role', 'alias', 'seed'];
// 4.25 how many people a chat's first roster holds (the main ones); more are added by hand
export const ROSTER_START = 3;
export const PERSON_KEYS = new Set(['with', 'tie', ...PAIR, ...ONE]);
const lhs = (v) => { const s = String(v), i = s.indexOf('='); return i < 0 ? s : s.slice(0, i); };
const listOf = (v) => String(v).replace(/^\s*=\s*/, '').split(WITH_SPLIT).map((x) => x.trim()).filter(Boolean);
// every name a line is about (the reader's own spelling)
export function namesIn(k, v) {
    if (!PERSON_KEYS.has(k)) return [];
    if (k === 'with') return listOf(v).map((x) => x.replace(/^[+-]\s*/, '').trim()).filter((n) => n && !NOBODY.test(n));
    if (k === 'tie') return lhs(v).split(/\s*-\s*/).map(bare).filter(Boolean);
    if (PAIR.includes(k)) return lhs(v).split('>').map(bare).filter(Boolean);
    return [bare(lhs(v))].filter(Boolean);
}
// names: the roster · user: the person's own character · alias: the person's «같은 사람» table (lower-case -> name)
// -> (k, v) => the line's value (a «with» list may come back shorter) or null (not kept / not counted)
export function gate(names, { user = '', alias = {}, out = null } = {}) {
    const list = [...new Set((names ?? []).map((n) => String(n ?? '').trim()).filter(Boolean))];
    const me = String(user ?? '').trim().toLowerCase();
    const ok = (n) => { const t = bare(n); return !t || ME.test(t) || (me && t.toLowerCase() === me) || resolve(list, t, alias) != null; };
    return (k, v) => {
        if (!PERSON_KEYS.has(k)) return v;
        if (k === 'with') {
            const m = String(v).match(/^(\s*=?\s*)(.*)$/s), all = /=/.test(m[1]);
            const kept = listOf(m[2]).filter((p) => { const n = p.replace(/^[+-]\s*/, '').trim(); const y = NOBODY.test(n) || ok(n); if (!y && out && !/^-/.test(p.trim())) { try { out(bare(n)); } catch (e) { /* only an offer */ } } return y; });
            if (!kept.length) return all ? '=none' : null;
            return `${m[1]}${kept.join(', ')}`;
        }
        return namesIn(k, v).every(ok) ? v : null;
    };
}
export const onRoster = (names, name, opts = {}) => gate(names, opts)('npc', `${name}=x`) != null;
// one line for the reader (English; said once, among the rules)
// 4.24 «with» still names everyone physically present: the names off the roster are dropped from the line as before
// (nothing about them is saved), but they are offered to the person for this session as «명단 밖», to add with one tap.
// Before, a card whose name is a title (a world, a café) and not a person left the real character off for good, unseen.
export const rosterRule = (names, user = '') => `People: write lines only about ${[...names, ...(user && !names.includes(user) ? [user] : [])].join(', ') || '(nobody yet)'}. Everyone else is ignored: no other line may name them. Only "with" lists everyone physically present, these names or not.`;
// everyone the unfiltered ledger knows: -> names, in the order they were met
export function knownIn(S = {}, user = '') {
    const out = [], me = String(user ?? '').trim().toLowerCase();
    const add = (n) => { const t = bare(n); if (t && t.length <= 40 && !ME.test(t) && !NOBODY.test(t) && t.toLowerCase() !== me && !out.includes(t)) out.push(t); };
    for (const n of Object.keys(S.people?.list ?? {})) add(n);
    for (const n of S.scene?.with ?? []) add(n);
    for (const p of Object.values(S.bonds?.pairs ?? {})) { add(p?.a); add(p?.b); }
    for (const k of Object.keys(S.heart?.d ?? {})) for (const n of k.split('>')) add(n);
    for (const n of Object.keys(S.look?.who ?? {})) add(n);
    return out;
}

// 5.0.1 the card's own character, read from its description when the card's title is not a person's name
// («시험 · 표류 섬», «My Cafe Story»): «{{char}}: 미로 하젠, 40세…» or «Name: …» / «이름: …».
// -> { names: what goes on the roster (the name the story will use), alias: { 'full name (lower case)': name } }
const HANGUL = /^[가-힣]+$/;
export function cardCast(desc = '', title = '') {
    const d = String(desc ?? ''), out = { names: [], alias: {} };
    const m = d.match(/\{\{char\}\}\s*[:：]\s*([^\n,，(（:：]{1,30})/i) ?? d.match(/(?:^|\n)\s*(?:name|이름|character)\s*[:：]\s*([^\n,，(（]{1,30})/i);
    if (!m) return out;
    let full = m[1].replace(/\s*\d+\s*(?:세|살|years? old)?\s*$/i, '').replace(/[「」『』"“”'.]+/g, '').trim();
    if (!full || full.split(/\s+/).length > 3 || /\{\{|\}\}/.test(full)) return out;
    if (String(title).trim() === full) return out;
    const parts = full.split(/\s+/);
    // what the story calls them: a Korean three- or four-letter name without a space drops the family name (한도윤 → 도윤);
    // a spaced name in Hangul keeps its first word (미로 하젠 → 미로); a Latin-letter name stays whole (it matches by words)
    let short = full;
    if (parts.length === 1 && HANGUL.test(full) && full.length >= 3 && full.length <= 4) short = full.slice(-2);
    else if (parts.length > 1 && parts.every((p) => HANGUL.test(p))) short = parts[0];
    out.names.push(short);
    if (short !== full) out.alias[full.toLowerCase()] = short;
    return out;
}

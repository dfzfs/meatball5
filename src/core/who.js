// 👥 누구 상태 (5.0): whose state the personal apps keep. Pure — no DOM, no call.
//
// Per chat (store.who): mode 'me' (the default: only the person's own character), 'one' (one other character takes the
// place of the person's own — the person is directing), 'many' (the person's own character and up to three more, each
// with a state of their own; «나는 빼기» leaves the person's own out).
//
// An app marks itself `personal: true` (wallet, bag, body, skills …). Its whole state is then kept once per person.
// The reader starts a line about someone else with «Name> » («got: 달래> 솔방울 ×2»); a line with no name is the main
// person's. Lines of apps that are not personal are never split: a place «loc: 큰길 > 빵집» uses «>» for itself.
import { resolve, bare } from './names.js';

export const MODES = ['me', 'one', 'many'];
export const MAX_OTHERS = 3;

// store.who -> { mode, people, noMe } (always well formed)
export function whoOf(store) {
    const w = store?.who ?? {};
    const mode = MODES.includes(w.mode) ? w.mode : 'me';
    const people = [...new Set((Array.isArray(w.people) ? w.people : []).map((n) => bare(n)).filter((n) => n && n.length <= 40))];
    if (mode === 'me') return { mode, people: [], noMe: false };
    if (mode === 'one') return people.length ? { mode, people: people.slice(0, 1), noMe: true } : { mode: 'me', people: [], noMe: false };
    const noMe = !!w.noMe && people.length > 0;
    return people.length ? { mode, people: people.slice(0, MAX_OTHERS), noMe } : { mode: 'me', people: [], noMe: false };
}

// The main person (whose state is S[app]) and the others (each with a state of their own).
// -> { main: name, others: [names], all: [names] }
export function cast(who, user = '') {
    const w = who?.mode ? who : whoOf({ who });
    const u = String(user ?? '').trim();
    if (w.mode === 'one') return { main: w.people[0], others: [], all: [w.people[0]], user: u };
    if (w.mode === 'many') {
        const ppl = w.people.filter((n) => n.toLowerCase() !== u.toLowerCase());
        if (w.noMe) return { main: ppl[0], others: ppl.slice(1), all: ppl, user: u };
        return { main: u, others: ppl, all: [u, ...ppl].filter(Boolean), user: u };
    }
    return { main: u, others: [], all: u ? [u] : [], user: u };
}

const HEAD = /^\s*([^>=|:\n]{1,40}?)\s*>\s*([\s\S]+)$/;
// The line value of a personal app -> { to: name|'' (''= the main person), v } or null (someone not followed: dropped).
// Only called while someone besides the person's own character is followed (the reader is told to name them then).
// `known` (optional): every person the story knows. A «Name>» of anyone not followed is dropped; a long or counted head
// («2 > 1») stays part of the value.
export function split(v, c, known = [], alias = {}) {
    const s = String(v ?? ''), m = s.match(HEAD);
    if (!m) return { to: '', v: s };
    const name = bare(m[1]);
    if (c.main && resolve([c.main], name, alias)) return { to: '', v: m[2].trim() };
    const hit = resolve(c.others, name, alias);
    if (hit) return { to: hit, v: m[2].trim() };
    if (/^(?:\{\{user\}\}|user|you|me|나|너|당신)$/i.test(name)) return !c.user || c.main === c.user ? { to: '', v: m[2].trim() } : null;
    if (c.user && name.toLowerCase() === c.user.toLowerCase()) return null;   // the person's own character, not followed now
    // someone else: a known person, or anything short that reads as a name (no count in it) — not followed, so dropped
    if (resolve(known, name, alias) || (name.length <= 24 && name.split(/\s+/).length <= 3 && !/[\d×]/.test(name))) return null;
    return { to: '', v: s };
}

// The one rule the reader gets while more than the person's own character is followed (keys: the personal keys asked).
export function whoRule(c, keys = []) {
    if (!c?.others?.length || !keys.length) return '';
    const list = keys.join(', ');
    return `Lines of ${list} are kept per person. A line about ${c.others.join(' or ')} starts with that name and «>» (${keys[0]}: ${c.others[0]}> …). A line with no name is about ${c.main}. Whenever the text shows one of these things for ${c.others.join(' or ')} too (a feeling on the face, eating, tiredness, something given or taken), write that person's own line as well — they are followed as closely as ${c.main}. Leave out anyone else.`;
}
// While one other character takes the person's place: the personal apps speak about them.
export const mainRule = (c, user) => (c && c.main && user && c.main !== user ? `The tracked character is ${c.main} (not ${user}): personal lines are about ${c.main}.` : '');

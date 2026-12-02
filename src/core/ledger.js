// The shared ledger: every app's state, rebuilt from the chat in order. Nothing is stored as a running total,
// so swipes, deletions, edits and branches are always right — the state is whatever the chat on screen adds up to.
import { fingerprint, isReply, isStory, isHidden, body } from './text.js';
import { meToUser } from './parse.js';
import { split } from './who.js';

// chat: messages · records: { fingerprint: { L: [[key, value, quote?], ...] } } · fixes: { fingerprint: [[key, value], ...] } · reg: active apps
// -> { appId: state }
// who (optional, 5.0 👥 누구 상태): { c: cast(…), known: [names], alias } — a `personal` app keeps one state per person:
// S[app] is the main person's, S._per[app][name] each other person's (made by the app's own start, with env.user = name).
export function fold({ chat = [], records = {}, fixes = {}, reg, envOf = () => ({}), upto = Infinity, each = null, allow = null, plain = false, who = null, skip = null }) {
    const S = {};
    const others = who?.c?.others ?? [];
    const per = {};   // appId -> { name -> state }
    const perEnv = new Map();
    const envFor = (id, name) => { const key = `${id}@${name}`; let e = perEnv.get(key); if (e === undefined) { e = { ...envOf(id), user: name, who: name }; perEnv.set(key, e); } return e; };
    const stateFor = (app, name) => { const a = (per[app.id] ??= {}); if (!(name in a)) { try { a[name] = app.start ? app.start(envFor(app.id, name)) : {}; } catch (e) { a[name] = {}; } } return a[name]; };
    // -> [[state, value, env]] the line goes to (none = dropped)

    // one env per app for the whole sum (building one walks the chat; nothing in it changes while we add up)
    const envs = new Map(), make = envOf;
    envOf = (id) => { let e = envs.get(id); if (e === undefined) { e = make(id); envs.set(id, e); } return e; };
    for (const app of reg.list()) { try { S[app.id] = app.start ? app.start(envOf(app.id)) : {}; } catch (e) { S[app.id] = {}; } }
    const n = Math.min(chat.length, upto);
    for (let i = 0; i < n; i++) {
        const m = chat[i];
        if (!isStory(m)) continue;   // hidden replies still count: hiding only takes them out of the prompt
        const fp = fingerprint(m);
        // what the reader recorded for this reply, then what the person corrected by hand on it
        const own = records[fp]?.L ?? [], hand = fixes[fp] ?? [];
        const lines = [...own, ...hand];
        for (let li = 0; li < lines.length; li++) {
            const [k, v0, q] = lines[li], byHand = li >= own.length;   // (5.0: an app may tell a tap from the reader's line)
            const app = reg.ownerOf(k);
            if (!app?.reduce) continue;   // the app that owned this key is off: its lines are simply not counted
            // older records may name the person's own character «당신» / «you»: read as their name (see parse.meToUser)
            let v = v0;
            try { v = meToUser(k, v0, envOf(app.id)?.user ?? ''); } catch (e) { v = v0; }
            if (v == null) continue;
            // 📌 고정 명단: a line about someone who is not on the roster stays in the data but is not counted
            if (allow) { try { v = allow(k, v); } catch (e) { /* counted as written */ } if (v == null) continue; }
            // 「이미 셈함」: the story repeating what a tap already counted (src/core/tapped.js)
            if (skip && skip(k, v, i, byHand)) continue;
            // 👥 the person a personal line is about (the owner decides; a personal watcher follows the same person)
            let to = '', val = v;
            if (app.personal && who) { const r = split(v, who.c, who.known ?? [], who.alias ?? {}); if (!r || (r.to && !others.includes(r.to))) continue; to = r.to; val = r.v; }
            // 5.0 a reduce may hand back lines for other apps (a wage for 💰, materials used up in 🎒): [[key, value], …].
            // They are counted right here, once, for the same person; what those apps hand back is not followed further.
            const pass = (from, out) => {
                if (!Array.isArray(out)) return;
                for (const [k2, v2] of out.slice(0, 12)) {
                    const own = reg.ownerOf(k2);
                    const hear = [own, ...reg.watchers(k2)].filter((a) => a?.reduce && a.id !== from);
                    for (const a of hear) {
                        const [st, env] = a.personal && to ? [stateFor(a, to), envFor(a.id, to)] : [S[a.id], envOf(a.id)];
                        try { a.reduce(st, { k: k2, v: String(v2), q: '', i, derived: true, from, watched: a !== own }, env); } catch (e) { /* same */ }
                    }
                }
            };
            for (const [st, vv, env] of to ? [[stateFor(app, to), val, envFor(app.id, to)]] : [[S[app.id], val, envOf(app.id)]]) { try { pass(app.id, app.reduce(st, { k, v: vv, q: q ?? '', i, hand: byHand }, env)); } catch (e) { /* one bad line never breaks the ledger */ } }
            for (const w of reg.watchers(k)) {
                // a personal watcher hears a personal owner's line for that person; anything else as written
                const [st, vv, env] = w.personal && to ? [stateFor(w, to), val, envFor(w.id, to)] : w.personal && app.personal ? [S[w.id], val, envOf(w.id)] : [S[w.id], v, envOf(w.id)];
                try { pass(w.id, w.reduce(st, { k, v: vv, q: q ?? '', i, watched: true, hand: byHand }, env)); } catch (e) { /* same */ }
            }
        }
        if (each) { try { each(i, S); } catch (e) { /* a watcher never breaks the ledger */ } }   // the states as they stand after message i
    }
    // ✏️ what the person set by hand on the screen (kept in the app's own data, no model call): laid over the sum
    // (also when the reader gets the state before a reply, so it judges from the corrected values)
    if (!plain) for (const app of reg.list()) { if (app.adjust) { try { app.adjust(S[app.id], envOf(app.id)); } catch (e) { /* optional */ } } }
    // every followed person has a state in every personal app, even before a line about them
    if (who && others.length) { for (const app of reg.list()) if (app.personal) for (const n of others) stateFor(app, n); S._per = per; }
    return S;
}

// Replies that still have no record, newest first. `max` keeps an old, never-read chat from causing a burst of calls.
export function pending({ chat = [], records = {}, max = 2 }) {
    const out = [];
    for (let i = chat.length - 1; i >= 0 && out.length < max; i--) {
        const m = chat[i];
        if (!isReply(m)) continue;
        const fp = fingerprint(m);
        if (records[fp]) break;   // everything older than the newest read reply is left alone (read on request only)
        let user = '';
        for (let j = i - 1; j >= 0; j--) { if (chat[j].is_user && (!chat[j].is_system || isHidden(chat[j]))) { user = chat[j].mes ?? ''; break; } if (isStory(chat[j])) break; }
        out.push({ i, fp, reply: body(m.mes), user });
    }
    return out;
}

// Records of replies that no longer exist anywhere in the chat (not even as a swipe) are dropped.
export function prune(records, chat, keep = 400, st = null) {
    const live = new Set();
    for (const m of chat) {
        if (!m || m.is_user) continue;
        live.add(fingerprint(m));
        for (const s of m.swipes ?? []) live.add(fingerprint({ name: m.name, mes: s }));
    }
    const dead = Object.keys(records).filter((fp) => !live.has(fp));
    dead.sort((a, b) => (records[a].t ?? 0) - (records[b].t ?? 0));
    const cut = dead.slice(0, Math.max(0, dead.length - keep));   // a few dead ones are kept: an undo or a re-import brings them back
    for (const fp of cut) delete records[fp];
    // corrections and retry counters of replies that are gone go with them
    if (st) for (const side of [st.fix, st.tries]) if (side) for (const fp of Object.keys(side)) if (!live.has(fp) && !records[fp]) delete side[fp];
    return cut.length;
}

// Every reply without a record, oldest first (for reading a whole chat on request).
export function unread({ chat = [], records = {} }) {
    const out = [];
    chat.forEach((m, i) => {
        if (!isReply(m)) return;
        const fp = fingerprint(m);
        if (records[fp]) return;
        let user = '';
        for (let j = i - 1; j >= 0; j--) { if (chat[j].is_user && (!chat[j].is_system || isHidden(chat[j]))) { user = chat[j].mes ?? ''; break; } if (isStory(chat[j])) break; }
        out.push({ i, fp, reply: body(m.mes), user });
    });
    return out;
}

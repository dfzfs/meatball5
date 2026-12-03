// 👥 누구 상태 on screen (5.0): the chooser in 설정 › 인물, and the name row above whatever shows a personal state
// (panel 「나」, a personal app's window, a chat card). Drawing only — the rules live in src/core/who.js.
import { MAX_OTHERS, MODES } from '../core/who.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// the people one may follow: the roster (or everyone known), never the person's own character
export function candidates(E) {
    const user = E.host.names().user;
    let list = [];
    try { list = E.roster() ?? E.known(); } catch (e) { list = []; }
    // 5.0.1 a card title that is not a person («시험 · 표류 섬») is left out once the card's character is known by name
    let title = ''; try { title = E.host.cardCast?.()?.names?.length ? E.host.names().char : ''; } catch (e) { title = ''; }
    return [...new Set(list)].filter((n) => n && n !== user && n !== title).slice(0, 24);
}

// The card in 설정 › 인물
export function whoCard(E, kit) {
    // as saved (a mode with nobody picked yet still shows its list, so one can pick)
    const raw = E.host.store(false)?.who ?? {};
    const w = { mode: MODES.includes(raw.mode) ? raw.mode : 'me', people: Array.isArray(raw.people) ? raw.people : [], noMe: !!raw.noMe };
    const user = E.host.names().user || '내 캐릭터', ppl = candidates(E);
    const seg = [['me', '나'], ['one', '한 사람'], ['many', '여럿']].map(([v, n]) => `<button class="${w.mode === v ? 'on' : ''}" data-whomode="${v}">${n}</button>`).join('');
    const picked = new Set(w.people);
    const chips = ppl.length
        ? `<div class="mb4-chips">${ppl.map((n) => `<button class="mb4-chipbtn${picked.has(n) ? ' on' : ''}" data-whoname="${esc(n)}" aria-pressed="${picked.has(n)}">${esc(n)}</button>`).join('')}</div>`
        : kit.hint('아직 고를 사람이 없어요. 이야기에 사람이 나오거나 📌 고정 명단에 넣으면 여기 떠요.');
    // a name not in the list yet (a new chat, or a card whose name is not the person's): type it in
    const add = `<div class="mb4-row" style="display:flex;gap:6px;margin-top:6px"><input class="text_pole" data-whoadd placeholder="이름 직접 적기" style="flex:1;min-width:0"><button class="mb4-btn ghost" data-whoaddgo>넣기</button></div>`;
    const help = {
        me: `가방 · 지갑 · 몸과 마음 같은 내 상태는 ${esc(user)} 것만 세요.`,
        one: `${esc(user)} 대신 고른 한 사람의 상태를 세요. 내가 디렉터일 때 좋아요.`,
        many: `${esc(user)}와 고른 사람(${MAX_OTHERS}명까지)이 상태를 따로 가져요. 이름을 누르면 그 사람 것이 보여요.`,
    }[w.mode];
    return kit.card('👥 누구 상태', `<div class="mb4-seg">${seg}</div>
        ${w.mode === 'me' ? '' : `<label class="mb4-label">${w.mode === 'one' ? '누구 대신' : `같이 셀 사람 (${MAX_OTHERS}명까지)`}</label>${chips}${add}`}
        ${w.mode === 'many' ? `<label class="mb4-switch"><input type="checkbox" data-whonome ${w.noMe ? 'checked' : ''}><span>나는 빼기</span></label>` : ''}
        ${kit.hint(`${help} 채팅마다 따로 정해요.`)}`);
}

export function wireWho(el, E, done = () => {}) {
    const cur = () => { const r = E.host.store(false)?.who ?? {}; return { mode: MODES.includes(r.mode) ? r.mode : 'me', people: Array.isArray(r.people) ? r.people : [], noMe: !!r.noMe }; };
    const set = (w) => { E.setWho(w); done(); };
    el.querySelectorAll('[data-whomode]').forEach((b) => b.addEventListener('click', () => {
        const w = cur(), mode = b.dataset.whomode;
        if (mode === w.mode) return;
        // keep the people already picked; 'one' keeps the first; picking nobody yet stays saved as that mode with no one
        E.host.store(true).who = { mode, people: mode === 'one' ? w.people.slice(0, 1) : w.people, noMe: mode === 'many' && w.noMe };
        E.touch(); E.host.saveChat(); done();
    }));
    el.querySelectorAll('[data-whoname]').forEach((b) => b.addEventListener('click', () => {
        const raw = E.host.store(true).who ?? {}, mode = raw.mode === 'one' || raw.mode === 'many' ? raw.mode : 'many';
        const n = b.dataset.whoname, list = Array.isArray(raw.people) ? raw.people.filter(Boolean) : [];
        let people = list.includes(n) ? list.filter((x) => x !== n) : mode === 'one' ? [n] : [...list, n].slice(-MAX_OTHERS);
        set({ mode, people, noMe: !!raw.noMe });
    }));
    const addName = () => {
        const box = el.querySelector('[data-whoadd]'), n = String(box?.value ?? '').trim().replace(/[>|:]/g, '').slice(0, 30);
        if (!n || n === E.host.names().user) return;
        const raw = E.host.store(true).who ?? {}, mode = raw.mode === 'one' ? 'one' : 'many', list = Array.isArray(raw.people) ? raw.people.filter((x) => x && x !== n) : [];
        set({ mode, people: mode === 'one' ? [n] : [...list, n].slice(-MAX_OTHERS), noMe: !!raw.noMe });
    };
    el.querySelector('[data-whoaddgo]')?.addEventListener('click', addName);
    el.querySelector('[data-whoadd]')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addName(); } });
    el.querySelector('[data-whonome]')?.addEventListener('change', (e) => { const w = cur(); set({ ...w, noMe: e.target.checked }); });
}

// The name row: shown only while more than one person is followed. `on` = the name on show ('' = the main person).
export function whoBar(E, on = '') {
    const { c } = E.who();
    if (!c.others.length) return '';
    const names = [c.main, ...c.others];
    return `<div class="mb4-whobar" role="tablist" aria-label="누구 상태" style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px">${names.map((n, i) => { const v = i ? n : ''; const sel = (on || '') === v; return `<button role="tab" class="mb4-chipbtn${sel ? ' on' : ''}" aria-selected="${sel}" data-whopick="${esc(v)}">${esc(n)}</button>`; }).join('')}</div>`;
}
export const wireWhoBar = (el, pick) => el.querySelectorAll('[data-whopick]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); pick(b.dataset.whopick); }));

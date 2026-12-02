// 🌍 세계 읽기 on screen (5.0): 설정 › 🌍 세계 — read this chat's world (one model call on a tap), see the lists,
// change them as JSON, or go back to the plain ones. The rules live in src/core/world.js.
import { wanted, worldPrompt, parseWorld, cleanPart, keep, isRead, worldOf } from '../core/world.js';
import { ctx, store, saveChat, toast } from '../st/host.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LABEL = { money: '💰 돈', jobs: '💼 일', classes: '⚔ 클래스', skills: '✨ 기술', materials: '🪵 재료', recipes: '🔨 만들 것', crops: '🌱 작물', animals: '🐔 동물', foes: '👾 몬스터', threat: '☣ 위협', gear: '🛡 장비 종류', utilities: '🚰 수도 · 전기', season: '🍂 계절' };
const SEASON = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };

// one line about a part, for the person
export function partLine(s, v) {
    if (v == null) return '';
    if (s === 'money') return v.unit ? `${v.unit}${v.pay ? ` · 가장 낮은 벌이 한 시간 ${v.pay}` : ''}` : '이야기의 돈 그대로';
    if (s === 'threat') return `${v.name}${v.infects ? ` · ${v.infection || '감염'}` : ' · 감염 없음'}`;
    if (s === 'utilities') return v.modern ? `수도 ${v.water ? '나옴' : '끊김'} · 전기 ${v.power ? '들어옴' : '끊김'}` : '원래 없는 세계';
    if (s === 'season') return SEASON[v] ?? '정하지 않음';
    if (s === 'gear') return v.map((g) => `${{ weapon: '무기', armor: '방어구', trinket: '장신구', tool: '도구' }[g.slot]} ${g.words.slice(0, 3).join(' · ')}`).join(' / ');
    if (Array.isArray(v)) return v.length ? v.slice(0, 6).map((x) => `${x.icon ?? ''}${x.name}`).join(' · ') + (v.length > 6 ? ` 외 ${v.length - 6}` : '') : '없음';
    return '';
}

// the card and the recent story (what the person reads: a translation when one is shown)
export function storyNow() {
    try {
        const c = ctx(), ch = c.characters?.[c.characterId] ?? {};
        const card = [ch.description, ch.scenario, ch.personality].filter(Boolean).join('\n');
        const story = (c.chat ?? []).filter((m) => !m.is_system).slice(-10).map((m) => `${m.is_user ? 'USER' : m.name}: ${m.extra?.display_text || m.mes}`).join('\n');
        return { card, story };
    } catch (e) { return { card: '', story: '' }; }
}

// One model call. -> the parts that were read ([] when nothing came back)
export async function readWorld(E, parts = wanted(E.reg.list())) {
    if (!parts.length) return [];
    const { card, story } = storyNow();
    const text = await E.ask(worldPrompt(parts, card, story), 2600).catch(() => '');
    const got = parseWorld(parts, text);
    if (!got) return [];
    keep(store(true), got); saveChat(); E.touch(); E.refresh();
    return Object.keys(got);
}

let editing = false;
export function worldCard(E, kit) {
    const st = store(false), parts = wanted(E.reg.list());
    if (!parts.length) return kit.card('🌍 세계', kit.hint('세계 목록을 쓰는 앱(게임 앱 · 직업 · 기술 · 제작 …)이 켜지면 여기서 이 채팅의 세계를 읽어요.'));
    const read = parts.filter((s) => isRead(st, s));
    const rows = parts.map((s) => `<div class="mb4-row"><span class="mb4-row-k">${esc(LABEL[s] ?? s)}${isRead(st, s) ? '' : ' <small>(기본)</small>'}</span><span class="mb4-row-v">${esc(partLine(s, worldOf(st, s)))}</span></div>`).join('');
    const json = editing ? `<textarea class="mb4-input" data-wjson rows="12" spellcheck="false">${esc(JSON.stringify(Object.fromEntries(parts.map((s) => [s, worldOf(st, s)])), null, 1))}</textarea>
        <div class="mb4-btnrow"><button class="mb4-btn" data-wsave>저장</button><button class="mb4-btn ghost" data-wcancel>그만</button></div>` : '';
    return kit.card('🌍 세계', `${kit.hint(read.length ? `이 채팅의 세계에서 읽은 목록이에요 (${read.length}/${parts.length}).` : '아직 안 읽었어요. 지금은 어디에나 맞는 기본 목록을 써요.')}
        ${rows}${json}
        <button class="mb4-btn wide" data-wread>${read.length ? '🔄 다시 읽기' : '🌍 세계 읽기'} (AI 1번)</button>
        ${editing ? '' : '<button class="mb4-btn ghost wide" data-wedit>✏️ 직접 고치기 (JSON)</button>'}
        ${read.length ? '<button class="mb4-btn ghost wide" data-wreset>기본 목록으로</button>' : ''}
        ${kit.hint('카드와 최근 이야기를 읽어 그 세계의 돈 · 일 · 재료 · 몬스터 같은 이름을 정해요. 그 뒤로는 AI를 더 부르지 않아요.')}`);
}

export function wireWorld(el, E, done = () => {}) {
    el.querySelector('[data-wread]')?.addEventListener('click', async (ev) => {
        const b = ev.currentTarget, was = b.textContent;
        b.disabled = true; b.textContent = '읽는 중…';
        let got = [];
        try { got = await readWorld(E); } catch (e) { got = []; }
        // a failed call gives the button back (it never stays on «읽는 중»)
        b.disabled = false; b.textContent = was;
        toast(got.length ? `세계를 읽었어요: ${got.map((s) => LABEL[s] ?? s).join(', ')}` : '읽지 못했어요. 잠시 뒤에 다시 눌러 주세요.', got.length ? 'info' : 'warning');
        if (got.length) done();
    });
    el.querySelector('[data-wedit]')?.addEventListener('click', () => { editing = true; done(); });
    el.querySelector('[data-wcancel]')?.addEventListener('click', () => { editing = false; done(); });
    el.querySelector('[data-wsave]')?.addEventListener('click', () => {
        let o; try { o = JSON.parse(el.querySelector('[data-wjson]').value); } catch (e) { toast('JSON 모양이 아니에요.', 'warning'); return; }
        const got = {};
        for (const s of wanted(E.reg.list())) { const v = cleanPart(s, o?.[s]); if (v != null) got[s] = v; }
        if (!Object.keys(got).length) { toast('쓸 수 있는 칸이 없어요.', 'warning'); return; }
        keep(store(true), got); saveChat(); editing = false; E.touch(); E.refresh(); done();
    });
    el.querySelector('[data-wreset]')?.addEventListener('click', () => { const st = store(false); if (st) delete st.world; saveChat(); E.touch(); E.refresh(); done(); });
}

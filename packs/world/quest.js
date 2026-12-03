// 📜 의뢰 (5.0, beside 📰 소식): a board of requests from this world. Taking one opens a progress line («들쥐 2/4»)
// that fights (❤️ 수치's «fight») and things kept (🎒 «got») move by themselves. A request taken and done in the same
// reply counts; a «completed» in other words closes the one that is open. Rewards go to 💰 and 🎒 as lines of their
// own. Names are matched against this world's lists (spaces and English plurals do not matter). Key «quest».
import { normName, findNamed } from '../../src/core/world.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (s, n) => { const a = Array.from(String(s ?? '').trim()); return a.length <= n ? a.join('') : a.slice(0, n).join(''); };
const KILL = /defeat|kill|slay|slew|beat|hunt|exterminat|처치|사냥|퇴치|잡기|물리치|쓰러뜨/i;
// «들쥐 4마리 처치» · «defeat 5 cave rats» · «약초 6개 모으기» -> { target, n, kind: 'kill'|'get'|'do' }
export function goalOf(goal) {
    const t = String(goal ?? '').trim();
    const m = t.match(/(\d+)\s*(?:마리|개|명|포기|송이|줌)?/), n = m ? Math.max(1, Math.min(99, +m[1])) : 1;
    const kind = KILL.test(t) ? 'kill' : /collect|gather|bring|find|get|모으|구해|가져|찾아|채집/i.test(t) ? 'get' : 'do';
    const target = t.replace(/\d+\s*(?:마리|개|명|포기|송이|줌)?/g, ' ').replace(/\b(?:defeat|kill|slay|hunt|collect|gather|bring|find|get|the|of|some)\b/gi, ' ').replace(/(?:처치|사냥|퇴치|잡기|물리치기|모으기|구해 오기|가져오기|찾기|채집)(?:하기)?/g, ' ').replace(/\s+/g, ' ').trim();
    return { target: cut(target, 20), n, kind };
}
// «accepted: 들판 정리 | 들쥐 4마리 처치» · «progress: …» · «completed: … | 300 골드, 약초 포션» · «failed: …»
export function questLine(v) {
    const [head, ...rest] = String(v).split('|').map((x) => x.trim());
    const m = head.match(/^(accepted|took|받음|수락|progress|진행|completed|done|finished|완료|해냄|failed|gave up|실패|포기)\s*[:：]\s*(.+)$/i);
    if (!m) return null;
    const w = m[1].toLowerCase();
    const kind = /^(?:accepted|took|받음|수락)$/.test(w) ? 'open' : /^(?:progress|진행)$/.test(w) ? 'step' : /^(?:failed|gave up|실패|포기)$/.test(w) ? 'fail' : 'done';
    return { kind, name: cut(m[2], 24), more: rest.join(' | ') };
}
// «defeated 3 cave rats» -> [name, n] (a fight line)
const beaten = (v) => { const t = String(v); const m = t.match(/(?:defeated|killed|beat|slew|slain|처치|물리쳤|쓰러뜨렸|해치웠)\s*(\d+)?\s*(?:마리\s*)?(.+)$/i) ?? t.match(/(\d+)?\s*(?:마리\s*)?(.+?)\s*(?:을|를)?\s*(?:처치|물리쳤|쓰러뜨렸|해치웠)/); return m ? [m[2].trim(), Math.max(1, +(m[1] ?? 1))] : null; };
const sameThing = (a, b, list = []) => { const x = normName(a), y = normName(b); if (!x || !y) return false; if (x === y || x.includes(y) || y.includes(x)) return true; const f = findNamed(list, a); return !!f && normName(f.name) === normName(findNamed(list, b)?.name ?? ''); };
// «300 골드, 약초 포션» -> lines for 💰 and 🎒
function rewardLines(more) {
    const out = [];
    for (const part of String(more ?? '').split(/[,，、]/).map((x) => x.trim()).filter(Boolean)) {
        const m = part.match(/^(\d[\d,]*)\s*(\S*(?:\s+\S+)?)$/);
        if (m) out.push(['cash', `+${m[1].replace(/,/g, '')} | 의뢰 보상`]); else out.push(['got', `${part} | 의뢰 보상`]);
    }
    return out.slice(0, 4);
}
export function boardPrompt(unit, facts, story) {
    return `Make a notice board of 3 requests (quests) that people of this roleplay's world would post now. Use this world's own creatures, places and things.
Money word: ${unit || 'the story\'s own money'}.
[What is known]
${String(facts ?? '').slice(0, 1200)}
[Recent story]
"""${String(story ?? '').slice(-1200)}"""
Answer with JSON only: {"quests":[{"name":"short title","goal":"what to do with a count, e.g. defeat 4 <creature> / collect 6 <thing>","reward":"e.g. 120 <money word>, <item>"}]} in the story's language.`;
}
export function parseBoard(text) {
    const t = String(text ?? ''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
    const q = (Array.isArray(o?.quests) ? o.quests : []).slice(0, 4).map((x) => ({ name: cut(x?.name, 24), goal: cut(x?.goal, 40), reward: cut(x?.reward, 40) })).filter((x) => x.name && x.goal);
    return q.length ? q : null;
}

export default {
    api: 2, id: 'quest', name: '의뢰', icon: '📜', color: '#9c6644', cost: 'low', world: ['foes', 'materials', 'money'],
    desc: '소식 게시판에 의뢰가 붙어요. 받으면 진행 칸이 싸움 · 챙긴 물건으로 저절로 올라가요.',
    keys: [{ id: 'quest', line: 'quest: accepted: Name | goal with a count · progress: Name | 2/3 · completed: Name | reward · failed: Name — requests the user character took', when: (S, env) => !env?.text || (S?.open?.length ?? 0) > 0 || /quest|request|bounty|job board|notice|reward|commission|의뢰|게시판|현상금|부탁|보상/i.test(env.text) }],
    watch: ['fight', 'got'],
    rules: (env) => { let f = []; try { f = env.world('foes').map((x) => x.name).slice(0, 12); } catch (e) { f = []; } return [`A quest goal names its target with this world's name${f.length ? ` (${f.join(', ')})` : ''} and a count. Foes beaten and things picked up are counted from fight and got lines — write those; use progress only for other steps.`]; },
    start: () => ({ open: [], done: [], failed: [], seen: [] }),
    reduce(S, { k, v, i, hand }, env) {
        let foes = [], mats = []; try { foes = env.world('foes'); mats = env.world('materials'); } catch (e) { /* plain */ }
        // what this reply did so far (a quest taken later in the same reply still counts it)
        S.seen = (S.seen ?? []).filter((x) => x.i === i);
        if (k === 'fight') { const b = beaten(v); if (!b) return; S.seen.push({ i, kind: 'kill', name: b[0], n: b[1] }); for (const q of S.open) if ((q.kind === 'kill' || q.kind === 'do') && sameThing(q.target, b[0], foes)) { q.kind = 'kill'; q.have = Math.min(q.n, q.have + b[1]); } return; }   // (5.1.1 a goal with no verb, the world not read: beating its target makes it a fight)
        if (k === 'got') { const name = String(v).split('|')[0].replace(/\s*(?:×|x)\s*(\d+)\s*$|\s+(\d+)\s*개\s*$/i, '').trim(), n = +(String(v).match(/(?:×|x)\s*(\d+)|(\d+)\s*개/)?.slice(1).find(Boolean) ?? 1); S.seen.push({ i, kind: 'get', name, n }); for (const q of S.open) if ((q.kind === 'get' || q.kind === 'do') && sameThing(q.target, name, mats)) { q.kind = 'get'; q.have = Math.min(q.n, q.have + n); } return; }
        const L = questLine(v);
        if (!L) return;
        const find = () => S.open.find((q) => normName(q.name) === normName(L.name)) ?? S.open.find((q) => sameThing(q.name, L.name) || sameThing(q.target, L.name)) ?? (S.open.length === 1 ? S.open[0] : null);
        if (L.kind === 'open') {
            if (S.open.some((q) => normName(q.name) === normName(L.name))) return;
            const g = goalOf(L.more || L.name), q = { name: L.name, goal: cut(L.more || L.name, 40), ...g, have: 0, i };
            // «이끼 늑대 3» with no verb: a foe of this world is to be beaten, a material of it to be brought
            if (q.kind === 'do' && q.target) { if (findNamed(foes, q.target) || foes.some((f) => sameThing(f.name, q.target))) q.kind = 'kill'; else if (findNamed(mats, q.target)) q.kind = 'get'; }
            for (const x of S.seen) if (x.kind === q.kind && sameThing(q.target, x.name, q.kind === 'kill' ? foes : mats)) q.have = Math.min(q.n, q.have + x.n);
            S.open.push(q); if (S.open.length > 8) S.open.shift();
            return;
        }
        const q = find();
        if (!q) return;
        // «progress: Name | 2/3» says where it stands; a bare «progress» is one step — never below what was already counted
        if (L.kind === 'step') { const m = String(L.more).match(/(\d+)\s*\/\s*\d+/); q.have = Math.min(q.n, m ? Math.max(q.have, +m[1]) : q.have + 1); return; }
        S.open = S.open.filter((x) => x !== q);
        if (L.kind === 'fail') { S.failed.push({ name: q.name, i }); return; }
        S.done.push({ name: q.name, i }); if (S.done.length > 20) S.done.shift();
        // the reward: the story's own cash / got lines carry it when the reader closes a quest; only a tap here
        // (「완료」 in the window) hands it to 💰 · 🎒 itself — never both
        return hand ? rewardLines(L.more || q.reward) : undefined;
    },
    stateLines: (S) => (S.open?.length ? [`open quests: ${S.open.map((q) => `${q.name} (${q.target} ${q.have}/${q.n})`).join(', ')}`] : []),
    note(S, env) {
        if (!S.open?.length) return null;
        const ready = S.open.filter((q) => q.have >= q.n);
        return { state: [`Open requests ${env.user || 'the user character'} took: ${S.open.map((q) => `${q.name} — ${q.goal}${q.kind === 'do' ? '' : ` (${q.have}/${q.n})`}`).join('; ')}.${ready.length ? ` Ready to hand in: ${ready.map((q) => q.name).join(', ')}.` : ''}`] };
    },
    hud: (S) => (S.open?.length ? [`📜 ${S.open[0].target} ${S.open[0].have}/${S.open[0].n}`] : []),
    chip: ({ k, v }) => { if (k !== 'quest') return ''; const L = questLine(v); return L ? `📜 ${{ open: '받음', step: '진행', done: '완료', fail: '실패' }[L.kind]}` : ''; },
    card(ctx) {
        if (!ctx.last) return '';
        const S = ctx.state();
        // 5.1.1 the reply that closed one says so (it used to vanish without a word)
        const closed = [...(S?.done ?? []).filter((q) => q.i === ctx.i).map((q) => `✅ <b>${esc(q.name)}</b> 완료`), ...(S?.failed ?? []).filter((q) => q.i === ctx.i).map((q) => `✖ <b>${esc(q.name)}</b> 실패`)];
        if (!S?.open?.length) return closed.length ? `<div class="mb5-card">📜 ${closed.join(' · ')}</div>` : '';
        return `<div class="mb5-card">📜 ${closed.length ? `${closed.join(' · ')} · ` : ''}${S.open.map((q) => `<b>${esc(q.name)}</b> ${q.kind === 'do' ? '' : `${esc(q.target)} ${q.have}/${q.n}`}${q.have >= q.n && q.kind !== 'do' ? ' ✅' : ''}`).join(' · ')}</div>`;
    },
    render(el, api) {
        const S = api.state() ?? { open: [], done: [] }, st = api.store, k = api.kit;
        const unit = (() => { try { return api.env.world('money').unit; } catch (e) { return ''; } })();
        el.innerHTML = `${k.card('진행 중', S.open.length ? S.open.map((q) => `<div class="mb4-row"><span class="mb4-row-k">📜 ${esc(q.name)} <small>${esc(q.goal)}</small></span><span class="mb4-row-v">${q.kind === 'do' ? '' : `${q.have}/${q.n}`}${q.have >= q.n && q.kind !== 'do' ? ' ✅' : ''} <button class="mb4-btn ghost sm" data-act="done" data-v="${esc(q.name)}">완료</button></span></div>`).join('') : k.hint('받은 의뢰가 없어요.'))}
        ${k.card('게시판', (st.board ?? []).length ? st.board.map((q, n) => `<div class="mb4-row"><span class="mb4-row-k">${esc(q.name)} <small>${esc(q.goal)}${q.reward ? ` · 보상 ${esc(q.reward)}` : ''}</small></span><span class="mb4-row-v">${S.open.some((x) => normName(x.name) === normName(q.name)) ? '받음' : `<button class="mb4-btn sm" data-act="take" data-v="${n}">받기</button>`}</span></div>`).join('') : k.hint('아직 붙은 의뢰가 없어요.'))}
        <button class="mb4-btn wide" data-act="board">📜 의뢰 받아 오기 (AI 1회)</button>
        ${S.done?.length ? k.card('끝낸 의뢰', `<div class="mb4-chips">${S.done.slice(-8).reverse().map((q) => `<span class="mb4-chip">✅ ${esc(q.name)}</span>`).join('')}</div>`) : ''}`;
        k.acts(el, {
            take: (n) => { const q = st.board?.[+n]; if (q) { st.reward = { ...(st.reward ?? {}), [q.name]: q.reward }; api.fix('quest', `accepted: ${q.name} | ${q.goal}`); } },
            done: (name) => api.fix('quest', `completed: ${name}${st.reward?.[name] ? ` | ${st.reward[name]}` : ''}`),
            board: async (_v, b) => {
                const was = b.textContent; b.disabled = true; b.textContent = '받는 중…';
                const got = parseBoard(await api.ask(boardPrompt(unit, api.facts?.() ?? '', (api.env.recent?.(3) ?? []).join('\n')), 900).catch(() => ''));
                if (!got) { b.disabled = false; b.textContent = was; api.toast('의뢰를 못 받았어요. 다시 눌러 주세요.'); return; }
                st.board = got; api.save(); api.redraw();
            },
        });
    },
};

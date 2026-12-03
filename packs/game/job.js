// 💼 직업: everyday work (a line of work of this world, ten steps — shifts, how it went, promotion, pay into 💰) or an
// adventurer's class (level, experience from fights, a main stat, class skills). One key («job»); the class track
// also hears «fight» (❤️ 수치's line) for experience. Pay goes to 💰 지갑 as a line of its own (only when 지갑 is on).
// A shift written twice in one reply (did + job, or two job lines) is counted once. Pay follows this world's money.
import { esc, card, hint, acts, bar, findNamed, normName, durationOf, clamp, money, basePay, josa } from './common.js';
import { levelOf as skillLevel, gainsOf } from './skills.js';

const PERF_UP = 100;
// what a step pays per hour: the world's lowest pay at step 1, about four times it at the top
export const wage = (base, step) => Math.round(base * (1 + 0.35 * (step - 1)));
// which line of work a written job means: the same name, a title of it, or a shared word («카페 알바» -> «카페 바리스타»)
export function careerOf(list, what) {
    const t = String(what ?? '').trim();
    if (!t) return null;
    const hit = findNamed(list, t) ?? list.find((c) => (c.titles ?? []).some((x) => normName(x) === normName(t)));
    if (hit) return hit;
    const words = t.split(/[\s·,/]+/).map(normName).filter((w) => w.length >= 2);
    return list.find((c) => [c.name, ...(c.titles ?? [])].some((x) => words.some((w) => normName(x).includes(w) || w.includes(normName(x))))) ?? null;
}
// 5.0.1 how many shifts one line stands for: «worked 8h ×10» · «10 shifts» · «10일» (days of work a time jump covered)
const shiftsIn = (t) => { const m = String(t).match(/[×x]\s*(\d+)\b|(\d+)\s*(?:shifts?|days?|번|일|회)(?![a-z])/i); return Math.max(1, Math.min(30, +(m?.[1] ?? m?.[2] ?? 1))); };
// «hired: barista at the corner café» · «worked 8h (well)» · «promoted» · «fired» · «quit» · «class: 전사» · «bonus +15»
export function jobLine(v) {
    const t = String(v).split('|')[0].trim(), low = t.toLowerCase();
    if (/^(?:hired|got a job|joined|채용|취직|입사)/i.test(t)) return { kind: 'hired', what: t.replace(/^[^:：]*[:：]\s*/, '').replace(/^(?:hired|got a job|joined)\s*(?:as\s+)?/i, '').trim() };
    if (/^class\b|^클래스|^직업\s*[:：]/i.test(t)) return { kind: 'class', what: t.replace(/^[^:：]*[:：]\s*/, '').replace(/^class\s+/i, '').trim() };
    if (/^bonus|^성과/i.test(t)) { const n = t.match(/[+-]\s*\d+/); return { kind: 'bonus', n: n ? +n[0].replace(/\s/g, '') : 0 }; }
    if (/promot|승진/i.test(low)) return { kind: 'promoted' };
    if (/demot|강등/i.test(low)) return { kind: 'demoted' };
    if (/fired|laid off|해고|잘렸/i.test(low)) return { kind: 'fired' };
    if (/\bquit\b|resign|그만뒀|퇴사/i.test(low)) return { kind: 'quit' };
    if (/work|shift|근무|일했|출근|알바/i.test(low)) return { kind: 'worked', n: shiftsIn(t), h: durationOf(t.replace(/[×x]\s*\d+|\d+\s*(?:shifts?|days?|번|일|회)\b/gi, ' ')) || 8, how: /well|great|good|잘|칭찬/i.test(low) ? 'well' : /badly|poor|late|mistake|못|실수|혼났|늦/i.test(low) ? 'badly' : '' };
    return null;
}
// experience for beating foes: the world's list says how much each gives; a foe not on it gives a little
export function expOf(v, foes) {
    const t = String(v).toLowerCase();
    const m = t.match(/(?:defeated|killed|beat|slew|slain|처치|물리쳤|쓰러뜨렸|해치웠)\s*(\d+)?\s*(.*)$/i) ?? t.match(/(\d+)?\s*(?:마리)?\s*(.+?)\s*(?:을|를)?\s*(?:처치|물리쳤|쓰러뜨렸|해치웠)/);
    if (!m) return 0;
    const n = Math.max(1, Math.min(20, +(m[1] ?? 1))), f = findNamed(foes, m[2]);
    return n * (f?.exp ?? 6);
}
export const EXP_NEED = (lv) => 30 * lv * lv;
// with ✨ 기술 on, the next step asks for a skill at about half its number
export const needFor = (step) => Math.max(1, Math.ceil(step / 2));
const bestSkill = (S) => Math.max(1, ...Object.values(S.sx ?? {}).map(skillLevel));

export default {
    api: 2, id: 'job', name: '직업', icon: '💼', color: '#577590', cost: 'low', personal: true, world: ['jobs', 'classes', 'money', 'foes'],
    desc: '일상: 그 세계 직업 10단계 · 근무 · 성과 · 승진 · 급여. 모험: 클래스 · 레벨 · 주 능력치 · 스킬.',
    keys: [{ id: 'job', line: 'job: hired: job title at place · worked 8h (well/badly) — worked 8h ×10 when days of work passed · promoted · demoted · fired · quit · class: the class taken — only for the user character', when: (S, env) => !env?.text || /work|job|shift|boss|hired|fired|promot|class|guild|근무|출근|일했|알바|직장|사장|채용|해고|승진|클래스|길드|퇴근/i.test(env.text) }],
    watch: ['fight', 'did', 'loc', 'cash'],
    rules: () => ['job: when the user character starts a job, write «hired: title at place» first. Write one job line per shift, even when the text tells the work twice.'],
    start: () => ({ sx: {}, wait: 0, career: '', title: '', step: 0, perf: 0, shifts: 0, earned: 0, cls: '', lv: 1, exp: 0, pts: 0, stat: { STR: 3, DEX: 3, INT: 3, VIT: 3 }, log: [], workedAt: -1 }),
    reduce(S, { k, v, i, derived }, env) {
        const mode = env?.cfg?.mode === 'adv' ? 'adv' : 'life';
        const log = (t) => { S.log.push({ t, i }); if (S.log.length > 12) S.log.shift(); };
        // 5.1.1 how big this story's money is (its own lines, not our wages): «=30000» -> the hourly pay is won-like
        if (k === 'cash') { if (!derived) { const n = Number(String(v).split('|')[0].replace(/,/g, '').match(/\d+(?:\.\d+)?/)?.[0] ?? 0); if (n > (S.big ?? 0)) S.big = n; } return; }
        if (k === 'loc') { S.place = String(v).split('>').map((x) => x.trim()).filter(Boolean).join(' '); return; }
        if (k === 'fight') {
            if (mode !== 'adv') return;
            let foes = []; try { foes = env.world('foes'); } catch (e) { foes = []; }
            const gain = expOf(v, foes);
            if (!gain) return;
            S.exp += gain;
            while (S.exp >= EXP_NEED(S.lv) && S.lv < 50) { S.exp -= EXP_NEED(S.lv); S.lv++; S.pts += 3; log(`레벨 ${S.lv}`); }
            return;
        }
        // ✨ 기술 on: the same experience it counts, kept here too (another app's state cannot be read while adding up)
        if (k === 'did') { if (env?.peekStore?.('skills')) for (const [n, g] of Object.entries(gainsOf(v, env))) S.sx[n] = (S.sx[n] ?? 0) + g; return; }
        const L = jobLine(v);
        if (!L) return;
        if (L.kind === 'class') { let cs = []; try { cs = env.world('classes'); } catch (e) { cs = []; } const c = findNamed(cs, L.what); S.cls = c?.name ?? L.what.slice(0, 16); log(`클래스 ${S.cls}`); return; }
        if (L.kind === 'hired') {
            let list = []; try { list = env.world('jobs'); } catch (e) { list = []; }
            // 5.1.1 «카페 아르바이트 at 카페 「물결」»: the title is before «at», the place after (it was cut into «… at 카페 「»)
            const [what, at = ''] = L.what.split(/\s+at\s+|\s*@\s*/i).map((x) => x.trim());
            const c = careerOf(list, L.what) ?? careerOf(list, what);
            S.career = c?.name ?? what.slice(0, 16); S.step = 1; S.perf = 0; S.title = c?.titles?.[0] ?? what.slice(0, 16);
            if (at) S.place = at.slice(0, 24);
            log(`새 직장 ${S.title}`); return;
        }
        // a shift with no job written yet: the work is taken as begun (the story skipped «hired») — that world's work
        // the line names, else plain part-time work
        if (!S.step && L.kind === 'worked') {
            let list = []; try { list = env.world('jobs'); } catch (e) { list = []; }
            const c = careerOf(list, String(v).replace(/worked|shift|\d+\s*h|\(.*?\)|근무|일했/gi, ' ').trim()) ?? careerOf(list, S.place ?? '');   // (or the work of the place it happens: a café -> that world's café work)
            S.career = c?.name ?? '아르바이트'; S.step = 1; S.perf = 0; S.title = c?.titles?.[0] ?? '아르바이트';
            log(`새 일 ${S.title}`);
        }
        if (!S.step) return;
        const titles = (() => { try { return careerOf(env.world('jobs'), S.career)?.titles ?? []; } catch (e) { return []; } })();
        const setStep = (n) => { S.step = clamp(n, 1, 10); S.title = titles[S.step - 1] ?? `${S.career} ${S.step}단계`; S.perf = 0; };
        if (L.kind === 'promoted') { setStep(S.step + 1); log(`승진 ${S.title}`); return; }
        if (L.kind === 'demoted') { setStep(S.step - 1); log(`강등 ${S.title}`); return; }
        if (L.kind === 'fired' || L.kind === 'quit') { log(L.kind === 'fired' ? '해고' : '그만둠'); S.step = 0; S.title = ''; S.career = ''; return; }
        if (L.kind === 'bonus') { S.perf = clamp(S.perf + L.n, -50, PERF_UP); return; }
        if (L.kind === 'worked') {
            if (S.workedAt === i && !derived) return;   // one line of shifts per reply
            S.workedAt = i;
            let pay = 0;
            for (let n = 0; n < (L.n ?? 1); n++) {
                S.shifts++;
                S.perf = clamp(S.perf + (L.how === 'well' ? 20 : L.how === 'badly' ? -10 : 12), -50, PERF_UP);
                pay += Math.round(wage(basePay(env, S.big), S.step) * clamp(L.h, 1, 14));
                // 5.0.1 the work itself is practice: the job's own skill grows with every shift
                if (env?.peekStore?.('skills')) S.sx[S.career || '일'] = (S.sx[S.career || '일'] ?? 0) + Math.round(clamp(L.h, 1, 14) * 10);
                // promotion by work: enough good shifts (and, with ✨ 기술 on, a skill level that fits the step)
                if (S.perf >= PERF_UP && S.step < 10) {
                    if (!env?.peekStore?.('skills') || bestSkill(S) >= needFor(S.step + 1)) { setStep(S.step + 1); S.perf = 0; log(`승진 ${S.title}`); }
                    else S.wait = needFor(S.step + 1);
                }
            }
            S.earned += pay;
            return [['cash', `+${pay} | ${S.title || S.career} 급여${(L.n ?? 1) > 1 ? ` ×${L.n}` : ''}`]];
        }
    },
    stateLines: (S, env) => (env?.cfg?.mode === 'adv' ? (S.cls ? [`class: ${S.cls}, level ${S.lv}`] : []) : S.step ? [`job: ${S.title} (${S.career}, step ${S.step}/10)`] : []),
    note(S, env) {
        const who = env.user || 'The user character';
        if (env?.cfg?.mode === 'adv') return S.cls ? { state: [`${who} is a level ${S.lv} ${S.cls}.`] } : null;
        return S.step ? { state: [`${who} works as ${S.title} (${S.career}).`], now: S.log.filter((x) => x.i === env.last && /승진|해고/.test(x.t)).map((x) => `${who}: ${x.t} — let the story notice it.`) } : null;
    },
    hud: (S, env) => (env?.cfg?.mode === 'adv' ? (S.cls ? [`⚔ Lv${S.lv}`] : []) : S.step ? [`💼 ${S.title}`] : []),
    chip: ({ k, v }) => { if (k !== 'job') return ''; const L = jobLine(v); return L ? `💼 ${{ hired: '새 직장', worked: '근무', promoted: '승진', demoted: '강등', fired: '해고', quit: '그만둠', class: '클래스', bonus: '성과' }[L.kind]}` : ''; },
    card(ctx) {
        if (!ctx.last) return '';
        const S = ctx.state(), now = (S?.log ?? []).filter((x) => x.i === ctx.i);
        return now.length ? `<div class="mb5-card">💼 ${now.map((x) => esc(x.t)).join(' · ')}</div>` : '';
    },
    render(el, api) {
        const S = api.state() ?? {}, cfg = api.cfg, env = api.env, adv = cfg.mode === 'adv';
        const unit = (() => { try { return env.world('money').unit; } catch (e) { return ''; } })();
        let body = '';
        if (adv) {
            let cs = []; try { cs = env.world('classes'); } catch (e) { cs = []; }
            const c = findNamed(cs, S.cls);
            body = S.cls ? `${card(`${c?.icon ?? '⚔'} ${esc(S.cls)} · 레벨 ${S.lv}`, `<div class="mb4-gauge"><span>경험치</span>${bar((S.exp / EXP_NEED(S.lv)) * 100)}<b>${S.exp}/${EXP_NEED(S.lv)}</b></div>
                ${c ? `<div class="mb4-chips">${c.skills.map((s) => `<span class="mb4-chip${S.lv >= s.lv ? '' : ' mb4-dim'}">${esc(s.name)} <small>Lv${s.lv}${s.mp ? ` · MP ${s.mp}` : ''}</small></span>`).join('')}</div>` : ''}
                ${S.pts ? hint(`능력치 점수 ${S.pts}점이 남았어요 (주 능력치 ${c?.main ?? 'STR'}).`) : ''}`)}`
                : card('클래스 고르기', `<div class="mb4-chips">${cs.map((x) => `<button class="mb4-chipbtn" data-act="cls" data-v="${esc(x.name)}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>`);
        } else {
            let list = []; try { list = env.world('jobs'); } catch (e) { list = []; }
            const c = careerOf(list, S.career);
            body = S.step ? card(`${c?.icon ?? '💼'} ${esc(S.title)}`, `<small>${esc(S.career)} · ${S.step}/10단계 · 근무 ${S.shifts}번</small>
                <div class="mb4-gauge"><span>성과</span>${bar(clamp(S.perf, 0, 100))}<b>${S.perf}</b></div>
                ${S.wait && S.perf >= PERF_UP ? hint(`승진하려면 ✨ 기술 하나가 레벨 ${S.wait} 이상이어야 해요.`) : ''}
                <div class="mb4-row"><span class="mb4-row-k">시급</span><span class="mb4-row-v">${esc(money(wage(basePay(env, S.big), S.step), unit))}</span></div>
                <div class="mb4-row"><span class="mb4-row-k">지금까지 번 돈</span><span class="mb4-row-v">${esc(money(S.earned, unit))}${api.isOn?.('wallet') ? '' : ' <small>(💰 지갑을 켜면 들어가요)</small>'}</span></div>`)
                : card('일하는 곳이 없어요', `<div class="mb4-chips">${list.map((x) => `<button class="mb4-chipbtn" data-act="hire" data-v="${esc(x.name)}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>${hint('이야기에서 일을 구하면 저절로 적혀요. 여기서 골라도 돼요.')}`);
        }
        el.innerHTML = `<div class="mb4-seg"><button class="${adv ? '' : 'on'}" data-act="mode" data-v="life">일상</button><button class="${adv ? 'on' : ''}" data-act="mode" data-v="adv">모험</button></div>${body}
        ${(S.log ?? []).length ? card('최근', `<div class="mb4-chips">${S.log.slice(-6).reverse().map((x) => `<span class="mb4-chip">${esc(x.t)}</span>`).join('')}</div>`) : ''}`;
        acts(el, {
            mode: (v) => { cfg.mode = v; api.save(); api.redraw(); },
            hire: (v) => { if (api.fix('job', `hired: ${v}`)) api.toast(`${josa(v, '으로')} 일을 시작했어요.`); },
            cls: (v) => { api.fix('job', `class: ${v}`); },
        });
    },
};

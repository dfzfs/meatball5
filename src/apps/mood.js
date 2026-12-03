// 🫧 무들렛 (5.0, part of 🫧 몸과 마음): feelings with a clock. A strong feeling in the story becomes a small piece
// («창피함 +2 · 6시간») that runs out as story time passes; the pieces add up to how the person feels now. Needs that
// ran low (🧸 생활) and a body that is hurt (❤️ 수치) add their own pieces by themselves — read-only, no key of theirs.
// Load design: one key («felt»), asked only in replies with a feeling word. Time is WATCHED from 🧭 장면.
// 🧬 특성 (when on) may change which feelings stick and for how long (env.peek('traits')?.mood).
import { cueOr } from '../core/cadence.js';
import { esc, card, hint, acts } from '../ui/kit.js';
import { modsIn } from '../core/traitlist.js';

const JUMP = /\+\s*(?:\d+|\?)\s*(?:d|w|mo|y)/i;
const hoursIn = (v) => { const t = String(v).toLowerCase(), g = (re) => { const m = t.match(re); return m ? +m[1] : 0; }; return g(/\+\s*(\d+)\s*w/) * 168 + g(/\+\s*(\d+)\s*d/) * 24 + g(/\+\s*(\d+)\s*h/) + g(/\+\s*(\d+)\s*m(?:in)?\b/) / 60; };

// feeling words -> [name, value, hours, kind]. kind: the emotion the piece pulls toward. Words in English (what the
// reader writes) and Korean (what a person types by hand). Genre-free.
const FEEL = [
    [/embarrass|humiliat|ashamed|창피|부끄|민망|수치/i, '창피함', -2, 6, 'shy'],
    [/scared|afraid|terrified|frighten|fear|panic|무서|두려|겁|공포|패닉/i, '두려움', -2, 4, 'fear'],
    [/angry|furious|annoyed|irritat|rage|mad\b|화가|분노|짜증|열받/i, '화남', -2, 4, 'angry'],
    [/sad|grief|grieving|heartbroken|cry|cried|tears|슬프|슬픔|울었|눈물|서러/i, '슬픔', -2, 8, 'sad'],
    [/lonely|alone and|외로/i, '외로움', -1, 6, 'sad'],
    [/anxious|nervous|worried|uneasy|tense|불안|초조|걱정|긴장/i, '불안', -1, 4, 'fear'],
    [/exhaust|worn out|drained|tired out|spent|지쳤|지침|녹초|기진맥진|탈진/i, '지침', -2, 6, 'tired'],
    [/hurt|in pain|aching|sore|아파|아픔|쑤셔|욱신/i, '아픔', -2, 4, 'hurt'],
    [/disgust|gross|역겨|구역/i, '역겨움', -1, 2, 'angry'],
    [/guilt|guilty|죄책|미안해서/i, '죄책감', -2, 12, 'sad'],
    [/happy|joy|delight|glad|cheerful|기쁘|기쁨|행복|신나|즐거/i, '기쁨', 2, 6, 'happy'],
    [/proud|accomplish|뿌듯|자랑스/i, '뿌듯함', 2, 8, 'happy'],
    [/relie|안도|한숨 돌|다행/i, '안도', 1, 3, 'calm'],
    [/calm|peaceful|relaxed|cozy|편안|평온|느긋|아늑/i, '편안함', 1, 4, 'calm'],
    [/excit|thrill|설레|두근|흥분/i, '설렘', 2, 4, 'happy'],
    [/love|loved|affection|warm inside|사랑|애틋|포근/i, '애정', 2, 8, 'happy'],
    [/inspired|motivat|의욕|영감/i, '의욕', 2, 6, 'happy'],
    [/bored|지루|심심/i, '지루함', -1, 3, 'tired'],
    [/confus|당황|혼란|어리둥절/i, '당황', -1, 2, 'shy'],
    [/flirt|attract|두근거|끌려/i, '끌림', 1, 4, 'happy'],
    // 5.0.1 feelings a love story or a hard day needs (the reader wrote «flustered» and it was dropped)
    [/fluster|bashful|shy|blush|flush|쑥스|수줍|얼굴이 (?:붉|달아)|홍조/i, '쑥스러움', 1, 3, 'shy'],
    [/touched|moved|감동|뭉클/i, '뭉클함', 2, 6, 'happy'],
    [/grateful|thankful|gratitude|고마|감사/i, '고마움', 1, 6, 'calm'],
    [/\bhope(?:ful)?\b|희망|기대/i, '기대', 1, 6, 'happy'],
    [/jealous|envious|질투|샘나/i, '질투', -2, 6, 'angry'],
    [/longing|yearn|miss(?:es|ed)? (?:him|her|them)|heartache|그리|보고 싶|애타/i, '그리움', -1, 8, 'sad'],
    [/disappoint|letdown|실망|서운/i, '서운함', -1, 6, 'sad'],
    [/frustrat|stuck|답답|막막/i, '답답함', -1, 4, 'angry'],
    [/regret|후회|아쉬/i, '후회', -1, 8, 'sad'],
    [/hesitan|torn|conflicted|망설|갈등/i, '망설임', -1, 3, 'fear'],
];
// the emotion of the moment, by its kind
const EMO = { happy: ['😊', '기쁨'], calm: ['😌', '편안'], shy: ['😳', '창피'], fear: ['😨', '두려움'], angry: ['😠', '화남'], sad: ['😢', '슬픔'], tired: ['😩', '지침'], hurt: ['🤕', '아픔'] };
const STRONG = /\b(?:very|so|extremely|deeply|utterly|completely|really|badly|terribly)\b|너무|아주|몹시|엄청|완전|극도/i;
const MILD = /\b(?:a little|slightly|a bit|somewhat|mildly)\b|조금|약간|살짝/i;
const CUE = /feel|felt|fluster|shy|flush|touched|grateful|thank|hope|jealous|longing|miss|disappoint|frustrat|regret|hesita|conflicted|쑥스|수줍|붉|달아오|고마|질투|그리|서운|답답|후회|망설|embarrass|ashamed|scared|afraid|fear|panic|angry|furious|annoyed|sad|cry|cried|tears|lonely|anxious|nervous|worried|exhaust|worn out|drained|hurt|pain|guilt|happy|joy|glad|proud|relie|calm|relax|excit|thrill|love|bored|confus|blush|tremb|laugh|smile|sob|sigh|창피|부끄|무서|두려|겁|화가|짜증|슬프|울|외로|불안|걱정|지쳤|지침|녹초|아파|죄책|기쁘|행복|신나|뿌듯|안도|편안|설레|두근|지루|당황|한숨|웃|놀라|놀랐|놀란|surpris|startl|shock|stunned|긴장|떨리|떨렸|미안|안심|억지/i;

// «very embarrassed | tripped in front of everyone» -> a piece, or null (a word that is no feeling)
export function pieceOf(v, mods = {}) {
    const [head, why = ''] = String(v ?? '').split('|').map((x) => x.trim());
    const hit = FEEL.find(([re]) => re.test(head));
    if (!hit) return null;
    const [, name, base, hours, kind] = hit;
    const size = STRONG.test(head) ? 1.5 : MILD.test(head) ? 0.5 : 1;
    const k = mods[kind] ?? {};
    let val = Math.round(base * size * (k.v ?? 1));
    if (!val) val = Math.sign(base);
    val = Math.max(-4, Math.min(4, val));
    const h = Math.max(1, Math.round(hours * (size > 1 ? 1.5 : size < 1 ? 0.6 : 1) * (k.h ?? 1)));
    return { name, v: val, h, kind, why: why.slice(0, 40) };
}

// the pieces the body adds by itself (read-only from 🧸 생활 and ❤️ 수치): never saved, worked out each time
export function bodyPieces(env) {
    const out = [];
    try {
        const L = env?.peek?.('life');
        if (L) {
            const off = env.peekStore?.('life')?.cfg?.off ?? {};
            const one = (id, a, b, kind) => { if (off[id] === true || !(L[id] <= 30)) return; out.push({ name: L[id] <= 10 ? `${a}(심함)` : a, v: L[id] <= 10 ? -3 : -1, kind, body: true, why: b }); };
            one('food', '배고픔', '허기', 'tired'); one('rest', '졸림', '잠이 모자람', 'tired'); one('clean', '찝찝함', '못 씻음', 'angry'); one('social', '외로움', '혼자 오래', 'sad');
        }
        const S = env?.peek?.('stats');
        if (S?.v && S.max) for (const [k, x] of Object.entries(S.v)) { const max = S.max[k] || 100; if (x / max <= 0.25 && /hp|health|체력/i.test(k)) out.push({ name: '몸이 아픔', v: -2, kind: 'hurt', body: true, why: '체력이 낮음' }); }
    } catch (e) { /* only the story's own pieces */ }
    return out;
}

// how it all adds up -> { sum, face, word, top }
export function feeling(pieces) {
    const sum = pieces.reduce((a, p) => a + p.v, 0);
    const top = pieces.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    if (top && Math.abs(top.v) >= 2) { const [face, word] = EMO[top.kind] ?? ['🙂', '보통']; return { sum, face, word, top }; }
    const [face, word] = sum >= 4 ? ['😄', '아주 좋음'] : sum >= 1 ? ['🙂', '좋음'] : sum > -1 ? ['😐', '보통'] : sum > -4 ? ['😕', '언짢음'] : ['😣', '괴로움'];
    return { sum, face, word, top };
}
const left = (p, clock) => Math.max(0, p.end - clock);
const nowPieces = (S, env) => [...(S.p ?? []).filter((p) => left(p, S.clock) > 0), ...bodyPieces(env)];

export default {
    api: 2, id: 'mood', name: '무들렛', icon: '🫧', color: '#f78fb3', cost: 'low',
    personal: true,
    desc: '시간이 지나면 사라지는 기분 조각이 모여 지금 감정이 돼요. 욕구가 바닥나면 저절로 붙어요.',
    keys: [{ id: 'felt', line: 'felt: a strong feeling the user character got (or worn out: "exhausted"), | why — "very embarrassed | tripped in front of everyone"', when: cueOr(CUE) }],
    watch: ['time'],
    rules: (env) => { const o = env.who?.others ?? []; return [o.length
        ? `felt is about the strong or lingering feelings that the text shows or dwells on (a blush, tears, a shout, a sigh of relief, a face that falls, a forced smile, a long hesitation) of ${env.user || 'the user character'} and, starting with the name and >, of ${o.join(', ')} — at most two per person per reply. Not anyone else's, not small passing ones.`
        : `felt is only about ${env.user || 'the user character'}'s own strong feelings that the text shows (a blush, tears, a shout, a sigh of relief), at most two per reply. Not other people's feelings, not small passing ones.`]; },
    start: () => ({ clock: 0, p: [], log: [] }),
    reduce(S, { k, v, i }, env) {
        if (k === 'time') {
            if (JUMP.test(String(v))) { S.clock += 24 * 7; S.p = []; return; }   // days went by: the feelings of then are gone
            S.clock += Math.min(hoursIn(v), 72);
            S.p = S.p.filter((p) => left(p, S.clock) > 0);
            return;
        }
        if (k !== 'felt') return;
        const mods = modsIn(env).mood;
        const p = pieceOf(v, mods);
        if (!p) return;
        // the same feeling again: it is renewed (the stronger value, the later end), never stacked twice
        const old = S.p.find((x) => x.name === p.name);
        if (old) { old.v = Math.abs(p.v) > Math.abs(old.v) ? p.v : old.v; old.end = Math.max(old.end, S.clock + p.h); old.why = p.why || old.why; old.i = i; }
        else { S.p.push({ ...p, end: S.clock + p.h, i }); if (S.p.length > 8) S.p.shift(); }
        (S.log ??= []).push({ name: p.name, v: p.v, i }); if (S.log.length > 12) S.log.shift();
    },
    stateLines: (S) => { const P = (S.p ?? []).filter((p) => left(p, S.clock) > 0); return P.length ? [`feelings now: ${P.map((p) => `${p.name} ${p.v > 0 ? '+' : ''}${p.v}`).join(', ')}`] : []; },
    note(S, env) {
        const P = nowPieces(S, env).filter((p) => Math.abs(p.v) >= 2 || p.body);
        if (!P.length) return null;
        const f = feeling(nowPieces(S, env)), who = env.user || 'The user character';
        const EN = { shy: 'embarrassed', fear: 'afraid', angry: 'irritated', sad: 'sad', tired: 'worn out', hurt: 'in pain', happy: 'happy', calm: 'at ease' };
        return { state: [`${who}'s mood: ${[...new Set(P.map((p) => EN[p.kind] ?? p.kind))].join(', ')}${p0why(P)}. Let it colour their words and body; it fades by itself.`] };
    },
    hud(S, env) { const f = feeling(nowPieces(S, env)); return f.top ? [`${f.face} ${f.word}`] : []; },
    chip: ({ k, v }) => { if (k !== 'felt') return ''; const p = pieceOf(v); return p ? `🫧 ${p.name} ${p.v > 0 ? '+' : ''}${p.v}` : ''; },
    render(el, api) {
        const S = api.state() ?? { clock: 0, p: [] }, env = api.env, P = nowPieces(S, env), f = feeling(P);
        const row = (p) => `<div class="mb4-row"><span class="mb4-row-k">${esc(p.name)} <b>${p.v > 0 ? '+' : ''}${p.v}</b>${p.why ? ` <small>${esc(p.why)}</small>` : ''}</span><span class="mb4-row-v"><small>${p.body ? '나아지면 사라져요' : `${Math.max(1, Math.round(left(p, S.clock)))}시간 남음`}</small></span></div>`;
        el.innerHTML = `<div class="mb4-hero mb4-center"><div class="mb4-hero-n">${f.face}</div><div class="mb4-big">${esc(f.word)}</div><small>기분 합 ${f.sum > 0 ? '+' : ''}${f.sum}</small></div>
        ${card('지금 기분 조각', P.length ? P.map(row).join('') : hint('아직 없어요. 이야기에서 크게 웃거나 놀라거나 창피하면 생겨요.'))}
        <details class="mb4-card mb4-edcard"><summary>✏️ 직접 넣기</summary><div class="mb4-btnrow">${[['very happy', '😊 기쁨'], ['embarrassed', '😳 창피'], ['exhausted', '😩 지침'], ['calm', '😌 편안']].map(([v, n]) => `<button class="mb4-btn ghost sm" data-act="fix" data-v="${v}">${n}</button>`).join('')}</div></details>
        ${hint('조각은 이야기 시간이 지나면 저절로 사라져요. 🧸 생활이 켜져 있으면 배고픔 · 졸림 같은 조각이 스스로 붙어요.')}`;
        acts(el, { fix: (v) => api.fix('felt', `${v} | 직접 넣음`) });
    },
};
function p0why(P) { const w = P.find((p) => p.why && !p.body)?.why; return w ? ` (${w})` : ''; }

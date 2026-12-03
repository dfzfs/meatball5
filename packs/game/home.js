// 🏠 거처: where the character lives or hides — a barricade, storage, running water and power (starting from what 🌍
// says is working NOW), bills and rent, and the spots 🔨 제작 built (fire · roof · field · pen · bench). Not personal:
// a household shares one place. One key («home»), asked only when the reply is about the place. Time is watched for rent.
import { esc, card, hint, acts, clamp, hoursOf, money, basePay } from './common.js';

export const SPOTS = { fire: ['🔥', '불'], roof: ['🛖', '지붕'], field: ['🌱', '밭'], pen: ['🚧', '우리'], bench: ['🪚', '작업대'] };
// «moved in: the old mill» · «barricade +1» · «stored: rope» · «took: rope» · «water off» · «power on» · «rent paid» · «built: fire» · «fridge»
export function homeLine(v) {
    const t = String(v).split('|')[0].trim(), low = t.toLowerCase();
    let m;
    if ((m = t.match(/^(?:moved in|lives? at|shelter|이사|거처)\s*[:：]?\s*(.+)$/i))) return { kind: 'place', what: m[1].trim() };
    if ((m = low.match(/^(?:barricade|바리케이드)\s*([+-]\s*\d)?/))) return { kind: 'bar', n: m[1] ? +m[1].replace(/\s/g, '') : 1 };
    if ((m = t.match(/^(?:stored|보관)\s*[:：]\s*(.+)$/i))) return { kind: 'store', what: m[1].trim() };
    if ((m = t.match(/^(?:took|꺼냄)\s*[:：]\s*(.+)$/i))) return { kind: 'take', what: m[1].trim() };
    if ((m = low.match(/^(water|power|수도|전기)\s*(on|off|나옴|끊김|들어옴)/))) return { kind: /water|수도/.test(m[1]) ? 'water' : 'power', on: /on|나옴|들어옴/.test(m[2]) };
    if (/rent|bill|집세|청구서|공과금/.test(low) && /paid|냈|납부/.test(low)) return { kind: 'paid' };
    if ((m = t.match(/^(?:built|지음)\s*[:：]\s*(\w+)/i))) return SPOTS[m[1]] ? { kind: 'spot', spot: m[1] } : null;
    if (/fridge|cooler|냉장고|아이스박스/.test(low)) return { kind: 'fridge' };
    return null;
}
const WEEK = 24 * 7;

export default {
    api: 2, id: 'home', name: '거처', icon: '🏠', color: '#bc6c25', cost: 'low', world: ['utilities', 'money'],
    desc: '사는 곳이나 은신처: 바리케이드 · 보관함 · 수도 · 전기 · 청구서, 제작으로 만든 불 · 밭 · 우리.',
    keys: [{ id: 'home', line: 'home: moved in: place · barricade +1 · stored: thing · took: thing · water on|off · power on|off · rent paid · fridge — about where the user character lives or hides', when: (S, env) => !env?.text || /home|house|room|shelter|hideout|barricade|board(?:ed)? up|rent|bill|water|power|electric|fridge|집|방|은신처|거처|바리케이드|막았|집세|월세|청구서|수도|전기|냉장고|보관/i.test(env.text) }],
    watch: ['time'],
    start(env) {
        let u = { modern: true, water: true, power: true }; try { u = env.world('utilities'); } catch (e) { /* plain */ }
        return { place: '', bar: 0, box: [], water: !!u.water, power: !!u.power, modern: u.modern !== false, spots: {}, fridge: false, clock: 0, due: WEEK, owed: 0 };
    },
    reduce(S, { k, v }, env) {
        if (k === 'time') { S.clock += hoursOf(v); if (S.place && env?.cfg?.rent !== false && S.modern) while (S.clock >= S.due) { S.owed++; S.due += WEEK; } return; }
        const L = homeLine(v);
        if (!L) return;
        if (L.kind === 'place') S.place = L.what.slice(0, 30);
        else if (L.kind === 'bar') S.bar = clamp(S.bar + L.n, 0, 4);
        else if (L.kind === 'store') { if (!S.box.includes(L.what)) S.box.push(L.what.slice(0, 30)); if (S.box.length > 30) S.box.shift(); return [['lost', L.what]]; }
        else if (L.kind === 'take') { const at = S.box.findIndex((x) => x === L.what); if (at >= 0) { S.box.splice(at, 1); return [['got', L.what]]; } }
        else if (L.kind === 'water') S.water = L.on;
        else if (L.kind === 'power') S.power = L.on;
        else if (L.kind === 'paid') { if (S.owed > 0) { const n = S.owed; S.owed = 0; return [['cash', `-${n * Math.round(basePay(env) * 40)} | 집세`]]; } }
        else if (L.kind === 'spot') S.spots[L.spot] = (S.spots[L.spot] ?? 0) + 1;
        else if (L.kind === 'fridge') S.fridge = true;
        S.cold = S.fridge && S.power;
    },
    stateLines: (S) => (S.place || S.bar || Object.keys(S.spots).length ? [`home: ${[S.place, S.bar ? `barricade ${S.bar}/4` : '', S.modern ? `water ${S.water ? 'on' : 'off'}, power ${S.power ? 'on' : 'off'}` : '', Object.keys(S.spots).join(' ')].filter(Boolean).join('; ')}`] : []),
    note(S) {
        const bits = [];
        if (S.place) bits.push(`Home: ${S.place}.`);
        if (S.modern && (!S.water || !S.power)) bits.push(`${!S.water ? 'No running water' : ''}${!S.water && !S.power ? ' and ' : ''}${!S.power ? 'no power' : ''} there now.`);
        if (S.bar) bits.push(`Barricades ${['', 'thin', 'some', 'solid', 'very solid'][S.bar]}.`);
        const sp = Object.keys(S.spots).map((s) => ({ fire: 'a fire pit', roof: 'a roof', field: 'a field', pen: 'an animal pen', bench: 'a workbench' }[s]));
        if (sp.length) bits.push(`They have built: ${sp.join(', ')}.`);
        if (S.owed) bits.push(`Rent is overdue (${S.owed} week${S.owed > 1 ? 's' : ''}).`);
        return bits.length ? { state: [bits.join(' ')] } : null;
    },
    hud: (S) => (S.owed ? ['🏠 집세!'] : S.bar ? [`🏠 ${'▮'.repeat(S.bar)}`] : []),
    chip: ({ k, v }) => (k === 'home' ? `🏠 ${String(v).split('|')[0].slice(0, 14)}` : ''),
    render(el, api) {
        const S = api.state() ?? {}, env = api.env, unit = (() => { try { return env.world('money').unit; } catch (e) { return ''; } })();
        el.innerHTML = `${card(`🏠 ${esc(S.place || '아직 정한 곳이 없어요')}`, `<div class="mb4-row"><span class="mb4-row-k">바리케이드</span><span class="mb4-row-v">${'▮'.repeat(S.bar ?? 0)}${'▯'.repeat(4 - (S.bar ?? 0))}</span></div>
            ${S.modern ? `<div class="mb4-row"><span class="mb4-row-k">🚰 수도</span><span class="mb4-row-v">${S.water ? '나와요' : '끊겼어요'}</span></div><div class="mb4-row"><span class="mb4-row-k">💡 전기</span><span class="mb4-row-v">${S.power ? '들어와요' : '끊겼어요'}</span></div>` : '<small>수도 · 전기가 원래 없는 세계예요.</small>'}
            ${S.fridge ? `<div class="mb4-row"><span class="mb4-row-k">🧊 냉장</span><span class="mb4-row-v">${S.cold ? '차가워요 (음식이 안 상해요)' : '전기가 없어요'}</span></div>` : ''}
            ${S.owed ? `<div class="mb4-row"><span class="mb4-row-k">📬 밀린 집세</span><span class="mb4-row-v">${S.owed}주 · ${esc(money(S.owed * Math.round(basePay(env) * 40), unit))} <button class="mb4-btn sm" data-act="pay">냈어요</button></span></div>` : ''}`)}
        ${card('만든 자리', Object.keys(S.spots ?? {}).length ? `<div class="mb4-chips">${Object.keys(S.spots).map((s) => `<span class="mb4-chip">${SPOTS[s][0]} ${SPOTS[s][1]}</span>`).join('')}</div>` : hint('🔨 제작으로 불 · 지붕 · 밭 · 우리를 지으면 여기 생겨요.'))}
        ${card('보관함', (S.box ?? []).length ? `<div class="mb4-chips">${S.box.map((x) => `<button class="mb4-chipbtn" data-act="take" data-v="${esc(x)}" title="꺼내기">${esc(x)}</button>`).join('')}</div>` : hint('비어 있어요.'))}
        <div class="mb4-btnrow"><button class="mb4-btn ghost sm" data-act="bar">🪵 바리케이드 +1</button><button class="mb4-btn ghost sm" data-act="water">🚰 수도 ${S.water ? '끊김' : '나옴'}</button><button class="mb4-btn ghost sm" data-act="power">💡 전기 ${S.power ? '끊김' : '들어옴'}</button></div>`;
        acts(el, {
            pay: () => api.fix('home', 'rent paid'), bar: () => api.fix('home', 'barricade +1'), take: (v) => api.fix('home', `took: ${v}`),
            water: () => api.fix('home', `water ${S.water ? 'off' : 'on'}`), power: () => api.fix('home', `power ${S.power ? 'off' : 'on'}`),
        });
    },
};

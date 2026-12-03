// 🎮 묶음 테마 넷. 색은 박지 않고 미트볼의 토큰(--mb4-ink · surface · accent → --mb-*)에서 color-mix로 — 테마마다
// 다른 건 모양뿐(모서리 · 선 · 글꼴 · 줄무늬). 단추처럼 창 규칙(#mb4-win .mb4-btn)이 이기는 곳은 같은 무게로 덮어요.
const S = (id, body) => body.replace(/@/g, `:root.mb4-th-${id}`);
export const THEMES = [
    { id: 'life', name: '🏠 인생 시뮬', css: S('life', `
@ :is(.mb4-ui, .mb4-pop) { --mb-bw: 1.5px; --mb-r1: 14px; --mb-r2: 22px; --mb-fill: color-mix(in srgb, var(--mb-accent) 20%, var(--mb-surface)); --mb-fill-2: color-mix(in srgb, var(--mb-accent) 38%, var(--mb-surface)); }
@ :is(.mb4-card-h, .mb4-sh) { border-bottom: 3px solid color-mix(in srgb, var(--mb-accent) 45%, transparent); }
@ :is(#mb4-win .mb4-btn, .mb4-ui .mb4-btn) { border-radius: 999px; }
@ .mb4-meter > i, @ .mb4-bar-t > i { border-radius: 999px; }`) },
    { id: 'self', name: '🏝 자급자족', css: S('self', `
@ :is(.mb4-ui, .mb4-pop) { --mb-bw: 2px; --mb-r1: 5px; --mb-r2: 8px; --mb-fill: color-mix(in srgb, var(--mb-accent) 26%, var(--mb-surface)); }
@ :is(#mb4-panel, #mb4-win, .mb4-card, .mb5-card) { background-image: repeating-linear-gradient(0deg, color-mix(in srgb, var(--mb-ink) 4%, transparent) 0 1px, transparent 1px 9px) !important; }
@ :is(.mb4-card-h, .mb4-sh) { letter-spacing: .02em; }
@ :is(#mb4-win .mb4-btn, .mb4-ui .mb4-btn) { border-radius: 4px; border-bottom-width: 3px; }`) },
    { id: 'apoc', name: '🧟 아포칼립스', css: S('apoc', `
@ :is(.mb4-ui, .mb4-pop) { --mb-bw: 1.5px; --mb-r1: 2px; --mb-r2: 3px; --mb-fill: color-mix(in srgb, var(--mb-accent) 22%, var(--mb-surface)); }
@ :is(.mb4-card, .mb5-card) { border-style: dashed !important; }
@ :is(.mb4-card-h, .mb4-sh b) { font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; text-transform: uppercase; letter-spacing: .04em; }
@ .mb4-card-h { display: inline-block; padding: 0 6px; background: color-mix(in srgb, var(--mb-ink) 10%, transparent); transform: rotate(-1deg); }
@ :is(#mb4-win .mb4-btn, .mb4-ui .mb4-btn) { border-radius: 2px; }`) },
    { id: 'rpg', name: '⚔ 판타지 RPG', css: S('rpg', `
@ :is(.mb4-ui, .mb4-pop) { --mb-bw: 3px; --mb-r1: 6px; --mb-r2: 10px; --mb-fill: color-mix(in srgb, var(--mb-accent) 24%, var(--mb-surface)); }
@ :is(#mb4-panel, #mb4-win, .mb4-card, .mb5-card) { border-style: double !important; }
@ :is(.mb4-card-h, .mb4-sh b, .mb4-big) { font-family: Georgia, 'Noto Serif KR', 'Nanum Myeongjo', serif; }
@ :is(#mb4-win .mb4-btn, .mb4-ui .mb4-btn) { border-radius: 6px; }`) },
];

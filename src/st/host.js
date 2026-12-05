// Everything that touches the chat application lives in src/st/. This file: saved settings and per-chat data.
export const KEY = 'meatball5';
export const OLD_KEY = 'meatball4';   // 미트볼 4: read once to carry a chat over (copied, never changed)          // settings key, chat-metadata key, prompt-slot prefix: all our own
export const VERSION = '5.2.6';

export const ctx = () => globalThis.SillyTavern.getContext();

const DEFAULTS = { v: 1, on: true, asked: false, paused: false, offNew: false, profile: '', hud: true, chips: true, side: 'right', apps: {}, cards: {} };
// 4.21 the edge panel. open: unfolded (else the icon rail) · mode: 'over' (lies on the chat) | 'push' (moves the chat aside)
// layout: 'panel' | 'corner' (the four corners, wide screens only) · sec: which sections are folded shut · show: on the screen at all
export const PANEL = { open: false, mode: 'over', layout: 'panel', show: true, sec: {} };
export function cfg() {
    const es = ctx().extensionSettings;
    // 5.0 이어받기: the first start after 미트볼 4 starts from a copy of its settings (its own stay as they were)
    if (!es[KEY] && es[OLD_KEY] && typeof es[OLD_KEY] === 'object') { try { es[KEY] = carry4(structuredClone(es[OLD_KEY])); } catch (e) { /* starts fresh */ } }
    const fresh = !es[KEY];
    const s = (es[KEY] ??= structuredClone(DEFAULTS));
    // 4.19: one look that follows the SillyTavern theme; an old 「겉모습」 value (cozy · theme) stays in the file but is not read
    // 4.21 🐱 미트볼 콘팩 (the mascot's faces and the reaction stickers) became something you get from the market.
    // Someone who already used Meatball has seen the mascot all along, so they keep it; a new person starts without it.
    if (typeof s.conpack !== 'boolean') s.conpack = !fresh && (s.asked === true || Object.keys(s.apps ?? {}).length > 0);
    if (!s.panel || typeof s.panel !== 'object') s.panel = { ...structuredClone(PANEL), show: !(s.screen === 'off' || s.hud === false) };
    for (const [k, v] of Object.entries(PANEL)) if (s.panel[k] === undefined) s.panel[k] = structuredClone(v);
    if (s.side !== 'left' && s.side !== 'right') s.side = 'right';
    for (const [k, v] of Object.entries(DEFAULTS)) if (s[k] === undefined) s[k] = structuredClone(v);
    return s;
}
// 미트볼 4 settings -> 5: apps that were folded into others, or taken apart, keep the person's switch where it went
export function carry4(s) {
    const apps = s.apps ?? {}, on = (id) => apps[id]?.on === true;
    if (on('album')) { (apps.record ??= {}).on = true; }   // 🏆 앨범's kept scenes live in 📒 기록 now (its achievements in 🎁 보상)
    if (on('gamemode')) { (apps.mood ??= {}).on = true; }  // 게임 모드 was taken apart: its feelings are 🫧 무들렛 (the game apps are picked again)
    delete apps.album; delete apps.gamemode; delete s.momentGot;
    // 게임 모드's pack themes become the 🎮 bundle themes (worn while a game app is on; a theme picked by hand stays first)
    const PACK = { 'sim-life': 'life', life: 'life', self: 'self', farm: 'self', island: 'self', apoc: 'apoc', survive: 'apoc', rpg: 'rpg' };
    if (s.panel && PACK[s.panel.theme]) { s.bundleTheme = PACK[s.panel.theme]; delete s.panel.theme; }
    s.apps = apps; s.from4 = true;
    return s;
}
export const saveCfg = () => { try { ctx().saveSettingsDebounced(); } catch (e) { /* saved on the next change */ } };

export const hasChat = () => { try { return !!ctx().getCurrentChatId?.(); } catch (e) { return false; } };
// This chat's data. Created only when something is about to be written.
export function store(create = false) {
    const md = ctx().chatMetadata;
    if (!md || !hasChat()) return null;
    // 5.0 이어받기: a chat Meatball 4 kept records for starts from a copy of them (the old data stays as it was)
    if (!md[KEY] && md[OLD_KEY] && typeof md[OLD_KEY] === 'object') {
        try {
            const c = { ...structuredClone(md[OLD_KEY]), from4: true };
            // 🏆 앨범's kept scenes now live in 📒 기록
            const shots = c.apps?.album?.shots;
            if (Array.isArray(shots) && shots.length) { ((c.apps.record ??= {}).shots ??= []).push(...shots); }
            md[KEY] = c;
        } catch (e) { /* starts fresh */ }
    }
    if (!md[KEY] && create) md[KEY] = { v: 1, ev: {}, apps: {} };
    return md[KEY] ?? null;
}
// 5.2.3 쉬기 per chat. Usually Meatball works in every chat but those switched off (st.off). With 「기본은 꺼 두기」 (cfg.offNew)
// it works only in chats switched on one by one (st.chatOn). Both marks are written together, so a chat keeps its state
// when the default is changed later.
export const offHere = (c = cfg(), st = store(false)) => (c?.offNew ? st?.chatOn !== true : !!st?.off);
export function setHere(on) {
    const st = store(true);
    if (!st) return false;
    st.chatOn = !!on; st.off = !on;
    saveChat();
    return true;
}
// Saving this chat's data rewrites the whole chat file. Many small saves close together (and one right on top of the
// application's own save after a reply) can collide on Windows (EPERM on rename). So saves are gathered: one save a
// moment after the last change, and none while a reply is being written or just after it was saved by the application.
// The data lives in the chat's metadata, so the application's own save carries it too; nothing waits forever.
const SAVE_WAIT = 1200;
let saveTimer = null, saveFor = '', hold = () => false;
export const holdSaves = (fn) => { hold = typeof fn === 'function' ? fn : () => false; };
function flushChat(tries = 0) {
    saveTimer = null;
    try {
        const c = ctx();
        if (!c.getCurrentChatId?.() || c.getCurrentChatId() !== saveFor) return;   // the chat was switched: it was saved on the way out
        if (tries < 20 && hold()) { saveTimer = setTimeout(() => flushChat(tries + 1), SAVE_WAIT); return; }
        (c.saveMetadataDebounced ?? c.saveMetadata)?.();
    } catch (e) { /* saved with the next message */ }
}
export const saveChat = () => {
    try { saveFor = ctx().getCurrentChatId?.() ?? ''; } catch (e) { saveFor = ''; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => flushChat(0), SAVE_WAIT);
};

// One key per character card or group, for data that should follow them from chat to chat.
export const cardKey = () => { try { const c = ctx(); return c.groupId ? `g:${c.groupId}` : c.characters?.[c.characterId]?.avatar ? `c:${c.characters[c.characterId].avatar}` : ''; } catch (e) { return ''; } };
export const names = () => { const c = ctx(); return { user: c.name1 ?? '', char: c.name2 ?? '' }; };
export const profiles = () => (ctx().extensionSettings?.connectionManager?.profiles ?? []).map((p) => ({ id: p.id, name: p.name ?? p.id }));
// 5.2.5 SillyTavern's own top-bar drawers (확장 · 설정 …) lie over everything of ours (z 4005), and putting one away
// later (a tap outside) took our window with it. Asked from inside one, it is put away first; a pinned one stays.
export async function leaveStDrawer(from = null) {
    try {
        const box = from?.closest?.('.drawer-content') ?? document.querySelector('#top-settings-holder .drawer-content.openDrawer');
        if (!box?.classList.contains('openDrawer') || box.classList.contains('pinnedOpen')) return false;
        const t = box.closest('.drawer')?.querySelector(':scope > .drawer-toggle');
        if (!t) return false;
        t.click();
        await new Promise((ok) => setTimeout(ok, 80));   // (its closing has started: our window opens on top of nothing)
        return true;
    } catch (e) { return false; }
}
export const toast = (msg, kind = 'info') => { try { globalThis.toastr?.[kind]?.(msg, '미트볼'); } catch (e) { /* notices are optional */ } };

// Traces of earlier generations in this chat (read-only; never changed or removed).
const OLD = { v1: 'statussim', v2: 'meatlite', v3: 'meatball_status3' };
export function oldData() {
    const md = ctx().chatMetadata ?? {};
    return Object.entries(OLD).filter(([, k]) => md[k] && typeof md[k] === 'object').map(([gen]) => gen);
}

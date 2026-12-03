// Pixel pictures for things (5.1): one sheet of 9×9 px emoji (img/px/emoji.png, PixelTwemoji — CC BY 4.0, see
// img/px/LICENSE.txt), its index (src/ui/pxdata.js) and the name -> emoji word list (src/core/pxdict.js). All three are
// fetched the first time a thing's slot is drawn with 「색 아이콘」 on; with 선만 / 이모지 nothing is fetched.
// A picture is only ever drawn at a whole multiple of 9 px (2×, 3×, 4×), so every dot stays square.
let IDX = null, DATA = null, DICT = null, MAP = null, loading = null;
const BASE = (() => { try { return new URL('../../img/px/emoji.png', import.meta.url).href; } catch (e) { return ''; } })();
const V = '5.1.0';
export const ready = () => !!IDX;
export function load() {
    return (loading ??= Promise.all([import('./pxdata.js'), import('../core/pxdict.js'), import('../core/pxmap.js')]).then(([d, w, m]) => {
        DATA = d; DICT = w; MAP = m.LI_PX;
        IDX = new Map(d.KEYS.split('\u0001').map((k, i) => [k, i]));
        style();
        return true;
    }).catch((e) => { loading = null; console.warn('[meatball] pixel icons', e); return false; }));
}
function style() {
    if (typeof document === 'undefined' || document.getElementById('mb5-px-css')) return;
    const st = document.createElement('style');
    st.id = 'mb5-px-css';
    st.textContent = `.mb5-px{display:inline-block;flex:none;width:calc(9px*var(--k));height:calc(9px*var(--k));background:url("${BASE}?v=${V}") no-repeat;background-size:calc(${DATA.COLS * 9}px*var(--k)) calc(${DATA.ROWS * 9}px*var(--k));background-position:calc(-9px*var(--k)*var(--c)) calc(-9px*var(--k)*var(--r));image-rendering:pixelated;image-rendering:crisp-edges;vertical-align:middle}`;
    document.head.appendChild(st);
}
const bare = (e) => String(e ?? '').replace(/️/g, '');
export const has = (e) => !!IDX?.has(bare(e));
// the emoji for a thing: its own word first, then the line drawing's twin ('' when none, or not loaded yet)
export function emojiOf(name, lineName = '', pick = '') {
    if (!IDX) return '';
    const fromPick = pick && MAP[pick];
    const e = fromPick || DICT.emojiFor(name) || (lineName && MAP[lineName]) || '';
    return e && IDX.has(e) ? e : '';
}
// the scale for a slot whose line icon is px pixels: a little bigger than the line icon, never past the slot
export const scaleFor = (px) => Math.max(2, Math.floor((px * 1.3) / 9));
export function tag(e, k = 3, attrs = '') {
    const i = IDX?.get(bare(e));
    if (i == null) return '';
    return `<span class="mb5-px" style="--k:${k};--c:${i % DATA.COLS};--r:${Math.floor(i / DATA.COLS)}" role="img" aria-hidden="true"${attrs}></span>`;
}

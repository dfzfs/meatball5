// 🎮 미트볼 순간 — 미트볼 5에서는 「말 걸기 묶음」(meatball5-talk) 안의 앱. 앱스토어에서 내려받고 켜면 돌고, 끄면 멈춰요.
// 미트볼 쪽에서는 보통 앱과 똑같이 보여요: 켜기 = onEnable(시작) · 끄기 = onDisable(멈춤) · 앱 화면 = 설정.
// 설정은 예전 그대로 extension_settings.meatball_moment에 있어서, 전에 고른 것이 이어져요.
import * as M from './moment.js';

const VERSION = '1.1.2';
export default {
    api: 1, id: 'moment', name: '미트볼 순간', icon: '🎮', color: '#e76f51', cost: 'tap', version: VERSION,
    desc: '소설이 흘러가다 내가 답하거나 고를 순간(대화 · 문자 · 통화 · 갈림길 · 주사위)이 오면 답 밑에 카드가 떠요.',
    onEnable() { M.start().then((why) => { if (why === 'separate') globalThis.toastr?.warning?.('따로 깐 옛 「미트볼 순간」 확장이 있어서 그쪽이 돌아요. 확장 관리에서 지우고 새로 고쳐 주세요.'); }).catch((e) => console.warn('[meatball] moment', e)); },
    onDisable() { M.stop(); },
    render(el, api) {
        if (M.separate()) { el.innerHTML = api.kit.card('🎮 미트볼 순간', api.kit.hint('따로 깐 옛 「미트볼 순간」 확장(0.19 이하)이 있어서 그쪽이 돌고 있어요. 실리태번 확장 관리에서 그 확장을 지우고 새로 고치면 여기서 써요. 설정은 그대로 이어져요.')); return; }
        M.drawSettings(el, api.kit);
    },
};

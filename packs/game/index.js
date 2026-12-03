// 🎮 게임 묶음 — 미트볼 5의 따로 받는 앱 묶음. 앱은 미트볼 › 앱스토어에서 하나씩 켜고 꺼요(켠 것끼리만 이어져요).
// 묶음 테마 넷은 게임 앱이 하나라도 켜져 있는 동안 화면 꾸미기 › 테마에 나와요.
import { THEMES } from './themes.js';
import skills from './skills.js';
import traits from './traits.js';
import job from './job.js';
import chance from './chance.js';
import reward from './reward.js';
import gear from './gear.js';
import home from './home.js';
import craft from './craft.js';
import market from './market.js';
import loot from './loot.js';
import infect from './infect.js';
const all = [skills, traits, job, chance, reward, gear, home, craft, market, loot, infect];
for (const a of all) a.themes = THEMES;
(globalThis.MeatballApps ??= []).push(...all);

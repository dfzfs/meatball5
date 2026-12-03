// 말 걸기 묶음 — 미트볼 5의 따로 받는 앱 묶음. 앱은 미트볼 › 앱스토어에서 하나씩 켜고 꺼요.
import a1 from './moment/app.js';
import a2 from './choices.js';
import a3 from './dice.js';
import a4 from './contacts.js';
import a5 from './group.js';
import a6 from './touch.js';
(globalThis.MeatballApps ??= []).push( a1, a2, a3, a4, a5, a6);

// 지시 묶음 — 미트볼 5의 따로 받는 앱 묶음. 앱은 미트볼 › 앱스토어에서 하나씩 켜고 꺼요.
import a1 from './director.js';
import a2 from './echo.js';
import a3 from './guard.js';
(globalThis.MeatballApps ??= []).push( a1, a2, a3);

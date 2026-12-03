// 4.30: 🎮 미트볼 순간 leaves Meatball — a downloaded app (meatball4-moment) like the other 26. Made-up names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { src } from './harness.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('4.30: nothing of 미트볼 순간 is left inside Meatball; the pictures it uses stay in img/', () => {
    assert.match(JSON.parse(read('manifest.json')).version, /^5\./);
    assert.equal(existsSync(new URL('../moment', import.meta.url)), false);
    assert.equal(existsSync(new URL('../src/st/bundle.js', import.meta.url)), false);
    assert.doesNotMatch(read('index.js'), /syncMoment|bundle/);
    assert.doesNotMatch(read('src/ui/win.js'), /bundle\.|momentCard|\['moment', '🎮 순간'\]/);
    for (const f of ['img/icons/icon_talk.png', 'img/mascot_idle.webp', 'img/meatcon/heart.webp']) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
});

test('it is listed in 앱스토어 › 재미 as a download, and whoever had it 「받음」 keeps it on', async () => {
    const { BUILTIN, SHELVES } = await import(src('apps/catalog.js'));
    const a = BUILTIN.find((x) => x.id === 'moment');
    assert.equal(a.ext, 'meatball5-talk'); assert.equal(a.cost, 'tap');
    assert.ok(JSON.stringify(SHELVES).includes('"moment"'));
    assert.match(read('src/st/runtime.js'), /cfg\(\)\.momentGot === true && appCfg\('moment'\)\.on === undefined\) \{ appCfg\('moment'\)\.on = true; delete cfg\(\)\.momentGot/);
    const def = (await import(src('apps/moment.js'))).default;
    const { checkDef } = await import(src('core/registry.js'));
    assert.equal(checkDef(def), '');
    assert.equal(typeof def.onEnable, 'function'); assert.equal(typeof def.onDisable, 'function');
});

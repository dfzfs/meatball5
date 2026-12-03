// 5.0.1 page translators leave Meatball's screens alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page, src } from './harness.mjs';

test('Meatball roots get translate="no" (now and when added later); story text does not', async () => {
    const dom = page(), d = dom.window.document;
    d.body.insertAdjacentHTML('beforeend', '<div id="mb4-corners" class="mb4-ui"><b>MP</b></div><div class="mes_text">이야기</div>');
    const { guardTranslate, stopGuard } = await import(src('st/notrans.js'));
    guardTranslate(d);
    assert.equal(d.getElementById('mb4-corners').getAttribute('translate'), 'no');
    assert.ok(d.getElementById('mb4-corners').classList.contains('notranslate'));
    const mes = d.querySelector('.mes_text');
    mes.insertAdjacentHTML('beforeend', '<div class="mb5-card">✨ 레벨 2</div>');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(d.querySelector('.mb5-card').getAttribute('translate'), 'no');
    assert.equal(mes.getAttribute('translate'), null, 'the story stays translatable');
    stopGuard();
});

test('🌐 screen translation: an abbreviation with an icon in front is not sent; real words still are', async () => {
    const { needs } = await import(src('core/tr.js'));
    assert.equal(needs('🔷 MP'), false);
    assert.equal(needs('❤️ HP'), false);
    assert.equal(needs('MP'), false);
    assert.equal(needs('🍞 fresh bread'), true);
    assert.equal(needs('Tired after work'), true);
});

test('🌐 an old machine answer for «🔷 MP» is not shown any more; a hand correction still is', async () => {
    const { lookup } = await import(src('core/tr.js'));
    const D = { '🔷 MP': { t: '🔷 국회의원', c: 'phrase' }, '❤️ HP': { t: '❤️ 체력', c: 'phrase', k: 1 } };
    const dict = { D, get: (k) => D[k] };
    assert.equal(lookup('🔷 MP', dict), '🔷 MP');
    assert.equal(lookup('❤️ HP', dict), '❤️ 체력');
});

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

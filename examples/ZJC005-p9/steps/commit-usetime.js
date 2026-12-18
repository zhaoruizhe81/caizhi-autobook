async page => {
  const CONFIG = { stepNo: 90, name: 'commit-usetime', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const ctx = page.context();
  const sleep2 = ms => page.waitForTimeout(ms);
  const exe = ctx.pages().find(p => p.url().includes('toExercise'));
  if (!exe) throw new Error('NO_EXE_TAB');
  await exe.evaluate(() => {
    if (!window.__P9NET) {
      window.__P9NET = [];
      const oo = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__u = m + ' ' + String(u).slice(0, 200); return oo.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function (b) {
        try { if (/usetime/i.test(this.__u || '')) {
          this.addEventListener('load', () => window.__P9NET.push('XHR ' + this.__u + ' :: ' + String(b || '').slice(0, 200) + ' => ' + String(this.responseText || '').slice(0, 120)));
        } } catch (e) {}
        return os.apply(this, arguments);
      };
    }
    window.__P9NET_CUT = (window.__P9NET || []).length;
  });
  OUT.barBefore = await exe.evaluate(() => { const t = document.body.innerText || ''; const i = t.indexOf('已用时'); return i >= 0 ? t.slice(i, i + 14).replace(/\s+/g, ' ') : null; });
  OUT.handlerType = await exe.evaluate(() => typeof window.onbeforeunload);
  if (OUT.handlerType !== 'function') throw new Error('NO_BEFOREUNLOAD_HANDLER');
  OUT.fired = await exe.evaluate(async () => {
    const ret = window.onbeforeunload();
    await new Promise(res => setTimeout(res, 2500));
    return String(ret).slice(0, 40);
  });
  await sleep2(2500);
  OUT.net = await exe.evaluate(() => (window.__P9NET || []).slice(window.__P9NET_CUT || 0));
  OUT.result = 'DONE';
  return OUT;
}

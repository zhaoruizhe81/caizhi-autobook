// 最终落库：手动调用 window.onbeforeunload()（= holdOperaTime(taskTime)，不导航不销毁页面）
// → XHR POST /api/class/accountCompanyRecord/update/usetime 必完成 → 抓 useTime 与服务端响应。
async page => {
  const ctx = page.context();
  const sleep = ms => page.waitForTimeout(ms);
  const exe = ctx.pages().find(p => p.url().includes('toExercise'));
  if (!exe) throw new Error('NO_EXE_TAB');
  const out = {};
  // 确保埋点在（若已装则复用）
  await exe.evaluate(() => {
    if (!window.__P5NET) {
      window.__P5NET = [];
      const oo = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__u = m + ' ' + String(u).slice(0, 200); return oo.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function (b) {
        try { if (/usetime/i.test(this.__u || '')) {
          this.addEventListener('load', () => window.__P5NET.push('XHR ' + this.__u + ' :: ' + String(b || '').slice(0, 200) + ' => ' + String(this.responseText || '').slice(0, 120)));
        } } catch (e) {}
        return os.apply(this, arguments);
      };
    }
    const n = (window.__P5NET || []).length;
    window.__P5NET_CUT = n;
  });
  out.barBefore = await exe.evaluate(() => { const t = document.body.innerText || ''; const i = t.indexOf('已用时'); return i >= 0 ? t.slice(i, i + 14).replace(/\s+/g, ' ') : null; });
  out.handlerType = await exe.evaluate(() => typeof window.onbeforeunload);
  if (out.handlerType !== 'function') throw new Error('NO_BEFOREUNLOAD_HANDLER');
  out.fired = await exe.evaluate(async () => {
    const ret = window.onbeforeunload();
    await new Promise(res => setTimeout(res, 2500));
    return String(ret).slice(0, 40);
  });
  await sleep(2000);
  out.net = await exe.evaluate(() => (window.__P5NET || []).slice(window.__P5NET_CUT || 0));
  return out;
}

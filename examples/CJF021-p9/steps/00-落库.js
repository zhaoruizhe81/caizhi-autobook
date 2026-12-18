// CJF013-p6 / 00 落库：对现开实训页手动调 window.onbeforeunload()（handler=holdOperaTime，直接调用不触发导航），
// 抓 holdOperaTime 请求与响应。不 goto、不重开、不清计时器。中间落库与交卷后落库复用。
async page => {
  const CONFIG = { stepNo: 0, name: '路线B落库', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const OUTX = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  OUTX.handlerType = await exe.evaluate(() => typeof window.onbeforeunload);
  if (OUTX.handlerType !== 'function') throw new Error('NO_UNLOAD_HANDLER');
  OUTX.bar = await exe.evaluate(() => { const t = document.body.innerText || ''; const i = t.indexOf('已用时'); return i >= 0 ? t.slice(i, i + 14).replace(/\s+/g, ' ') : null; });
  OUTX.net = await exe.evaluate(async () => {
    const log = [];
    try {
      if (!window.__P6NET) {
        window.__P6NET = [];
        const of = window.fetch;
        window.fetch = function (...a) {
          const u = String(a[0] || '');
          try { if (/usetime|holdopera/i.test(u)) {
            const p = of.apply(this, a);
            window.__P6NET.push('FETCH ' + u.slice(0, 160) + ' :: ' + String(a[1] && a[1].body || '').slice(0, 200));
            p.then(r => r.clone().text().then(t => window.__P6NET.push('RESP ' + u.slice(0, 160) + ' => ' + t.slice(0, 120))).catch(() => {}));
          } } catch (e) {}
          return of.apply(this, a);
        };
      }
    } catch (e) { return ['HOOK_ERR ' + String(e).slice(0, 60)]; }
    try { window.onbeforeunload(); } catch (e) { return ['FIRE_ERR ' + String(e).slice(0, 80)]; }
    await new Promise(res => setTimeout(res, 3000));
    return (window.__P6NET || []).slice(-6);
  });
  await page.waitForTimeout(2000);
  OUTX.netLate = await exe.evaluate(() => (window.__P6NET || []).slice(-6));
  OUTX.barAfter = await exe.evaluate(() => { const t = document.body.innerText || ''; const i = t.indexOf('已用时'); return i >= 0 ? t.slice(i, i + 14).replace(/\s+/g, ' ') : null; });
  OUT.result = 'DONE';
  OUT.detail = OUTX;
  return OUT;
}

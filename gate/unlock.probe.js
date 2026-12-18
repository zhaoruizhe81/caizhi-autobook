// gate 解锁探针（由 scripts/gate.py unlock 调用，只清页面侧 __czwl_lock，不碰业务）
// 受控请求（申报/交卷/推游标）只从 student 与账套两个域发出，这两个域清不干净才算失败；
// 其余域的 lock 没有拦截效果，能清就清。当前没打开的域用隐藏 iframe 临时打开（initScript 会注入 hook 与同源存储）。
async page => {
  const CRITICAL = ['https://student.caizhiweilai.com/', 'https://fintaxjyb.yunzhangfang.com/'];
  const BEST_EFFORT = ['https://report.yunzhangfang.com/', 'https://uc.caizhiweilai.com/'];
  const out = { ok: true, frames: 0, cleared: 0, failed: [], skipped: [] };
  const originOf = (u) => { try { return new URL(u).origin; } catch (e) { return null; } };
  const clean = async (f) => {
    out.frames++;
    try {
      const had = await f.evaluate(() => { const h = !!localStorage.getItem('__czwl_lock'); localStorage.removeItem('__czwl_lock'); return h; });
      if (had) out.cleared++;
      return true;
    } catch (e) {
      out.failed.push((originOf(f.url()) || f.url()).slice(0, 60) + ' ' + String(e).slice(0, 80));
      return false;
    }
  };
  const pg = page.context().pages()[0];
  if (!pg) return { ok: false, err: 'NO_PAGE' };
  await pg.bringToFront().catch(() => null);
  const have = new Set();
  for (const f of pg.frames()) { const o = originOf(f.url()); if (o) have.add(o); await clean(f); }
  for (const [list, critical] of [[CRITICAL, true], [BEST_EFFORT, false]]) {
    for (const u of list) {
      const origin = originOf(u);
      if (have.has(origin)) continue;
      await pg.evaluate((src) => {
        const i = document.createElement('iframe');
        i.setAttribute('data-czwl-unlock', '1');
        i.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none';
        i.src = src; document.body.appendChild(i); return true;
      }, u);
      let kid = null;
      for (let i = 0; i < 30 && !kid; i++) {
        await pg.waitForTimeout(500);
        kid = pg.frames().find(f => originOf(f.url()) === origin && f !== pg.mainFrame());
      }
      if (kid) { await pg.waitForTimeout(1200); await clean(kid); }
      else if (critical) out.failed.push('iframe 未加载 ' + origin);
      else out.skipped.push(origin);
      await pg.evaluate(() => document.querySelectorAll('iframe[data-czwl-unlock]').forEach(i => i.remove()));
    }
  }
  out.ok = out.failed.length === 0;
  return out;
}

// 坐标 dispatch 序列点「选择生产原料」→ dump 菜单 → 坐标 dispatch 点「一键领料」→ 回读。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-pickll-coord', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const r1 = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 10, clientY: rc.y + 10 }));
    return 'OK@' + Math.round(rc.x) + ',' + Math.round(rc.y);
  });
  await sleep(3000);
  const menu1 = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const items = [...document.querySelectorAll('.ant-dropdown-menu-item')].filter(x => x.getBoundingClientRect().width > 0);
    return items.map(x => ({ t: nz(x.innerText), r: (x => { const b = x.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; })(x) }));
  });
  let r2 = 'NO_MENU';
  const target = menu1.find(m => m.t === '一键领料');
  if (target) {
    r2 = await f.evaluate((c) => {
      const items = [...document.querySelectorAll('.ant-dropdown-menu-item')];
      const t = items.find(x => (x.innerText || '').replace(/\s/g, '') === '一键领料');
      if (!t) return 'GONE';
      const b = t.getBoundingClientRect();
      for (const ty of ['mousedown', 'mouseup', 'click']) t.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: b.x + 10, clientY: b.y + 10 }));
      return 'OK';
    }, target);
  }
  await sleep(4500);
  const after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.r1 = r1;
  OUT.detail.menu = menu1;
  OUT.detail.r2 = r2;
  OUT.detail.after = after;
  OUT.result = /水果/.test(after) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

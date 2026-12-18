async page => {
  // GJF029-p4 / 23b：生产向导 1→2→3 推进 + 一键领料
  const CONFIG = { stepNo: 19, name: '2431-生产向导重走到3步', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const clickBtn = async (txt) => {
    const r = await f.evaluate((t) => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === t);
      if (!b) return 'NO_BTN:' + t;
      const rc = b.getBoundingClientRect();
      for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
      return 'OK';
    }, txt);
    await sleep(4000);
    return r;
  };
  // 1→2
  OUT.detail.n12 = await clickBtn('下一步');
  // 2→3
  OUT.detail.n23 = await clickBtn('下一步');
  await sleep(2000);
  const t3 = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  OUT.detail.step3 = t3;
  if (!/选择生产原料/.test(t3)) { OUT.result = 'NOT_STEP3'; return JSON.stringify(OUT); }
  // 点「选择生产原料」→ 下拉「一键领料」
  OUT.detail.openMenu = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  await sleep(3000);
  OUT.detail.pickLl = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const items = [...document.querySelectorAll('.ant-dropdown-menu-item')].filter(x => getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().width > 0);
    const target = items.find(x => nz(x.innerText) === '一键领料');
    if (!target) return 'NO_ITEM:' + items.map(x => nz(x.innerText)).join('|');
    const r = target.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) target.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 10, clientY: r.y + 10 }));
    return 'OK';
  });
  await sleep(4000);
  OUT.detail.after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2600);
}

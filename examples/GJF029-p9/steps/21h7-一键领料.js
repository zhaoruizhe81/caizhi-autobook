async page => {
  // GJF029-p4 / 21h7：下拉菜单点「一键领料」→ dump 结果
  const CONFIG = { stepNo: 19, name: '2431-一键领料', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  // 菜单项真实点击（antd dropdown item 需要 mousedown 序列）
  OUT.detail.click = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const items = [...document.querySelectorAll('.ant-dropdown-menu-item')].filter(x => getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().width > 0);
    const target = items.find(x => nz(x.innerText) === '一键领料');
    if (!target) return 'NO_ITEM:' + items.map(x => nz(x.innerText)).join('|');
    const r = target.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) target.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 10, clientY: r.y + 10 }));
    return 'OK';
  });
  await sleep(4000);
  OUT.detail.after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 900));
  OUT.detail.tables = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 80 && b.height > 30 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  });
  // 可能的确认弹窗
  for (const x of leds()) {
    const t = await x.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText));
      return wraps.map(w => ({ title: nz(((w.querySelector('.ant-modal-title') || {}).innerText) || '').slice(0, 30), text: nz(w.innerText).slice(0, 300) }));
    }).catch(() => []);
    if (t.length) OUT.detail['modal_' + rel(x).slice(-20)] = t;
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

async page => {
  // GJF029-p4 / 23e：生成出入库单（生产向导收尾）→ 方法状态验证
  const CONFIG = { stepNo: 19, name: '2431-生成出入库单', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  OUT.detail.click = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '生成出入库单');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  if (OUT.detail.click !== 'OK') throw new Error(OUT.detail.click);
  await sleep(6000);
  for (let i = 0; i < 3; i++) {
    const hit = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      let n = 0;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
        if (b) { b.click(); n++; }
      });
      return n;
    });
    if (!hit) break;
    await sleep(2500);
  }
  // 方法状态
  for (const x of leds()) {
    const t = await x.evaluate(() => (document.body.innerText || '')).catch(() => '');
    if (t.includes('生产核算方法')) {
      OUT.detail.status = (t.replace(/\s+/g, ' ').match(/生产核算方法\s*[^\s]+\s*(已完成|未完成|未开始)/) || [])[1] || '?';
      OUT.detail.salesStatus = (t.replace(/\s+/g, ' ').match(/销售核算方法\s*[^\s]+?\s*(已完成|未完成|未开始)/) || [])[1] || '?';
      break;
    }
  }
  OUT.result = OUT.detail.status === '已完成' ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT).slice(0, 1600);
}

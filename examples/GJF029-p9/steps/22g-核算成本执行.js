async page => {
  // GJF029-p4 / 22g：点「核算成本」→ 抓成本金额
  const CONFIG = { stepNo: 20, name: '2432-核算成本执行', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/xscbhs');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  OUT.detail.click = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '核算成本');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  if (OUT.detail.click !== 'OK') throw new Error(OUT.detail.click);
  for (let i = 0; i < 8; i++) {
    await sleep(4500);
    const t = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1400));
    OUT.detail['s' + i] = t.slice(0, 300);
    if (/生成出入库单|总合计|成本调整/.test(t)) { OUT.detail.done = true; break; }
    await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
        if (b) b.click();
      });
    }).catch(() => {});
  }
  OUT.detail.final = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1200));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3500);
}

// 销售向导「成本调整」trusted click → 回读主页状态与单据单价。
async page => {
  const CONFIG = { stepNo: 0, name: 'sales-cost-adj', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const adj = f.locator('button', { hasText: /成本调整/ }).last();
  if (!(await adj.count())) throw new Error('NO_ADJ_BTN');
  await adj.scrollIntoViewIfNeeded().catch(() => {});
  await adj.click({ timeout: 8000, force: true });
  await sleep(4000);
  // 可能的确认弹窗
  const modal = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .cdk-overlay-container')].filter(x => vis(x) && nz(x.innerText));
    return wraps.map(w => nz(w.innerText).slice(0, 200));
  });
  // 确认弹窗点确定
  const okRes = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    let hit = 'NONE';
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (b) { b.click(); hit = 'OK_CLICKED'; }
    });
    return hit;
  });
  await sleep(6000);
  const t = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.modal = modal;
  OUT.detail.ok = okRes;
  OUT.detail.after = t.slice(0, 300);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

// 导航探针：menuGo 开存货报表页（114001022），供 18c 前置清场。
async page => {
  const CONFIG = { stepNo: 0, name: 'stock-report-nav', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  await closeNote(exe);
  const leds = () => exe.frames().filter(isLedFrame);
  const has = () => leds().some(x => /\/vt\/stock\/stockReport\?/.test(x.url()));
  if (!has()) {
    await menuGo({ submenu: '存货', itemId: '114001022', waitRe: /stockReport/, ms: 25000 });
    for (let i = 0; i < 14 && !has(); i++) await sleep(2000);
  }
  OUT.detail.stockReport = has();
  OUT.detail.frames = leds().length;
  OUT.result = has() ? 'DONE' : 'NAV_FAIL';
  if (!has()) throw new Error('STOCK_REPORT_NOT_OPEN');
  return JSON.stringify(OUT);
}

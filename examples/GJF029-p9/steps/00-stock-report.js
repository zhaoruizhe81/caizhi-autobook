// 开存货报表页（114001022）并 dump 收发存数字（罐头入库 68/31,488.38?）。
async page => {
  const CONFIG = { stepNo: 0, name: 'stock-report-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const leds = () => exe.frames().filter(isLedFrame);
  let sr = leds().find(x => /\/vt\/stock\/stockReport\?/.test(x.url()));
  if (!sr) {
    await menuGo({ submenu: '存货', itemId: '114001022', waitRe: /stockReport/, ms: 25000 });
    for (let i = 0; i < 12 && !sr; i++) { await sleep(2000); sr = leds().find(x => /\/vt\/stock\/stockReport\?/.test(x.url())); }
  }
  if (!sr) throw new Error('NO_STOCK_REPORT');
  await sleep(3000);
  const text = await sr.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1600));
  OUT.detail.text = text;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2200);
}

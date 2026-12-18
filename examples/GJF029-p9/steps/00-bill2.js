// 重读 bill frame 列表（等待加载）。
async page => {
  const CONFIG = { stepNo: 0, name: 'bill-read', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  let billF = null;
  for (let i = 0; i < 10 && !billF; i++) {
    billF = leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/bill'; } catch (e) { return false; } });
    if (!billF) await sleep(2000);
  }
  if (!billF) throw new Error('NO_BILL_FRAME');
  await sleep(4000);
  const text = await billF.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1500));
  const tables = await billF.evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 80 && getComputedStyle(e).display !== 'none';
    return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 1000));
  });
  OUT.detail.text = text;
  OUT.detail.tables = tables;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

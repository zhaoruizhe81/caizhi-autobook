// 直开出库单页（/vt/stock/bill）并 dump 列表。
async page => {
  const CONFIG = { stepNo: 0, name: 'bill-open', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const ca = leds().find(x => /\/vt\/stock\/(costAccounting|xscbhs|sccbhsCtsc)\?/.test(x.url()));
  if (!ca) throw new Error('NO_VT_FRAME');
  const opened = await ca.evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
      w.YZF.GlobalEvent.trigger('openNgPage', { _title: '出入库单', _url: '/vt/stock/bill' });
      return 'OK';
    } catch (e) { return 'ERR:' + e.message; }
  });
  await sleep(8000);
  const billF = leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/bill'; } catch (e) { return false; } });
  let text = '', tables = [];
  if (billF) {
    text = await billF.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1200));
    tables = await billF.evaluate(() => {
      const vis = e => e.getBoundingClientRect().width > 80 && getComputedStyle(e).display !== 'none';
      return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 800));
    });
  }
  OUT.detail.opened = opened;
  OUT.detail.billOpen = !!billF;
  OUT.detail.text = text;
  OUT.detail.tables = tables;
  OUT.result = billF ? 'DONE' : 'NOT_OPEN';
  return JSON.stringify(OUT).slice(0, 3000);
}

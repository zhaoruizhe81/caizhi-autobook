// 直开生产向导（GlobalEvent openNgPage，正规通道）。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-wiz-open', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  if (!ca) throw new Error('NO_COST_ACC');
  const opened = await ca.evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
      w.YZF.GlobalEvent.trigger('openNgPage', { _title: '生产成本核算', _url: '/vt/stock/sccbhsCtsc' });
      return 'OK';
    } catch (e) { return 'ERR:' + e.message; }
  });
  await sleep(9000);
  const wiz = leds().some(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  let t = '';
  if (wiz) {
    const content = leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
    t = (await content.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400)));
  }
  OUT.detail.opened = opened;
  OUT.detail.wizOpen = wiz;
  OUT.detail.wizText = t;
  OUT.result = wiz ? 'DONE' : 'WIZ_NOT_OPEN';
  return JSON.stringify(OUT);
}

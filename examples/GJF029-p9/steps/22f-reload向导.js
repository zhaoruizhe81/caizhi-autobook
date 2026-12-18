async page => {
  // GJF029-p4 / 22f：doNgFun reload 销售向导 → dump 按钮恢复状态
  const CONFIG = { stepNo: 20, name: '2432-reload向导', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/xscbhs');
  if (!content()) throw new Error('NO_CONTENT');
  const trig = await content().evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
      w.YZF.GlobalEvent.trigger('doNgFun', { pageName: 'xscbhs', id: '#reload' });
      return 'OK';
    } catch (e) { return 'ERR:' + e.message; }
  });
  OUT.detail.trig = trig;
  await sleep(6000);
  const f = content();
  OUT.detail.btns = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('button')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 20);
  });
  OUT.detail.head = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 1600);
}

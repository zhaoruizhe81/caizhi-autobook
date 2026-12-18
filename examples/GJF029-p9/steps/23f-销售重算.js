async page => {
  // GJF029-p4 / 23f：方法卡状态 dump + 销售向导重算（继续核算→成本核算→生成出入库单）
  const CONFIG = { stepNo: 20, name: '2432-销售重算', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  if (!ca) throw new Error('NO_COST_ACC');
  await sleep(1500);
  OUT.detail.caText = await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
  // 销售区「继续核算」
  const r = await ca.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button, a, .ant-btn, span')].filter(vis).find(x => nz(x.textContent || '') === '继续核算');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  OUT.detail.continueClick = r;
  await sleep(6000);
  // 销售向导内容
  const xw = leds().find(x => rel(x) === '/vt/stock/xscbhs');
  OUT.detail.xwFound = !!xw;
  if (!xw) { OUT.detail.frames = leds().map(f => rel(f)); OUT.result = 'NO_WIZ'; return JSON.stringify(OUT); }
  await sleep(3000);
  // reload + dump
  await xw.evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (w.YZF && w.YZF.GlobalEvent) w.YZF.GlobalEvent.trigger('doNgFun', { pageName: 'xscbhs', id: '#reload' });
    } catch (e) {}
  });
  await sleep(5000);
  const f = xw;
  OUT.detail.btns = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('button')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 20);
  });
  OUT.detail.head = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2000);
}

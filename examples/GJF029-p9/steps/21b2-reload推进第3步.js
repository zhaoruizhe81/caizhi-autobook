async page => {
  // GJF029-p4 / 21b2：doNgFun reload（接口绑定 → UI 重读）→ 推进第 3 步
  const CONFIG = { stepNo: 19, name: '2431-reload推进第3步', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  // doNgFun reload（GJF026 坑 8：pageName=xscbhs 的生产版=sccbhsCtsc）
  const trig = await content().evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
      w.YZF.GlobalEvent.trigger('doNgFun', { pageName: 'sccbhsCtsc', id: '#reload' });
      return 'OK';
    } catch (e) { return 'ERR:' + e.message; }
  });
  OUT.detail.trig = trig;
  await sleep(4000);
  // 推进
  const clickNext = async () => {
    const r = await content().evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '下一步');
      if (!b) return 'NO_BTN';
      b.click();
      return 'OK';
    });
    await sleep(4000);
    return r;
  };
  OUT.detail.n1 = await clickNext();
  await sleep(2000);
  const t3 = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
  OUT.detail.step3 = t3;
  OUT.result = /选择生产原料/.test(t3) ? 'DONE' : 'NOT_STEP3';
  return JSON.stringify(OUT).slice(0, 2500);
}

// 关「是否需要暂估入库」确认框（取消=不需要）→ 回读主页销售状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'zangu-no', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const r = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    let hit = 'NONE';
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      if (!/暂估入库/.test(w.innerText || '')) return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '取消');
      if (b) { b.click(); hit = 'CANCELLED'; }
    });
    return hit;
  });
  await sleep(6000);
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const main = ca ? await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 320)) : 'NO_CA';
  OUT.detail.r = r;
  OUT.detail.main = main.slice(0, 260);
  OUT.result = /销售核算方法\s*已完成/.test(main) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

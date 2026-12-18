// xscbhs 向导状态 dump：当前步、按钮区、查看库存数据。
async page => {
  const CONFIG = { stepNo: 0, name: 'xs-wiz-state', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const d = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const btns = [...document.querySelectorAll('button')].filter(vis).map(b => nz(b.innerText).slice(0, 14));
    return { btns: btns.slice(0, 20), text: nz(document.body.innerText).slice(0, 600) };
  });
  OUT.detail = d;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

// 向导推进一步（点「下一步」）并回读当前步文本。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-wiz-next', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const before = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 200));
  const r = await content().evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '下一步');
    if (!b) return 'NO_BTN';
    b.click();
    return 'OK';
  });
  await sleep(4500);
  const after = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  OUT.detail.before = before;
  OUT.detail.click = r;
  OUT.detail.after = after;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

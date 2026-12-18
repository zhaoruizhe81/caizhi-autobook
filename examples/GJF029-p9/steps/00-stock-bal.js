// 存货报表切「库存汇总表」tab 并 dump 数字。
async page => {
  const CONFIG = { stepNo: 0, name: 'stock-balance-tab', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let sr = leds().find(x => /\/vt\/stock\/stockReport\?/.test(x.url()));
  if (!sr) throw new Error('NO_STOCK_REPORT_FRAME');
  const clicked = await sr.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const t = [...document.querySelectorAll('.ant-menu-item, li, a, span, div')].filter(vis).find(e => nz(e.innerText) === '库存汇总表');
    if (!t) return 'NO_TAB';
    t.click();
    return 'OK';
  }).catch(e => 'ERR:' + e.message);
  await sleep(4000);
  const text = await sr.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1400));
  OUT.detail.clicked = clicked;
  OUT.detail.text = text;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2000);
}

// dump 生产向导 frame 当前可见 modal/遮罩 + 按钮几何。
async page => {
  const CONFIG = { stepNo: 0, name: 'wiz-obstruct-dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const d = await content().evaluate(() => {
    const nz = s => (s || '').replace(/\s+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .ant-modal, .cdk-overlay-container, .ant-dropdown')].filter(x => vis(x) && nz(x.innerText));
    const btns = [...document.querySelectorAll('button')].filter(vis).filter(b => /选择生产原料|下一步|上一步|一键领料/.test(nz(b.innerText))).map(b => {
      const r = b.getBoundingClientRect();
      const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { t: nz(b.innerText).slice(0, 12), x: Math.round(r.x), y: Math.round(r.y), topEl: el ? (el.tagName + '.' + String(el.className).slice(0, 30)) : 'none' };
    });
    return { wraps: wraps.map(w => ({ cls: String(w.className).slice(0, 50), txt: nz(w.innerText).slice(0, 200) })), btns };
  });
  OUT.detail = d;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

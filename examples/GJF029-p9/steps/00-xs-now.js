// dump 销售向导当前视图、消息 toast、弹窗。
async page => {
  const CONFIG = { stepNo: 0, name: 'xs-now-dump', noCursor: true, /*__CZWL_CONFIG__*/ };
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
    const btns = [...document.querySelectorAll('button')].filter(vis).map(b => nz(b.innerText).slice(0, 12));
    const toasts = [...document.querySelectorAll('.ant-message, .ant-message-notice, nz-message, .message')].filter(vis).map(x => nz(x.innerText).slice(0, 60));
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .cdk-overlay-container')].filter(x => vis(x) && nz(x.innerText)).map(w => nz(w.innerText).slice(0, 120));
    return { head: nz(document.body.innerText).slice(0, 500), btns: btns.slice(0, 15), toasts, wraps };
  });
  OUT.detail = d;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2200);
}

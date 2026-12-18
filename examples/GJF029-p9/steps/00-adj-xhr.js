// 监听「成本调整」点击的 XHR：注入 fetch 包装 → 点击 → 回读请求列表。
async page => {
  const CONFIG = { stepNo: 0, name: 'cost-adj-xhr', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  // 注入记录器
  await f.evaluate(() => {
    window.__xhrLog = [];
    if (!window.__origFetch) {
      window.__origFetch = window.fetch;
      window.fetch = function (...args) {
        const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
        const method = (args[1] && args[1].method) || 'GET';
        const body = args[1] && args[1].body;
        window.__xhrLog.push({ url: String(url).slice(0, 160), method, body: typeof body === 'string' ? body.slice(0, 300) : null });
        return window.__origFetch.apply(this, args);
      };
    }
  });
  const r = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '成本调整');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 6, clientY: rc.y + 6 }));
    return 'OK';
  });
  await sleep(6000);
  const log = await f.evaluate(() => (window.__xhrLog || []).slice(-10));
  const modal = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    return [...document.querySelectorAll('.ant-modal-wrap, .cdk-overlay-container, .ant-modal')].filter(x => vis(x) && nz(x.innerText)).map(w => nz(w.innerText).slice(0, 150));
  });
  OUT.detail.click = r;
  OUT.detail.xhr = log;
  OUT.detail.modal = modal;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

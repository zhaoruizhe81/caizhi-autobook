async page => {
  // GJF029-p4 / 22c：销售向导内容 frame dump（/vt/stock/xscbhs 精确）+ 弹窗
  const CONFIG = { stepNo: 20, name: '2432-向导内容dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/xscbhs');
  OUT.detail.contentFound = !!content();
  if (content()) {
    OUT.detail.text = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1200));
    OUT.detail.btns = await content().evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      return [...document.querySelectorAll('button, a, .ant-btn')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 25);
    });
    OUT.detail.tables = await content().evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 60 && b.height > 25 && getComputedStyle(e).display !== 'none'; };
      return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
    });
  }
  // 方法设置弹窗（可能在壳层或 content）
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText));
      return wraps.map(w => ({ title: nz(((w.querySelector('.ant-modal-title') || {}).innerText) || '').slice(0, 30), text: nz(w.innerText).slice(0, 350) }));
    }).catch(() => []);
    if (t.length) OUT.detail['modal_' + rel(f).slice(-24)] = t;
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3500);
}

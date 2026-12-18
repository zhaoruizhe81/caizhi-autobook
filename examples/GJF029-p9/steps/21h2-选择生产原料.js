async page => {
  // GJF029-p4 / 21h2：点「选择生产原料」→ 勾「水果」→ 确定
  const CONFIG = { stepNo: 19, name: '2431-选择生产原料水果', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  OUT.detail.click = await content().evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    const r = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 5, clientY: r.y + 5 }));
    return 'OK';
  });
  await sleep(3500);
  // dump 弹层
  OUT.detail.layers = [];
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 100 && b.height > 50 && getComputedStyle(e).display !== 'none'; };
      const out = [];
      for (const sel of ['.ant-modal', '.layui-layer', '[class*=dialog]']) {
        for (const e of document.querySelectorAll(sel)) if (vis(e)) out.push({ sel, txt: nz(e.innerText).slice(0, 400) });
      }
      return out;
    }).catch(() => []);
    if (t.length) OUT.detail.layers.push({ frame: rel(f), layers: t });
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

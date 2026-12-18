async page => {
  // GJF029-p4 / 21h5：dump「选择生产原料」弹层结构（含一键领料按钮）
  const CONFIG = { stepNo: 19, name: '2431-选原料弹层dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  OUT.detail.fullText = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 2500));
  OUT.detail.tables = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 80 && b.height > 30 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('table')].filter(vis).map(t => ({ txt: (t.innerText || '').replace(/\s+/g, ' ').slice(0, 600), box: (() => { const b = t.getBoundingClientRect(); return [b.x | 0, b.y | 0, b.width | 0, b.height | 0]; })() }));
  });
  OUT.detail.btns = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('button, a')].filter(vis).map(b => ({ t: (b.innerText || '').replace(/\s/g, ''), box: (() => { const r = b.getBoundingClientRect(); return [r.x | 0, r.y | 0, r.width | 0, r.height | 0]; })() }));
  });
  OUT.detail.checkboxes = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('input[type=checkbox]')].filter(vis).map(c => ({ checked: c.checked, box: (() => { const r = c.getBoundingClientRect(); return [r.x | 0, r.y | 0]; })() }));
  });
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 4000);
}

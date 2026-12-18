async page => {
  // GJF029-p4 / 21h3：向导当前状态全 dump（点选择生产原料后）
  const CONFIG = { stepNo: 19, name: '2431-向导状态dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  OUT.detail.text = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1500));
  OUT.detail.tables = await content().evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 50 && b.height > 20 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  });
  OUT.detail.inputs = await content().evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 5 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('input')].filter(vis).map(i => ({ ph: i.placeholder || '', v: i.value, cls: (i.className || '').slice(0, 40) })).slice(0, 20);
  });
  // 弹层全景（含顶层 document 与 shell）
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 150 && b.height > 80 && getComputedStyle(e).display !== 'none'; };
      const out = [];
      for (const e of document.querySelectorAll('.ant-modal, .layui-layer, .ant-drawer, [class*=popup], [class*=Picker], [class*=picker]')) {
        if (vis(e)) out.push({ cls: (e.className || '').toString().slice(0, 50), txt: nz(e.innerText).slice(0, 400) });
      }
      return out;
    }).catch(() => []);
    if (t.length) OUT.detail['layers_' + rel(f)] = t;
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 4000);
}

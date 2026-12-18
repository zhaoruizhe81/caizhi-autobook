async page => {
  // GJF029-p4 / 21h6：定位「一键领料」元素 + 周边结构 dump
  const CONFIG = { stepNo: 19, name: '2431-定位一键领料', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  OUT.detail.loc = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const hits = [];
    const walk = (el, depth) => {
      if (depth > 12 || hits.length > 12) return;
      for (const c of el.children) {
        const own = [...c.childNodes].filter(n => n.nodeType === 3).map(n => nz(n.textContent)).join('');
        if (own.includes('一键领料') || own.includes('选择生产原料')) {
          const r = c.getBoundingClientRect();
          hits.push({ txt: own.slice(0, 20), tag: c.tagName, cls: (c.className || '').toString().slice(0, 60), box: [r.x | 0, r.y | 0, r.width | 0, r.height | 0], parentCls: ((c.parentElement || {}).className || '').toString().slice(0, 60) });
        }
        walk(c, depth + 1);
      }
    };
    walk(document.body, 0);
    return hits;
  });
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2500);
}

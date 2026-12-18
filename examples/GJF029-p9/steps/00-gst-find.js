// 全 frame 搜「个税新策/6万元」可见容器并 dump 结构。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-find6w', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const out = [];
  for (const f of exe.frames()) {
    const d = await f.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
      const hits = [];
      // 找含关键词的最小可见容器
      const all = [...document.querySelectorAll('div, .layui-layer, .ant-modal-wrap, iframe')].filter(vis);
      for (const e of all) {
        const t = nz(e.innerText || '').slice(0, 60);
        if (/6万元|个税新策|减除费用/.test(t)) hits.push({ tag: e.tagName, cls: String(e.className).slice(0, 50), text: nz(e.innerText).slice(0, 600) });
      }
      return { path: location.pathname, hits: hits.slice(0, 6) };
    }).catch(() => null);
    if (d && d.hits.length) out.push(d);
  }
  OUT.detail.found = out;
  OUT.result = out.length ? 'DONE' : 'NOT_FOUND';
  return JSON.stringify(OUT);
}

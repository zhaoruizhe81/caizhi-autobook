// 个税初始化放行：找「去初始化」按钮所在 frame → 点击 → dump 个税初始化向导状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-init-go', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
  // 找含「去初始化」的 frame
  let hit = null;
  for (const f of leds()) {
    const ok = await f.evaluate(() => {
      const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
      return [...document.querySelectorAll('button, a, .layui-layer-btn a, span')].some(b => vis(b) && /去初始化/.test(b.innerText || ''));
    }).catch(() => false);
    if (ok) { hit = f; break; }
  }
  if (!hit) throw new Error('NO_GST_PROMPT_FRAME');
  const clicked = await hit.evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const b = [...document.querySelectorAll('button, a, .layui-layer-btn a, span')].filter(vis).find(x => /去初始化/.test(x.innerText || ''));
    if (!b) return 'GONE';
    b.click();
    return 'CLICKED';
  });
  await sleep(3500);
  // dump 所有 frame 的弹窗/页面文本（找个税初始化向导）
  const dump = [];
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
      const wraps = [...document.querySelectorAll('.ant-modal-wrap, .layui-layer, .modal')].filter(x => vis(x) && nz(x.innerText));
      const bodyHead = nz(document.body.innerText).slice(0, 200);
      return { path: location.pathname, wraps: wraps.map(w => nz(w.innerText).slice(0, 400)), bodyHead };
    }).catch(() => null);
    if (t && (t.wraps.length || /个税|初始化|salary/.test(t.path + t.bodyHead))) dump.push(t);
  }
  OUT.detail.clicked = clicked;
  OUT.detail.dump = dump;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

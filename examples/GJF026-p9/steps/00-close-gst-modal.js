async page => {
  const CONFIG = { stepNo: 0, name: '关个税6万弹窗', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
  const closed = [];
  for (let r = 0; r < 4; r++) {
    let hit = false;
    for (const f of leds()) {
      const ok = await f.evaluate(() => {
        const nz2 = s => (s || '').replace(/[\s\u3000]+/g, '');
        const vis = w => { const b = w.getBoundingClientRect(); return b.width > 100 && getComputedStyle(w).display !== 'none'; };
        const ws = [...document.querySelectorAll('.ant-modal-wrap, .layui-layer, .el-dialog__wrapper, .modal')].filter(vis)
          .filter(w => /个税|6万元|减除费用/.test(w.innerText || ''));
        if (!ws.length) return false;
        const w = ws[0];
        let b = [...w.querySelectorAll('button, a, .layui-layer-btn0')].find(x => nz2(x.innerText) === '取消');
        if (!b) b = [...w.querySelectorAll('button, a, .layui-layer-btn0')].find(x => nz2(x.innerText) === '确定');
        if (!b) { w.remove(); return 'REMOVED'; }
        b.click();
        return 'CLICKED:' + nz2(b.innerText);
      }).catch(() => false);
      if (ok) { closed.push(String(ok)); hit = true; break; }
    }
    if (!hit) break;
    await sleep(1200);
  }
  OUT.closed = closed;
  // 复核：弹窗是否还在
  let still = null;
  for (const f of leds()) {
    const ok = await f.evaluate(() => {
      const nz2 = s => (s || '').replace(/[\s\u3000]+/g, '');
      const vis = w => { const b = w.getBoundingClientRect(); return b.width > 100 && getComputedStyle(w).display !== 'none'; };
      return [...document.querySelectorAll('.ant-modal-wrap, .layui-layer, .el-dialog__wrapper')].some(w => vis(w) && /个税/.test(w.innerText || ''));
    }).catch(() => false);
    if (ok) { still = f.url().slice(0, 80); break; }
  }
  OUT.stillOpen = still;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

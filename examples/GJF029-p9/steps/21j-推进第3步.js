async page => {
  // GJF029-p4 / 21j：第 2→3 步推进 + 点「选择生产原料」→ dump 选择器
  const CONFIG = { stepNo: 19, name: '2431-推进第3步选原料', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const t0 = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300));
  OUT.detail.t0 = t0;
  const clickNext = async () => {
    const r = await content().evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '下一步');
      if (!b) return 'NO_BTN';
      b.click();
      return 'OK';
    });
    await sleep(4000);
    return r;
  };
  // 只推进一次（当前在第 2 步）
  OUT.detail.n1 = await clickNext();
  await sleep(2000);
  const t3 = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.step3 = t3;
  if (!/选择生产原料/.test(t3)) { OUT.result = 'NOT_STEP3'; return JSON.stringify(OUT); }
  OUT.detail.click = await content().evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    b.click();
    return 'OK';
  });
  await sleep(3500);
  OUT.detail.picker = [];
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 100 && b.height > 50 && getComputedStyle(e).display !== 'none'; };
      const out = [];
      for (const sel of ['.ant-modal', '.layui-layer', '[class*=dialog]']) {
        for (const e of document.querySelectorAll(sel)) if (vis(e)) out.push({ sel, txt: nz(e.innerText).slice(0, 350) });
      }
      return out;
    }).catch(() => []);
    if (t.length) OUT.detail.picker.push({ frame: rel(f), layers: t });
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3500);
}

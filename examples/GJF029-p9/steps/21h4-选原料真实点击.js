async page => {
  // GJF029-p4 / 21h4：真实鼠标点「选择生产原料」→ dump 全 frame 弹层
  const CONFIG = { stepNo: 19, name: '2431-选原料真实点击', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  // locator 真实点击
  const loc = content().locator('button', { hasText: '选择生产原料' }).last();
  const n = await loc.count();
  OUT.detail.cnt = n;
  if (!n) throw new Error('NO_BTN');
  try { await loc.click({ timeout: 6000 }); OUT.detail.how = 'pw'; }
  catch (e) {
    const box = await loc.boundingBox();
    if (box) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); OUT.detail.how = 'mouse'; }
    else OUT.detail.how = 'NO_BOX';
  }
  await sleep(4000);
  // 全 frame 弹层 dump（宽口径）
  OUT.detail.hits = [];
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 120 && b.height > 60 && getComputedStyle(e).display !== 'none'; };
      const out = [];
      for (const e of document.querySelectorAll('div, section')) {
        const cls = (e.className || '').toString();
        if (!/modal|layer|dialog|popup|drawer|overlay|cdk/i.test(cls)) continue;
        if (!vis(e)) continue;
        const txt = nz(e.innerText || '').slice(0, 300);
        if (txt && txt.length > 10) out.push({ cls: cls.slice(0, 60), txt });
      }
      return out.slice(0, 8);
    }).catch(() => []);
    if (t.length) OUT.detail.hits.push({ frame: rel(f), hits: t });
  }
  OUT.detail.textAfter = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3200);
}

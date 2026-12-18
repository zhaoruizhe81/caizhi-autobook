// openNgPage 重开成本核算页（使 frame 可见）→ page.mouse 点销售「重新选择」。
async page => {
  const CONFIG = { stepNo: 0, name: 'sales-reselect-v2', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  if (!ca) throw new Error('NO_CA');
  // 重开 tab（保证 frame 可见）
  await ca.evaluate(() => {
    let w = window;
    for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
    w.YZF.GlobalEvent.trigger('openNgPage', { _title: '成本核算', _url: '/vt/stock/costAccounting' });
    return 'OK';
  });
  await sleep(8000);
  ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  // iframe 偏移
  const owner = await (async () => {
    for (const f of exe.frames()) {
      const h = await f.evaluate(() => {
        const ifr = [...document.querySelectorAll('iframe')].filter(x => /costAccounting/.test(x.src || '')).pop();
        if (!ifr) return null;
        const r = ifr.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width };
      }).catch(() => null);
      if (h && h.w > 100) return h;
    }
    return null;
  })();
  if (!owner) throw new Error('NO_VISIBLE_IFRAME');
  const fin = await ca.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const els = [...document.querySelectorAll('a, button, span')].filter(vis).filter(x => nz(x.innerText) === '重新选择');
    const b = els[els.length - 1];
    if (!b) return null;
    b.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, n: els.length };
  });
  if (!fin) throw new Error('NO_BTN');
  await sleep(1200);
  const fin2 = await ca.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const els = [...document.querySelectorAll('a, button, span')].filter(vis).filter(x => nz(x.innerText) === '重新选择');
    const b = els[els.length - 1];
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.mouse.click(owner.x + fin2.x, owner.y + fin2.y);
  await sleep(5000);
  const modal = await ca.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .cdk-overlay-container')].filter(x => vis(x) && nz(x.innerText));
    const acts = [];
    wraps.forEach(w => {
      const t = nz(w.innerText).slice(0, 60);
      const ok = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (ok) { ok.click(); acts.push(t + '|OK'); }
    });
    return { texts: wraps.map(w => nz(w.innerText).slice(0, 80)), acts };
  });
  await sleep(4000);
  const main = await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300));
  OUT.detail.owner = owner;
  OUT.detail.fin = fin;
  OUT.detail.modal = modal;
  OUT.detail.main = main.slice(0, 240);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

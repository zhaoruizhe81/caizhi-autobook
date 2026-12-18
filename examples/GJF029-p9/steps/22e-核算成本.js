async page => {
  // GJF029-p4 / 22e：销售向导第 2→3 步（成本核算）→ 点核算成本 → 抓金额
  const CONFIG = { stepNo: 20, name: '2432-核算成本', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/xscbhs');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const clickBtn = async (txt) => {
    const r = await f.evaluate((t) => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === t);
      if (!b) return 'NO_BTN:' + t;
      const rc = b.getBoundingClientRect();
      for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
      return 'OK';
    }, txt);
    await sleep(4000);
    return r;
  };
  OUT.detail.next = await clickBtn('下一步');
  await sleep(2500);
  OUT.detail.step3 = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
  // 核算成本
  if (/核算成本/.test(OUT.detail.step3)) {
    OUT.detail.calc = await clickBtn('核算成本');
    for (let i = 0; i < 8; i++) {
      await sleep(4500);
      const t = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1100));
      OUT.detail['s' + i] = t.slice(0, 260);
      if (/[1-9][\d,]*(\.\d+)?/.test(t) && /合计|成本/.test(t)) { OUT.detail.costHit = true; break; }
      // 确认弹窗
      await f.evaluate(() => {
        const nz = s => (s || '').replace(/\s/g, '');
        [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
          if (getComputedStyle(w).display === 'none') return;
          const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
          if (b) b.click();
        });
      }).catch(() => {});
    }
  }
  OUT.detail.final = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1000));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3200);
}

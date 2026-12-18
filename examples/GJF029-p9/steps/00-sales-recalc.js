// 销售重算组合：上一步→第2步「核算成本」dispatch 点击→等成本单价 463.06→生成出入库单→处理暂估确认。
async page => {
  const CONFIG = { stepNo: 0, name: 'sales-recalc-combo', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const domClick = async (txt) => {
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
  const log = {};
  log.back = await domClick('上一步');
  // 确认框（离开第3步可能弹确认）点确定
  log.confirm1 = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    let hit = [];
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (b) { b.click(); hit.push(nz(w.innerText).slice(0, 30)); }
    });
    return hit;
  });
  await sleep(2500);
  log.calc = await domClick('核算成本');
  // 轮询成本出现
  let costOk = false;
  for (let i = 0; i < 8; i++) {
    await sleep(4000);
    const t = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
    if (/463\.06|31,488\.38/.test(t) && /成本单价/.test(t)) { costOk = true; log.costText = t.slice(0, 250); break; }
    // 弹确认点确定
    await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
        if (b) b.click();
      });
    }).catch(() => {});
  }
  log.costOk = costOk;
  if (!costOk) { OUT.detail = log; OUT.result = 'COST_NOT_CALC'; return JSON.stringify(OUT); }
  log.gen = await domClick('生成出入库单');
  await sleep(6000);
  // 暂估确认 → 取消
  log.zangu = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    let hit = 'NONE';
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      if (!/暂估入库/.test(w.innerText || '')) return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '取消');
      if (b) { b.click(); hit = 'CANCELLED'; }
    });
    return hit;
  });
  await sleep(6000);
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const main = ca ? await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300)) : 'NO_CA';
  log.main = main.slice(0, 240);
  OUT.detail = log;
  OUT.result = /销售核算方法\s*已完成/.test(main) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

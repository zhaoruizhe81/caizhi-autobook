async page => {
  // GJF029-p4 / 23g：销售向导「生成出入库单」收尾 → 两个方法状态终验
  const CONFIG = { stepNo: 20, name: '2432-销售生成出入库单', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const xw = leds().find(x => rel(x) === '/vt/stock/xscbhs');
  if (!xw) throw new Error('NO_XSCBHS');
  OUT.detail.click = await xw.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '生成出入库单');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  if (OUT.detail.click !== 'OK') throw new Error(OUT.detail.click);
  await sleep(7000);
  for (let i = 0; i < 3; i++) {
    const hit = await xw.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      let n = 0;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
        if (b) { b.click(); n++; }
      });
      return n;
    });
    if (!hit) break;
    await sleep(2500);
  }
  const ca = leds().find(x => /costAccounting\?/.test(x.url()));
  if (ca) {
    const t = await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
    OUT.detail.prodStatus = (t.match(/生产核算方法\s*[^\s]+\s*(已完成|未完成|未开始)/) || [])[1] || '?';
    OUT.detail.salesStatus = (t.match(/销售核算方法\s*(月末[^\s]+|移动[^\s]+|按比例[^\s]*|手动[^\s]*)\s*(已完成|未完成|未开始)/) || []).slice(1).join(' ') || t.slice(t.indexOf('销售核算方法'), t.indexOf('销售核算方法') + 60);
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 1600);
}

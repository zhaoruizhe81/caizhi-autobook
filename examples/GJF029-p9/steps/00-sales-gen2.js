// DOM dispatch 点销售「生成出入库单」→ 处理确认弹窗 → 回读主页状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'sales-gen-dom', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const r1 = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '生成出入库单');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 6, clientY: rc.y + 6 }));
    return 'OK';
  });
  await sleep(5000);
  // 确认弹窗：全 frame 扫（取消暂估类先点取消、其余确定）
  const modalLog = [];
  for (let round = 0; round < 3; round++) {
    let acted = false;
    for (const fr of leds()) {
      const r = await fr.evaluate(() => {
        const nz = s => (s || '').replace(/\s/g, '');
        const out = [];
        [...document.querySelectorAll('.ant-modal-wrap, .cdk-overlay-container')].forEach(w => {
          if (getComputedStyle(w).display === 'none') return;
          const t = nz(w.innerText).slice(0, 60);
          if (!t) return;
          const cancel = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '取消');
          const ok = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
          if (/暂估入库/.test(t) && cancel) { cancel.click(); out.push('zangu-CANCEL'); }
          else if (ok) { ok.click(); out.push(t.slice(0, 30) + '-OK'); }
        });
        return out;
      }).catch(() => []);
      if (r.length) { modalLog.push(...r); acted = true; }
    }
    if (!acted) break;
    await sleep(3500);
  }
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const main = ca ? await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300)) : 'NO_CA';
  OUT.detail.r1 = r1;
  OUT.detail.modals = modalLog;
  OUT.detail.main = main.slice(0, 240);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

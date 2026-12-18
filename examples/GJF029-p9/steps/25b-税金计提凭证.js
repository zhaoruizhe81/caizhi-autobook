// 税金计提凭证生成（按块标题精确定位「税金计提」块内的「批量生成凭证」）
async page => {
  const CONFIG = { stepNo: 25, name: '税金计提批量生成凭证', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(25000);
  await closeNote(exe);
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const leds = () => exe.frames().filter(isLedFrame);
  let cf = leds().find(f => /\/ledger\/checkout/.test(f.url()));
  if (!cf) {
    const mf = await menuFrame();
    await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001038');
    for (let i = 0; i < 15 && !cf; i++) { await sleep(1500); cf = leds().find(f => /\/ledger\/checkout/.test(f.url())); }
  }
  if (!cf) throw new Error('NO_CHECKOUT');
  await sleep(2500);
  // 先关掉所有残留提示弹窗（只点按钮，不 remove DOM）
  for (let g = 0; g < 4; g++) {
    const closed = await cf.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      let n = 0;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const t = nz(w.innerText).slice(0, 40);
        if (!/提示|知道了|温馨提示/.test(t)) return;
        const b = [...w.querySelectorAll('button')].find(x => /^(取消|知道了|关闭|确定)$/.test(nz(x.innerText)));
        if (b && !/未全部生成凭证/.test(t)) { b.click(); n++; }
      });
      return n;
    });
    if (!closed) break;
    await sleep(1200);
  }
  // 精确定位「税金计提」块的批量生成凭证按钮：块标题兄弟关系
  const hit = await cf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none'; };
    const titles = [...document.querySelectorAll('*')].filter(e => vis(e) && nz(e.innerText) === '税金计提' && e.children.length === 0);
    if (!titles.length) return 'NO_TITLE';
    const out = [];
    for (const t of titles) {
      let p = t.parentElement;
      for (let lvl = 0; lvl < 6 && p; lvl++) {
        const btns = [...p.querySelectorAll('button')].filter(b => vis(b) && nz(b.innerText) === '批量生成凭证');
        if (btns.length) {
          const b = btns[0];
          const r = b.getBoundingClientRect();
          const opt = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 };
          b.dispatchEvent(new MouseEvent('mousedown', opt));
          b.dispatchEvent(new MouseEvent('mouseup', opt));
          b.click();
          out.push('CLICKED@y' + Math.round(r.y) + 'lvl' + lvl);
          return out.join('|');
        }
        p = p.parentElement;
      }
      out.push('NO_BTN_IN_ANCESTORS');
    }
    return out.join('|');
  });
  OUT.detail.hit = hit;
  await sleep(9000);
  // 结果弹窗
  for (let g = 0; g < 6; g++) {
    const r = await cf.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText));
      const info = wraps.map(w => nz(w.innerText).slice(0, 100));
      let acted = 0;
      wraps.forEach(w => {
        const t = nz(w.innerText);
        if (/计提成功|全部计提|生成凭证结果|计提结果/.test(t)) {
          const b = [...w.querySelectorAll('button')].find(x => /^(确定|知道了|关闭|完成)$/.test(nz(x.innerText)));
          if (b) { b.click(); acted++; }
        }
      });
      return { info, acted };
    });
    OUT.detail['m' + g] = r;
    if (r.info.some(t => /计提成功|全部计提/.test(t))) break;
    await sleep(3000);
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2500);
}

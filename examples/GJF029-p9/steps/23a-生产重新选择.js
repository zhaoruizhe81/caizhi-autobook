async page => {
  // GJF029-p4 / 23a：生产核算「重新选择」重置 → dump 向导初始状态
  const CONFIG = { stepNo: 19, name: '2431-生产重新选择', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const findCa = () => leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  let ca = findCa();
  if (!ca) {
    await menuGo({ submenu: '存货', itemId: '114001021', waitRe: /costAccounting/, ms: 25000 }).catch(() => {});
    for (let i = 0; i < 14 && !ca; i++) { await sleep(2000); ca = findCa(); }
  }
  if (!ca) throw new Error('NO_COST_ACC');
  await sleep(2000);
  const txt0 = await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.st0 = txt0;
  if (!/重新选择/.test(txt0)) throw new Error('NOT_DONE_STATE');
  // 点「重新选择」
  OUT.detail.click = await ca.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const els = [...document.querySelectorAll('span, a, button, div')].filter(vis).filter(e => (e.textContent || '').replace(/\s/g, '') === '重新选择' && e.children.length === 0);
    if (!els.length) return 'NO_EL';
    const rc = els[0].getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) els[0].dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  await sleep(3500);
  // 确认弹窗
  OUT.detail.confirm = await ca.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    let n = 0;
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (b) { b.click(); n++; }
    });
    return 'ok=' + n;
  });
  await sleep(4000);
  // 重开生产向导（点生产区开始核算——方法已重置为未开始）
  const txt1 = await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.st1 = txt1;
  // 选传统生产
  const opt = ca.locator('span, div, label').filter({ hasText: /^\s*传统生产\s*$/ }).last();
  try { await opt.click({ timeout: 6000 }); OUT.detail.pickProd = 'pw'; }
  catch (e) {
    const box = await opt.boundingBox().catch(() => null);
    if (box) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); OUT.detail.pickProd = 'mouse'; }
  }
  await sleep(2000);
  const r = await ca.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const btns = [...document.querySelectorAll('button, a, .ant-btn')].filter(vis).filter(b => (b.innerText || '').replace(/\s/g, '') === '开始核算');
    if (!btns.length) return 'NO_BTN';
    const rc = btns[0].getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) btns[0].dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK n=' + btns.length;
  });
  OUT.detail.clickStart = r;
  await sleep(5000);
  // dump 生产向导内容
  const content = leds().find(x => { try { return new URL(x.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  OUT.detail.wizFound = !!content;
  if (content) {
    OUT.detail.wizText = await content.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
    OUT.detail.wizBtns = await content.evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      return [...document.querySelectorAll('button')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 15);
    });
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2800);
}

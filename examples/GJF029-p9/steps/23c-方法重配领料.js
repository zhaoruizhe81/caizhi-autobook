async page => {
  // GJF029-p4 / 23c：关「加工生产原料为空」确认框 → 配「生产核算方法」弹窗（传统生产→确定）→ 一键领料
  const CONFIG = { stepNo: 19, name: '2431-方法重配+一键领料', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const dumpModals = async () => f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    return [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText)).map(w => ({ title: nz(((w.querySelector('.ant-modal-title') || {}).innerText) || '').slice(0, 30), text: nz(w.innerText).slice(0, 200) }));
  }).catch(() => []);
  OUT.detail.modals0 = await dumpModals();
  // 1) 关「加工生产原料为空」确认框 → 取消
  OUT.detail.closeEmpty = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    let hit = 'NONE';
    [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
      if (getComputedStyle(w).display === 'none') return;
      if (!/加工生产原料为空/.test(w.innerText || '')) return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '取消');
      if (b) { b.click(); hit = 'CANCELLED'; }
    });
    return hit;
  });
  await sleep(2000);
  // 2) 生产核算方法弹窗：传统生产 radio → 确定
  OUT.detail.methodPick = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && /生产核算方法/.test(w.innerText || ''));
    const w = wraps[0];
    if (!w) return 'NO_MODAL';
    const lab = [...w.querySelectorAll('label, .ant-radio-wrapper, span, div')].find(x => nz(x.innerText) === '传统生产' && x.getBoundingClientRect().width > 0);
    if (!lab) return 'NO_LABEL';
    const inp = lab.querySelector('input[type=radio]');
    const r = lab.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) lab.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 8, clientY: r.y + 8 }));
    if (inp) { inp.checked = true; inp.dispatchEvent(new Event('change', { bubbles: true })); }
    return 'OK';
  });
  await sleep(1800);
  OUT.detail.methodConfirm = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && /生产核算方法/.test(w.innerText || ''));
    const w = wraps[0];
    if (!w) return 'NO_MODAL';
    const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
    if (!b) return 'NO_BTN';
    b.click();
    return 'OK';
  });
  await sleep(3000);
  // 3) 选择生产原料 → 下拉一键领料
  OUT.detail.openMenu = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  await sleep(3000);
  OUT.detail.pickLl = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const items = [...document.querySelectorAll('.ant-dropdown-menu-item')].filter(x => getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().width > 0);
    const target = items.find(x => nz(x.innerText) === '一键领料');
    if (!target) return 'NO_ITEM:' + items.map(x => nz(x.innerText)).join('|');
    const r = target.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) target.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 10, clientY: r.y + 10 }));
    return 'OK';
  });
  await sleep(4000);
  OUT.detail.after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2800);
}

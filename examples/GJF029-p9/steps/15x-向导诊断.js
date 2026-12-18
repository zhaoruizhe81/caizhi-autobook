async page => {
  // GJF029-p4 / 15x-向导诊断：勾选状态 + 点批量创建往来后的弹窗 dump
  const CONFIG = { stepNo: 0, name: '向导诊断', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const pathOf = f => { try { return new URL(f.url()).pathname; } catch (e) { return ''; } };
  const shellF = () => leds().find(f => pathOf(f) === '/ledger/static/fund/bank2.html') || null;
  const bankF = () => leds().filter(f => pathOf(f) === '/static/fund/bank2.html').pop() || null;
  if (!bankF() || !shellF()) throw new Error('NO_BANK_PAGE');
  const sf = shellF();
  const dump = (tag) => sf.evaluate((t) => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none');
    return { tag: t, modals: wraps.map(w => ({ title: nz(((w.querySelector('.ant-modal-title') || {}).innerText) || '').slice(0, 30), text: nz(w.innerText).slice(0, 150), hasEditBc: !!w.querySelector('.edit-bc') })) };
  }, tag);
  OUT.before = await dump('before');
  // 找向导
  const wizInfo = await sf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && nz(((x.querySelector('.ant-modal-title') || {}).innerText)) === '批量补充')[0];
    if (!w) return null;
    const trs = [...w.querySelectorAll('tbody tr')];
    return { rows: trs.length, un: trs.filter(tr => /未补充/.test(tr.innerText)).length, checked: [...w.querySelectorAll('tbody tr input[type=checkbox]')].filter(c => c.checked).length, radios: [...w.querySelectorAll('label.ant-radio-button-wrapper')].map(x => nz(x.innerText)), btns: [...w.querySelectorAll('button')].map(b => nz(b.innerText)) };
  });
  OUT.wiz = wizInfo;
  if (!wizInfo) { OUT.result = 'NO_WIZ'; return JSON.stringify(OUT); }
  // 勾选未补充行
  const chk = await sf.evaluate(() => {
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && /批量补充/.test(((x.querySelector('.ant-modal-title') || {}).innerText || '')))[0];
    if (!w) return 'NO_WIZ';
    let n = 0;
    for (const tr of [...w.querySelectorAll('tbody tr')]) {
      if (!/未补充/.test(tr.innerText)) continue;
      const cb = tr.querySelector('input[type=checkbox]');
      if (cb && !cb.checked) { cb.click(); n++; }
    }
    return 'checked=' + n;
  });
  OUT.check = chk;
  await sleep(1200);
  OUT.afterCheck = await sf.evaluate(() => {
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && /批量补充/.test(((x.querySelector('.ant-modal-title') || {}).innerText || '')))[0];
    if (!w) return null;
    return { checked: [...w.querySelectorAll('tbody tr input[type=checkbox]')].filter(c => c.checked).length };
  });
  // 点批量创建往来（React 原生 click）
  const clicked = await sf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && nz(((x.querySelector('.ant-modal-title') || {}).innerText)) === '批量补充')[0];
    if (!w) return 'NO_WIZ';
    const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '批量创建往来' && x.offsetWidth > 0);
    if (!b) return 'NO_BTN';
    const r = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 5, clientY: r.y + 5 }));
    return 'DISPATCHED';
  });
  OUT.clickCreate = clicked;
  await sleep(4000);
  OUT.after4s = await dump('after4s');
  await sleep(6000);
  OUT.after10s = await dump('after10s');
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

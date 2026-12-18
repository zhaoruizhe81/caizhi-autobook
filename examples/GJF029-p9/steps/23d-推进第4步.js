async page => {
  // GJF029-p4 / 23d：第 3→4 步 → 完工产品页 dump
  const CONFIG = { stepNo: 19, name: '2431-推进第4步完工品', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  OUT.detail.next = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '下一步');
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
    return 'OK';
  });
  await sleep(4500);
  // 可能弹「加工生产原料为空」——有领料不会弹；完工品空提示
  OUT.detail.modals = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    return [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText)).map(w => ({ text: nz(w.innerText).slice(0, 200), btns: [...w.querySelectorAll('button')].map(b => nz(b.innerText)) }));
  }).catch(() => []);
  OUT.detail.step4 = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 900));
  OUT.detail.tables = await f.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 80 && b.height > 30 && getComputedStyle(e).display !== 'none'; };
    return [...document.querySelectorAll('table')].filter(vis).map(t => (t.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  });
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2600);
}

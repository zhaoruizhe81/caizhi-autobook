// 结账页状态诊断：读「结账情况校验」明细（定位未平项）
async page => {
  const CONFIG = { stepNo: 0, name: 'checkout-diag', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  await closeNote(exe);
  const leds = () => exe.frames().filter(isLedFrame);
  let ck = leds().find(f => /ledger\/checkout/.test(f.url()));
  if (!ck) {
    const mf = await menuFrame();
    await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001038');
    for (let i = 0; i < 20 && !ck; i++) { await sleep(1500); ck = leds().find(f => /ledger\/checkout/.test(f.url())); }
  }
  if (!ck) throw new Error('NO_CHECKOUT');
  await sleep(2500);
  OUT.detail.text = await ck.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 2200));
  // 点「直接结账」看校验明细
  const click = await ck.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const b = [...document.querySelectorAll('button')].find(x => nz(x.innerText) === '直接结账' && x.getBoundingClientRect().width > 0);
    if (!b) return 'NO_BTN';
    b.click();
    return 'CLICKED';
  });
  OUT.detail.click = click;
  await sleep(6000);
  OUT.detail.after = await ck.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 2000));
  OUT.detail.wraps = await ck.evaluate(() => [...document.querySelectorAll('.ant-modal-wrap, .layui-layer')].filter(w => getComputedStyle(w).display !== 'none').map(w => (w.innerText || '').replace(/\s+/g, ' ').slice(0, 400)));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3500);
}

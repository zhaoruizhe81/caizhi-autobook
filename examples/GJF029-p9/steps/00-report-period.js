// 报表页账期诊断：读当前 kjqj + 报表页账期控件文本 + qy 实锚
async page => {
  const CONFIG = { stepNo: 0, name: 'report-period-diag', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const qy = await qyData();
  OUT.detail.qy = qy;
  const leds = () => exe.frames().filter(isLedFrame);
  let ar = leds().find(f => /ledger\/accountReport/.test(f.url()));
  if (!ar) {
    const mf = await menuFrame();
    await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001039');
    for (let i = 0; i < 25 && !ar; i++) { await sleep(1500); ar = leds().find(f => /ledger\/accountReport/.test(f.url())); }
  }
  if (!ar) throw new Error('NO_AR');
  await sleep(2000);
  OUT.detail.arHead = await ar.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  OUT.detail.periodCtl = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    return [...document.querySelectorAll('.ant-select-selection-item, .ant-picker-input input, input')].map(e => (e.value || nz(e.innerText) || '').slice(0, 20)).filter(Boolean).slice(0, 12);
  });
  OUT.detail.topbar = await exe.evaluate(() => (document.querySelector('.operation') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2200);
}

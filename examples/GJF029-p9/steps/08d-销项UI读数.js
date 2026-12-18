async page => {
  // GJF029-p4 / 08d-销项 UI 读数：打开销项页读「本期发票/金额/税额」+ 按票号查
  const CONFIG = { stepNo: 0, name: '销项UI读数', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const leds = () => exe.frames().filter(isLedFrame);
  const inv = () => leds().find(f => /\/ledger\/invoice\/invoice/.test(f.url()));
  for (let i = 0; i < 8 && !inv(); i++) {
    for (const f of leds()) {
      if (!(await f.locator('li.ant-menu-submenu').count().catch(() => 0))) continue;
      try { await f.locator('li.ant-menu-submenu', { hasText: '发票' }).first().locator('.ant-menu-submenu-title').click(); await sleep(1200); } catch (e) {}
      try { await f.evaluate(() => { const el = document.getElementById('114001012'); if (el) el.click(); }); } catch (e) {}
      break;
    }
    await sleep(3000);
  }
  const f = inv();
  if (!f) throw new Error('NO_INVOICE_FRAME');
  await sleep(2500);
  OUT.text = (await f.evaluate(() => document.body.innerText)).slice(0, 1500);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

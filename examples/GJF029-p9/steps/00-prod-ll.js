// 生产领料组合：trusted click「选择生产原料」→ 轮询下拉菜单 → trusted click「一键领料」→ 回读领料表。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-pickll-combo', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const nzIn = s => (s || '').replace(/\s+/g, '');
  // 1) trusted click 按钮
  const btn = content().locator('button', { hasText: /选择生产原料/ }).last();
  if (!(await btn.count())) throw new Error('NO_PICK_BTN');
  await btn.click({ timeout: 8000 });
  // 2) 轮询菜单项
  const item = content().locator('.ant-dropdown-menu-item', { hasText: /一键领料/ }).first();
  let seen = false;
  for (let i = 0; i < 10; i++) {
    if (await item.count() && await item.isVisible().catch(() => false)) { seen = true; break; }
    await sleep(800);
  }
  if (!seen) {
    // 重试一次按钮点击
    await btn.click({ timeout: 8000 }).catch(() => {});
    for (let i = 0; i < 8; i++) {
      if (await item.count() && await item.isVisible().catch(() => false)) { seen = true; break; }
      await sleep(800);
    }
  }
  if (!seen) throw new Error('NO_LL_MENU');
  await item.click({ timeout: 8000 });
  await sleep(5000);
  const after = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600));
  OUT.detail.after = after;
  OUT.result = /水果/.test(after) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

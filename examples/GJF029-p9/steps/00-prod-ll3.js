// v3：force click「选择生产原料」→ 轮询「一键领料」菜单 force click → 回读领料表。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-pickll-v3', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const btn = f.locator('button', { hasText: /选择生产原料/ }).last();
  if (!(await btn.count())) throw new Error('NO_BTN');
  await btn.click({ timeout: 6000, force: true }).catch(e => { throw new Error('CLICK_FAIL ' + String(e).slice(0, 80)); });
  const item = f.locator('.ant-dropdown-menu-item', { hasText: /一键领料/ }).first();
  let seen = false;
  for (let i = 0; i < 12; i++) {
    if (await item.count() && await item.isVisible().catch(() => false)) { seen = true; break; }
    await sleep(900);
  }
  if (!seen) throw new Error('NO_LL_MENU_AFTER_FORCE');
  await item.click({ timeout: 6000, force: true });
  await sleep(5000);
  const after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.after = after;
  OUT.result = /水果/.test(after) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

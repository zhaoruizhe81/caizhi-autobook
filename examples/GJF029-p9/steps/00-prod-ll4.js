// v4：scrollIntoView 按钮后 force click → 菜单轮询 → 一键领料 → 回读。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-pickll-v4', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const scrolled = await f.evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '选择生产原料');
    if (!b) return 'NO_BTN';
    b.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = b.getBoundingClientRect();
    return 'OK@' + Math.round(r.x) + ',' + Math.round(r.y);
  });
  await sleep(1200);
  const btn = f.locator('button', { hasText: /选择生产原料/ }).last();
  await btn.click({ timeout: 8000, force: true }).catch(e => { throw new Error('CLICK_FAIL ' + String(e).slice(0, 60)); });
  const item = f.locator('.ant-dropdown-menu-item', { hasText: /一键领料/ }).first();
  let seen = false;
  for (let i = 0; i < 12; i++) {
    if (await item.count() && await item.isVisible().catch(() => false)) { seen = true; break; }
    await sleep(900);
  }
  if (!seen) throw new Error('NO_LL_MENU ' + scrolled);
  await item.click({ timeout: 6000, force: true });
  await sleep(5000);
  const after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  OUT.detail.scrolled = scrolled;
  OUT.detail.after = after;
  OUT.result = /水果/.test(after) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

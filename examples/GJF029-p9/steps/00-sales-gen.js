// 销售第 3 步「生成出入库单」trusted click → 回读主页销售方法状态 + 单据数。
async page => {
  const CONFIG = { stepNo: 0, name: 'sales-gen', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const xs = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  if (!xs()) throw new Error('NO_XS_FRAME');
  const f = xs();
  const gen = f.locator('button', { hasText: /生成出入库单/ }).last();
  if (!(await gen.count())) throw new Error('NO_GEN_BTN');
  await gen.scrollIntoViewIfNeeded().catch(() => {});
  await gen.click({ timeout: 8000, force: true });
  await sleep(7000);
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const main = ca ? await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 320)) : 'NO_CA';
  OUT.detail.main = main.slice(0, 260);
  OUT.result = /销售核算方法\s*已完成/.test(main) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

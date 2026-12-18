// 第 4 步「生成出入库单」trusted click → 等待 → 回读主页生产方法状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-gen-trusted', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const btn = content().locator('button', { hasText: /生成出入库单/ }).last();
  if (!(await btn.count())) throw new Error('NO_GEN_BTN');
  await btn.click({ timeout: 8000 });
  await sleep(6000);
  const wizGone = !leds().some(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const main = ca ? await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400)) : 'NO_CA';
  OUT.detail.wizGone = wizGone;
  OUT.detail.main = main;
  OUT.result = /生产核算方法\s*已完成/.test(main) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

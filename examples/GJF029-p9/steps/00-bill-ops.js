// 存货报表「出入库单明细」tab：dump 行操作（更多/编辑/删除）。
async page => {
  const CONFIG = { stepNo: 0, name: 'bill-row-ops', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const sr = leds().find(x => /\/vt\/stock\/stockReport\?/.test(x.url()));
  if (!sr) throw new Error('NO_SR_FRAME');
  const nzIn = s => (s || '').replace(/\s+/g, '');
  // 确保在出入库单明细 tab
  await sr.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const t = [...document.querySelectorAll('.ant-menu-item, li, a, span, div')].filter(vis).find(e => nz(e.innerText) === '出入库单明细');
    if (t) t.click();
  });
  await sleep(3500);
  const rows = sr.locator('table tbody tr');
  const n = await rows.count();
  const ops = [];
  for (let i = 0; i < Math.min(n, 3); i++) {
    const tr = rows.nth(i);
    const txt = nzIn(await tr.innerText().catch(() => ''));
    const btns = await tr.locator('a, button, span.ant-dropdown-trigger').allInnerTexts().catch(() => []);
    ops.push({ no: txt.slice(0, 40), ops: btns });
  }
  // 点第一行「更多」看下拉
  let dropItems = [];
  const more = rows.nth(0).locator('a, span', { hasText: /更多/ }).first();
  if (await more.count()) {
    await more.click({ timeout: 5000, force: true }).catch(() => {});
    await sleep(1500);
    dropItems = await sr.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
      return [...document.querySelectorAll('.ant-dropdown-menu-item, .cdk-overlay-container li, .ant-menu-item')].filter(vis).map(x => nz(x.innerText).slice(0, 12)).filter(Boolean).slice(0, 15);
    });
  }
  OUT.detail.rowCount = n;
  OUT.detail.ops = ops;
  OUT.detail.dropItems = dropItems;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2000);
}

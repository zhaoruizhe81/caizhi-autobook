// 生产链 fresh 重走（一次跑完）：关旧向导 → openNgPage 重开 → 方法弹窗传统生产 → 下一步到第3步 → 选择生产原料(pw) → 一键领料 → 下一步第4步 → trusted 生成 → 回读主页状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-chain-fresh', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const pathOf = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const ca = () => leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  const wiz = () => leds().find(f => pathOf(f) === '/vt/stock/sccbhsCtsc');
  const domClick = async (fr, re) => fr.evaluate((rx) => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button')].filter(vis).find(x => rx.test(nz(x.textContent || '')));
    if (!b) return 'NO_BTN';
    const rc = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 6, clientY: rc.y + 6 }));
    return 'OK';
  }, re);
  const log = {};
  // 0) 若旧向导在：点「重新选择」走主页通道重置
  let c = ca();
  if (!c) throw new Error('NO_CA');
  log.reselect = await c.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const b = [...document.querySelectorAll('button, a, span')].filter(vis).find(x => nz(x.innerText) === '重新选择');
    if (!b) return 'NO_RESELECT';
    b.click();
    return 'CLICKED';
  });
  await sleep(4000);
  // 1) openNgPage 重开向导
  log.open = await ca().evaluate(() => {
    let w = window;
    for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
    if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
    w.YZF.GlobalEvent.trigger('openNgPage', { _title: '生产成本核算', _url: '/vt/stock/sccbhsCtsc' });
    return 'OK';
  });
  await sleep(9000);
  let f = wiz();
  if (!f) throw new Error('NO_WIZ');
  // 2) 方法弹窗：传统生产 radio → 确定（DOM）
  log.method = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = [...document.querySelectorAll('.ant-modal')].filter(vis).find(m => /生产核算方法/.test(m.innerText || ''));
    if (!modal) return 'NO_METHOD_MODAL';
    const radios = [...modal.querySelectorAll('input.ant-radio-input')].filter(vis);
    if (radios.length) { const wrap = radios[0].closest('label, .ant-radio-wrapper') || radios[0]; wrap.click(); }
    return 'RADIO_OK';
  });
  await sleep(1500);
  log.confirm = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = [...document.querySelectorAll('.ant-modal')].filter(vis).find(m => /生产核算方法/.test(m.innerText || ''));
    if (!modal) return 'GONE_OK';
    const b = [...modal.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === '确定');
    if (!b) return 'NO_OK';
    b.click();
    return 'OK';
  });
  await sleep(4000);
  f = wiz() || f;
  // 3) 下一步到第 3 步（第 1 步空 → 两次下一步；空原料确认弹取消）
  for (let i = 0; i < 2; i++) {
    log['next' + i] = await domClick(f, /^下一步$/);
    await sleep(3500);
    log['cancel' + i] = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s/g, '');
      let hit = 'NONE';
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        if (!/加工生产原料为空/.test(w.innerText || '')) return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '取消');
        if (b) { b.click(); hit = 'CANCELLED'; }
      });
      return hit;
    });
    await sleep(1200);
  }
  const t3 = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300));
  log.step3 = t3.slice(0, 120);
  if (!/领料出库/.test(t3)) { OUT.detail = log; OUT.result = 'NOT_STEP3'; return JSON.stringify(OUT); }
  // 4) 选择生产原料（pw force）→ 一键领料（pw force）
  const btn = f.locator('button', { hasText: /选择生产原料/ }).last();
  await btn.scrollIntoViewIfNeeded().catch(() => {});
  await btn.click({ timeout: 8000, force: true });
  const item = f.locator('.ant-dropdown-menu-item', { hasText: /一键领料/ }).first();
  let seen = false;
  for (let i = 0; i < 10; i++) {
    if (await item.count() && await item.isVisible().catch(() => false)) { seen = true; break; }
    await sleep(900);
  }
  if (!seen) { OUT.detail = log; OUT.detail.err = 'NO_LL_MENU'; OUT.result = 'NO_LL_MENU'; return JSON.stringify(OUT); }
  await item.click({ timeout: 6000, force: true });
  await sleep(5000);
  const t3b = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  log.ll = t3b.slice(0, 200);
  // 5) 下一步到第 4 步
  log.next4 = await domClick(f, /^下一步$/);
  await sleep(3500);
  // 6) trusted click 生成出入库单
  const gen = f.locator('button', { hasText: /生成出入库单/ }).last();
  if (await gen.count()) {
    await gen.scrollIntoViewIfNeeded().catch(() => {});
    await gen.click({ timeout: 8000, force: true });
    log.gen = 'PW_CLICKED';
  } else log.gen = 'NO_GEN_BTN';
  await sleep(6000);
  // 7) 回读主页状态
  const main = await ca().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300));
  log.main = main.slice(0, 200);
  OUT.detail = log;
  OUT.result = /生产核算方法\s*已完成/.test(main) ? 'DONE' : 'CHECK';
  return JSON.stringify(OUT);
}

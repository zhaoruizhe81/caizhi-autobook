async page => {
  // GJF029-p4 / 22a：销售核算方法「开始核算」→ 选月末一次加权平均法 → dump 向导
  const CONFIG = { stepNo: 20, name: '2432-销售开始核算', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(25000);
  await closeNote(exe);
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; }));
  const leds = () => exe.frames().filter(isLedFrame);
  const findCa = () => leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  let ca = findCa();
  if (!ca) {
    await menuGo({ submenu: '存货', itemId: '114001021', waitRe: /costAccounting/, ms: 25000 }).catch(() => {});
    for (let i = 0; i < 14 && !ca; i++) { await sleep(2000); ca = findCa(); }
  }
  if (!ca) throw new Error('NO_COST_ACC');
  await sleep(2500);
  const pageText = () => ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
  let txt = await pageText();
  OUT.detail.st0 = txt.slice(0, 420);
  // 已完成则直接开向导
  if (/销售核算方法\s*已完成/.test(txt)) { OUT.detail.already = true; }
  else {
    // 选「月末一次加权平均法(进销存明细核算)」radio
    const opt = ca.locator('span, div, label').filter({ hasText: /月末一次加权平均法/ }).last();
    try { await opt.click({ timeout: 6000 }); OUT.detail.pickHow = 'pw'; }
    catch (e) {
      const box = await opt.boundingBox().catch(() => null);
      if (box) { await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); OUT.detail.pickHow = 'mouse'; }
      else OUT.detail.pickHow = 'NO_BOX';
    }
    await sleep(1800);
    // 点销售区「开始核算」（第二个）
    const r = await ca.evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const btns = [...document.querySelectorAll('button, a, .ant-btn')].filter(vis).filter(b => (b.innerText || '').replace(/\s/g, '') === '开始核算');
      if (btns.length < 2) return 'NO_BTN2 n=' + btns.length;
      const rc = btns[1].getBoundingClientRect();
      for (const ty of ['mousedown', 'mouseup', 'click']) btns[1].dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
      return 'OK n=' + btns.length;
    });
    OUT.detail.clickStart = r;
    await sleep(5000);
  }
  // dump 销售向导（xscbhs）
  const xw = leds().find(x => { try { return new URL(x.url()).pathname === '/vt/stock/xscbhs'; } catch (e) { return false; } });
  OUT.detail.xwFound = !!xw;
  if (xw) {
    OUT.detail.xwText = await xw.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 900));
    OUT.detail.xwBtns = await xw.evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      return [...document.querySelectorAll('button, a, .ant-btn')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 25);
    });
  } else {
    OUT.detail.caText2 = (await pageText()).slice(0, 500);
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

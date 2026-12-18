async page => {
  // GJF010-p4 / 18l：生成出入库单 → 断言销售核算方法=已完成
  const CONFIG = { stepNo: 18, name: '2432-生成出入库单', expectCost: 7005.70, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let f = null;
  for (const x of leds()) {
    const t = await x.evaluate(() => document.body.innerText).catch(() => '');
    if (t.includes('生成出入库单')) { f = x; break; }
  }
  if (!f) throw new Error('NO_COST_STEP_FRAME');
  const clicked = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s+/g, '');
    const b = [...document.querySelectorAll('button')].filter(x => nz(x.innerText) === '生成出入库单' && x.getBoundingClientRect().width > 5 && x.offsetParent !== null);
    if (!b.length) return 'NO_BTN';
    b[b.length - 1].click();
    return 'OK';
  });
  OUT.detail.clicked = clicked;
  if (clicked !== 'OK') throw new Error('BTN_FAIL');
  await sleep(6000);
  // 弹窗处置 + 状态轮询
  for (let i = 0; i < 8; i++) {
    const st = await f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900));
    OUT.detail['s' + i] = st.slice(0, 180);
    // 弹窗：确定/取消都试（成功提示点确定，错误点取消留现场）
    const dlg = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s+/g, '');
      let info = null;
      [...document.querySelectorAll('.ant-modal-wrap, .layui-layer')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const t = nz((w.querySelector('.ant-modal') || w).innerText || '').slice(0, 80);
        if (!t) return;
        const b = [...w.querySelectorAll('button')].find(x => ['确定', '确 定'].includes(nz(x.innerText)));
        if (b) { b.click(); info = t; }
      });
      return info;
    });
    if (dlg) OUT.detail['d' + i] = dlg;
    // 主页面已完成？
    for (const x of leds()) {
      const t = await x.evaluate(() => document.body.innerText).catch(() => '');
      if (t.includes('销售核算方法')) {
        if (/销售核算方法\s*已完成/.test(t.replace(/\s+/g, ' '))) { OUT.detail.mainDone = true; break; }
      }
    }
    if (OUT.detail.mainDone) break;
    await sleep(3000);
  }
  OUT.result = OUT.detail.mainDone ? 'DONE' : 'NOT_DONE';
  return OUT;
}

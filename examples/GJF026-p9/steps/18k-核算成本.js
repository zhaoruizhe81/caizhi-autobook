async page => {
  // GJF010-p4 / 18k：点「核算成本」→ 成本步断言 66,758.40 → 销售核算方法已完成
  const CONFIG = { stepNo: 18, name: '2432-核算成本', expectCost: 7005.70, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const costRe = new RegExp('7[,]?005\\.7');
  const exe = exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let f = null;
  for (const x of leds()) {
    const t = await x.evaluate(() => document.body.innerText).catch(() => '');
    if (t.includes('选择存货') && t.includes('发票号：')) { f = x; break; }
  }
  if (!f) throw new Error('NO_WIZ_CONTENT');
  // 关个税 layui
  for (const x of leds()) {
    await x.evaluate(() => {
      document.querySelectorAll('.layui-layer').forEach(l => {
        if (/个税初始化|去初始化/.test(l.innerText || '')) {
          const c = l.querySelector('.layui-layer-close');
          if (c) c.click(); else l.remove();
        }
      });
    }).catch(() => {});
  }
  await sleep(600);
  const clicked = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s+/g, '');
    const b = [...document.querySelectorAll('button')].filter(x => nz(x.innerText) === '核算成本' && x.getBoundingClientRect().width > 5 && x.offsetParent !== null);
    if (!b.length) return 'NO_BTN';
    b[b.length - 1].click();
    return 'OK';
  });
  OUT.detail.clicked = clicked;
  if (clicked !== 'OK') throw new Error('BTN_FAIL');
  for (let i = 0; i < 10; i++) {
    await sleep(4500);
    const t = await f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 1200));
    OUT.detail['s' + i] = t.slice(0, 200);
    if (costRe.test(t)) { OUT.detail.costHit = true; break; }
    // 可能弹确认框
    const okd = await f.evaluate(() => {
      const nz = s => (s || '').replace(/\s+/g, '');
      let hit = null;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => ['确定', '确 定'].includes(nz(x.innerText)));
        if (b && !hit) { b.click(); hit = nz((w.querySelector('.ant-modal') || w).innerText).slice(0, 60); }
      });
      return hit;
    });
    if (okd) OUT.detail['d' + i] = okd;
  }
  const fin = await f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 1200));
  OUT.detail.final = fin.slice(0, 500);
  OUT.detail.costHit = costRe.test(fin);
  for (const x of leds()) {
    const t = await x.evaluate(() => document.body.innerText).catch(() => '');
    if (t.includes('销售核算方法')) {
      OUT.detail.mainDone = /销售核算方法\s*已完成/.test(t.replace(/\s+/g, ' '));
      break;
    }
  }
  OUT.result = (OUT.detail.costHit || OUT.detail.mainDone) ? 'DONE' : 'COST_INCOMPLETE';
  return OUT;
}

async page => {
  // GJF029-p4 / 21k：第 3→4 步推进（下一步→完成页）→ 生成出入库单
  const CONFIG = { stepNo: 19, name: '2431-完成生成出入库单', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/sccbhsCtsc');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  const clickBtn = async (txt) => {
    const r = await f.evaluate((t) => {
      const nz = s => (s || '').replace(/\s/g, '');
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      const b = [...document.querySelectorAll('button')].filter(vis).find(x => nz(x.textContent || '') === t);
      if (!b) return 'NO_BTN:' + t;
      const rc = b.getBoundingClientRect();
      for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: rc.x + 5, clientY: rc.y + 5 }));
      return 'OK';
    }, txt);
    await sleep(4000);
    return r;
  };
  OUT.detail.next = await clickBtn('下一步');
  await sleep(2000);
  OUT.detail.step4 = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
  // 第 4 步「完成」
  if (/生成出入库单/.test(OUT.detail.step4)) {
    OUT.detail.finish = await clickBtn('生成出入库单');
    await sleep(5000);
    OUT.detail.afterFinish = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
    // 弹窗确认
    for (let i = 0; i < 3; i++) {
      const hit = await f.evaluate(() => {
        const nz = s => (s || '').replace(/\s/g, '');
        let n = 0;
        [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
          if (getComputedStyle(w).display === 'none') return;
          const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
          if (b) { b.click(); n++; }
        });
        return n;
      });
      if (!hit) break;
      await sleep(2500);
    }
  }
  // 生产核算方法状态（主 frame）
  for (const x of leds()) {
    const t = await x.evaluate(() => (document.body.innerText || '')).catch(() => '');
    if (t.includes('生产核算方法')) {
      OUT.detail.mainStatus = (t.replace(/\s+/g, ' ').match(/生产核算方法\s*[^\s]+\s*(已开始|已完成|未开始|未完成)/) || [])[0] || (t.replace(/\s+/g, ' ').slice(0, 200));
      break;
    }
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2500);
}

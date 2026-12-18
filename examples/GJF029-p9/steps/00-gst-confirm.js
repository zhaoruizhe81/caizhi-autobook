// 点「个税新策确认」→ dump 确认弹窗结构（员工行 + 6万元扣除选项）。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-confirm-open', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const f = leds().find(x => { try { return new URL(x.url()).pathname === '/static/salary/salary_lastest.html'; } catch (e) { return false; } });
  if (!f) throw new Error('NO_SALARY_LASTEST');
  const c1 = await f.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const b = [...document.querySelectorAll('button, a, span')].filter(vis).find(x => nz(x.innerText) === '个税新策确认');
    if (!b) return 'NO_BTN';
    b.click();
    return 'CLICKED';
  });
  await sleep(3000);
  const d = await f.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .layui-layer, .modal')].filter(x => vis(x) && nz(x.innerText));
    return wraps.map(w => ({
      cls: w.className.slice(0, 60),
      text: nz(w.innerText).slice(0, 1200),
      sels: [...w.querySelectorAll('select')].length,
      rows: [...w.querySelectorAll('tr')].length,
    }));
  });
  OUT.detail.click = c1;
  OUT.detail.wraps = d;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

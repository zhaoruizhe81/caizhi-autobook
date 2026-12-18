// 个税新策确认：勾 8 境内员工（跳过金智贤）→ 批量修改 → dump 二级弹窗。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-batch-set', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  let mf = null;
  for (const f of exe.frames()) {
    const ok = await f.evaluate(() => !!document.querySelector('.ant-modal.xc_normal_salary_modal')).catch(() => false);
    if (ok) { mf = f; break; }
  }
  if (!mf) throw new Error('NO_CONFIRM_MODAL_FRAME');
  const step1 = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const modal = document.querySelector('.ant-modal.xc_normal_salary_modal');
    const rows = [...modal.querySelectorAll('tr')].filter(tr => /\d{6,}|护照|身份证/.test(nz(tr.innerText)));
    const log = { rows: rows.length, checked: [] };
    for (const tr of rows) {
      const isForeign = /韩国|外国|金智贤/.test(nz(tr.innerText));
      const cb = tr.querySelector('input[type=checkbox], .ant-checkbox-input');
      if (!cb) continue;
      const want = !isForeign;
      if (cb.checked !== want) cb.click();
      log.checked.push(nz(tr.innerText).slice(0, 12) + '=' + (want ? 'ON' : 'OFF'));
    }
    return log;
  });
  await sleep(1000);
  const step2 = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = document.querySelector('.ant-modal.xc_normal_salary_modal');
    const b = [...modal.querySelectorAll('button, a, span')].filter(vis).find(x => nz(x.innerText) === '批量修改');
    if (!b) return 'NO_BATCH_BTN';
    b.click();
    return 'CLICKED';
  });
  await sleep(2500);
  const step3 = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const wraps = [...document.querySelectorAll('.ant-modal-wrap, .ant-modal, .layui-layer')].filter(x => vis(x) && nz(x.innerText));
    return wraps.map(w => ({ cls: String(w.className).slice(0, 40), text: nz(w.innerText).slice(0, 500) }));
  });
  OUT.detail.step1 = step1;
  OUT.detail.step2 = step2;
  OUT.detail.step3 = step3;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

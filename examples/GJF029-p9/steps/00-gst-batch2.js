// 个税新策确认 v2：Playwright trusted click 逐行勾 8 境内（金智贤跳过）→ 批量修改 → 是 → 确定 → 回读。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-batch-v2', noCursor: true, /*__CZWL_CONFIG__*/ };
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
  const nzIn = s => (s || '').replace(/[\s\u3000]+/g, '');
  const rows = mf.locator('.ant-modal.xc_normal_salary_modal tr');
  const n = await rows.count();
  const log = [];
  for (let i = 0; i < n; i++) {
    const tr = rows.nth(i);
    const txt = nzIn(await tr.innerText().catch(() => ''));
    if (!/护照|身份证/.test(txt)) continue;
    const cb = tr.locator('input[type=checkbox], .ant-checkbox-input').first();
    if (!(await cb.count())) continue;
    if (/金智贤/.test(txt)) {
      if (await cb.isChecked().catch(() => false)) { await cb.click(); log.push('jxz=OFF'); }
      else log.push('jxz=skip');
      continue;
    }
    if (!(await cb.isChecked().catch(() => false))) { await cb.click(); await sleep(350); log.push(txt.slice(0, 6) + '=ON'); }
    else log.push(txt.slice(0, 6) + '=already');
  }
  // 批量修改
  const batch = mf.locator('.ant-modal.xc_normal_salary_modal button, .ant-modal.xc_normal_salary_modal a, .ant-modal.xc_normal_salary_modal span')
    .filter({ hasText: /^\s*批量修改\s*$/ }).first();
  await batch.click({ timeout: 8000 });
  await sleep(2000);
  // 二级弹窗人数回读
  const cnt = await mf.evaluate(() => {
    const m = [...document.querySelectorAll('.ant-modal')].find(x => /批量修改/.test((x.innerText || '').slice(0, 30)) && !/xc_normal_salary_modal/.test(x.className));
    return m ? (m.innerText || '').replace(/\s+/g, ' ').slice(0, 80) : 'NO_MODAL';
  });
  OUT.detail.checks = log;
  OUT.detail.batchModal = cnt;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

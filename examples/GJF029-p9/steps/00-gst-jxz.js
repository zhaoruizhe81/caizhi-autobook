// 金智贤行内设「否」（trusted click 行内下拉）→ 主弹窗「确定」。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-jxz-no', noCursor: true, /*__CZWL_CONFIG__*/ };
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
  let jxzRow = null;
  for (let i = 0; i < n; i++) {
    const tr = rows.nth(i);
    const txt = nzIn(await tr.innerText().catch(() => ''));
    if (/金智贤/.test(txt)) { jxzRow = tr; break; }
  }
  if (!jxzRow) throw new Error('NO_JXZ_ROW');
  // 行内下拉：未设置（antd select）
  const sel = jxzRow.locator('.ant-select-selector').first();
  await sel.click({ timeout: 8000 });
  await sleep(1200);
  const picked = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const opts = [...document.querySelectorAll('.ant-select-item, .ant-select-dropdown li')].filter(vis);
    const no = opts.find(o => nz(o.innerText) === '否');
    if (!no) return { st: 'NO_NO_OPT', opts: opts.map(o => nz(o.innerText)).slice(0, 5) };
    no.click();
    return { st: 'PICKED_NO' };
  });
  await sleep(1200);
  // 主弹窗底部「确定」
  const okRes = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = document.querySelector('.ant-modal.xc_normal_salary_modal');
    const b = [...modal.querySelectorAll('.ant-modal-footer button, button')].filter(vis).find(x => nz(x.innerText) === '确定');
    if (!b) return 'NO_OK';
    b.click();
    return 'CLICKED';
  });
  await sleep(2500);
  const state = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const modal = document.querySelector('.ant-modal.xc_normal_salary_modal');
    if (!modal) return 'MODAL_CLOSED';
    const rows = [...modal.querySelectorAll('tr')].filter(tr => /护照|身份证/.test(nz(tr.innerText)));
    return rows.map(tr => nz(tr.innerText).replace(/(居民身份证|外国护照)[A-Za-z0-9X]+/, '$1…').slice(0, 40));
  });
  OUT.detail.picked = picked;
  OUT.detail.ok = okRes;
  OUT.detail.rows = state;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

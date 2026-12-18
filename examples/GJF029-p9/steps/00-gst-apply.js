// 批量修改二级弹窗：下拉选「是」→ 确定 → 回读主表 9 行状态。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-batch-apply', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  let mf = null;
  for (const f of exe.frames()) {
    const ok = await f.evaluate(() => [...document.querySelectorAll('.ant-modal')].some(m => /批量修改/.test((m.innerText || '').slice(0, 30)))).catch(() => false);
    if (ok) { mf = f; break; }
  }
  if (!mf) throw new Error('NO_BATCH_MODAL');
  // 下拉打开（antd select）
  const opened = await mf.evaluate(() => {
    const modal = [...document.querySelectorAll('.ant-modal')].find(m => /批量修改/.test((m.innerText || '').slice(0, 30)));
    const sel = modal.querySelector('.ant-select-selector');
    if (!sel) return 'NO_SELECT';
    sel.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    sel.click();
    return 'OPENED';
  });
  await sleep(1200);
  const picked = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const opts = [...document.querySelectorAll('.ant-select-item, .ant-select-dropdown li')].filter(vis);
    const yes = opts.find(o => nz(o.innerText) === '是');
    if (!yes) return { st: 'NO_YES_OPT', opts: opts.map(o => nz(o.innerText)).slice(0, 5) };
    yes.click();
    return { st: 'PICKED' };
  });
  await sleep(1000);
  const okRes = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = [...document.querySelectorAll('.ant-modal')].find(m => /批量修改/.test((m.innerText || '').slice(0, 30)));
    const b = [...modal.querySelectorAll('button')].filter(vis).find(x => nz(x.innerText) === '确定');
    if (!b) return 'NO_OK';
    b.click();
    return 'CLICKED';
  });
  await sleep(2500);
  // 回读主表状态
  const state = await mf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const modal = document.querySelector('.ant-modal.xc_normal_salary_modal');
    if (!modal) return 'MAIN_GONE';
    const rows = [...modal.querySelectorAll('tr')].filter(tr => /护照|身份证/.test(nz(tr.innerText)));
    return rows.map(tr => nz(tr.innerText).slice(0, 60));
  });
  OUT.detail.opened = opened;
  OUT.detail.picked = picked;
  OUT.detail.ok = okRes;
  OUT.detail.rows = state;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

// 只读探针：accountReport 页面 DOM 读资产负债表行名+数值（定位负债侧 98,267.05 差额行）
async page => {
  const CONFIG = { stepNo: 0, name: 'bs-dom', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let ar = leds().find(f => /ledger\/accountReport/.test(f.url()));
  if (!ar) {
    await menuGo({ itemId: '114001039', ms: 20000 }).catch(() => {});
    for (let i = 0; i < 20 && !ar; i++) { await sleep(1500); ar = leds().find(f => /ledger\/accountReport/.test(f.url())); }
  }
  if (!ar) throw new Error('NO_AR');
  await sleep(2000);
  const d = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, ' ').trim();
    const out = { tabs: [], tables: [] };
    out.tabs = [...document.querySelectorAll('.ant-tabs-tab, li, a')].map(x => nz(x.innerText)).filter(t => t && t.length < 12).slice(0, 12);
    // 找 iframe 内的报表（report.yunzhangfang 或本帧表格）
    const tbls = [...document.querySelectorAll('table')].filter(t => t.offsetWidth > 100);
    for (const t of tbls.slice(0, 4)) {
      const rows = [...t.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td,th')].map(td => nz(td.innerText)).join('|')).filter(x => x.replace(/\|/g, '').trim());
      if (rows.length) out.tables.push(rows.slice(0, 60));
    }
    return out;
  });
  OUT.detail.tabs = d.tabs;
  OUT.detail.tables = d.tables;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3800);
}

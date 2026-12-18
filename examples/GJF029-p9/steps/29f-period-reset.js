// 报表重算 v3：账期选择控件重选 03 期 → 重新计算 → 读 BS
async page => {
  const CONFIG = { stepNo: 29, name: 'report-period-reset', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const leds = () => exe.frames().filter(isLedFrame);
  const qy = await qyData();
  let ar = leds().find(f => /ledger\/accountReport/.test(f.url()));
  if (!ar) {
    const mf = await menuFrame();
    await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001039');
    for (let i = 0; i < 25 && !ar; i++) { await sleep(1500); ar = leds().find(f => /ledger\/accountReport/.test(f.url())); }
  }
  if (!ar) throw new Error('NO_AR');
  await sleep(1500);
  // 关掉遮挡弹窗（只点按钮）
  for (let g = 0; g < 5; g++) {
    const n = await ar.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      let k = 0;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => /^(知道了|取消|关闭|确定)$/.test(nz(x.innerText)));
        if (b) { b.click(); k++; }
      });
      return k;
    });
    if (!n) break;
    await sleep(1200);
  }
  // 账期选择：点开 select 重选 3 期
  const sel = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const sels = [...document.querySelectorAll('.ant-select')].filter(s => /2023年/.test(nz(s.innerText)) && s.getBoundingClientRect().width > 0);
    if (!sels.length) return 'NO_SEL';
    const s = sels[0];
    s.querySelector('.ant-select-selector').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    s.querySelector('.ant-select-selector').click();
    return 'OPENED';
  });
  OUT.detail.sel = sel;
  await sleep(1500);
  const pick = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const opts = [...document.querySelectorAll('.ant-select-item-option')].filter(o => o.getBoundingClientRect().width > 0);
    const names = opts.map(o => nz(o.innerText));
    const t = opts.find(o => /^2023年0?3期$/.test(nz(o.innerText))) || opts.find(o => /03期/.test(nz(o.innerText)));
    if (!t) return { st: 'NO_OPT', names: names.slice(0, 6) };
    t.click();
    return { st: 'PICKED', nm: nz(t.innerText) };
  });
  OUT.detail.pick = pick;
  await sleep(8000);
  const recalc = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const bs = [...document.querySelectorAll('button')].filter(b => nz(b.textContent).includes('重新计算') && b.offsetWidth > 0);
    if (!bs.length) return 'NO_BTN';
    bs[0].click();
    return 'CLICKED';
  });
  OUT.detail.recalc = recalc;
  await sleep(14000);
  const rep = exe.frames().find(f => /report\.yunzhangfang\.com/.test(f.url()));
  if (!rep) throw new Error('REPORT_FRAME_NOT_FOUND');
  const token = await exe.evaluate(() => localStorage.access_token || localStorage.accessToken || '');
  const box = await ar.evaluate(async (a) => {
    const C = window.CryptoJS;
    const sig = v => C.AES.encrypt(v, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig(a.qyid), 'cq': a.qyid, 'YZF-Requested-With': 'ajax', 'Authorization': 'bearer ' + (window.token || '') };
    const r = await fetch('/api/fintax/application/dz/account/kjbb/queryBoxId?kjnd=' + a.kjnd + '&kjqj=' + a.kjqj + '&qyid=' + a.qyid + '&xzqhid=32', { headers: H, credentials: 'include' }).then(x => x.json());
    return (r && r.result) || r;
  }, { qyid: qy.qyid, kjnd: qy.kjnd, kjqj: qy.kjqj });
  const cells = await rep.evaluate(async (a) => {
    const r = await fetch('/edu/reportDesigner/reportBox/getTemplateData', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ boxId: a.boxId, kjnd: a.kjnd, kjqj: a.kjqj, qyId: a.qyid, access_token: a.token }) }).then(x => x.json()).catch(e => ({ err: String(e) }));
    const cr = (r && r.result && r.result.rptCellResult) || null;
    const bs = cr && cr['资产负债表'];
    const pick = {};
    if (Array.isArray(bs)) for (const c of bs) if (/^(C|G)(6|16|20|23|34|35|36)$/.test(c.location || '')) pick[c.location] = c.value;
    return pick;
  }, { boxId: box.boxId, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid, token });
  OUT.detail.pick = cells;
  const num = v => Number(String(v == null ? '' : v).replace(/,/g, '')) || 0;
  OUT.detail.balance = { asset: num(cells.C36), liabEquity: num(cells.G36), diff: Math.round((num(cells.C36) - num(cells.G36)) * 100) / 100 };
  OUT.result = Math.abs(OUT.detail.balance.diff) < 0.01 ? 'DONE' : 'UNBALANCED';
  return JSON.stringify(OUT).slice(0, 2200);
}

// 报表重算诊断：dump 所有按钮 + 点所有「重新计算/取数/刷新」→ 等待 → 读 BS 关键行
async page => {
  const CONFIG = { stepNo: 29, name: 'report-recalc-diag', doOnly: true, /*__CZWL_CONFIG__*/ };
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
  await ar.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const btns = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    return [...document.querySelectorAll('button,a,.ant-btn,span')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map(e => nz(e.innerText).slice(0, 10)).filter(t => t && t.length < 10).slice(0, 40);
  });
  OUT.detail.btns = btns;
  // 点所有含「重新计算」「取数」「刷新」的
  const clicked = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const out = [];
    [...document.querySelectorAll('button,a,.ant-btn')].forEach(e => {
      const t = nz(e.innerText);
      if (!/重新计算|取数|刷新/.test(t)) return;
      const r = e.getBoundingClientRect();
      if (r.width < 1) return;
      e.click(); out.push(t);
    });
    return out;
  });
  OUT.detail.clicked = clicked;
  await sleep(15000);
  // 读 report frame
  const rep = exe.frames().find(f => /report\.yunzhangfang\.com/.test(f.url()));
  if (rep) {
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
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2600);
}

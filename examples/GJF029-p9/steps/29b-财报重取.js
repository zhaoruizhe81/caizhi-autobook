// 财报重取 v2：重开会计报表页（换新帧）→ 重新计算 → 读 BS 关键行
async page => {
  const CONFIG = { stepNo: 29, name: '财报重取-v2', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  await closeNote(exe);
  const leds = () => exe.frames().filter(isLedFrame);
  const qy = await qyData();
  // 关闭现有 accountReport 帧（回首页再开，拿新帧避免缓存）
  for (const f of leds()) {
    const t = f.locator('.ant-tabs-tab:visible').filter({ hasText: /^\s*首页\s*$/ });
    if (await t.count()) { await t.first().click({ timeout: 3000 }).catch(() => {}); break; }
  }
  await sleep(2000);
  const mf = await menuFrame();
  await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001039');
  let ar = null;
  for (let i = 0; i < 25 && !ar; i++) { await sleep(1500); ar = leds().find(f => /ledger\/accountReport/.test(f.url())); }
  if (!ar) throw new Error('AR_FRAME_NOT_FOUND');
  await ar.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  await sleep(2500);
  const recalc = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const bs = [...document.querySelectorAll('button')].filter(b => nz(b.textContent).includes('重新计算') && b.offsetWidth > 0);
    if (!bs.length) return 'NO_BTN';
    bs[0].click();
    return 'CLICKED';
  });
  OUT.detail.recalc = recalc;
  await sleep(12000);
  const rep = exe.frames().find(f => /report\.yunzhangfang\.com/.test(f.url()));
  if (!rep) throw new Error('REPORT_FRAME_NOT_FOUND');
  const token = await exe.evaluate(() => localStorage.access_token || localStorage.accessToken || '');
  const box = await ar.evaluate(async (a) => {
    const C = window.CryptoJS;
    const sig = v => C.AES.encrypt(v, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig(a.qyid), 'cq': a.qyid, 'YZF-Requested-With': 'ajax', 'Authorization': 'bearer ' + (window.token || '') };
    const u = '/api/fintax/application/dz/account/kjbb/queryBoxId?kjnd=' + a.kjnd + '&kjqj=' + a.kjqj + '&qyid=' + a.qyid + '&xzqhid=32';
    const r = await fetch(u, { method: 'GET', headers: H, credentials: 'include' }).then(x => x.json()).catch(e => ({ err: String(e) }));
    return (r && r.result) || r;
  }, { qyid: qy.qyid, kjnd: qy.kjnd, kjqj: qy.kjqj });
  const cells = await rep.evaluate(async (a) => {
    const r = await fetch('/edu/reportDesigner/reportBox/getTemplateData', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boxId: a.boxId, kjnd: a.kjnd, kjqj: a.kjqj, qyId: a.qyid, access_token: a.token })
    }).then(x => x.json()).catch(e => ({ err: String(e) }));
    const cr = (r && r.result && r.result.rptCellResult) || null;
    const bs = cr && cr['资产负债表'];
    const pick = {};
    if (Array.isArray(bs)) for (const c of bs) if (/^(C|G)(6|9|14|16|20|23|26|34|35|36)$/.test(c.location || '')) pick[c.location] = c.value;
    return pick;
  }, { boxId: box.boxId, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid, token });
  OUT.detail.pick = cells;
  const num = v => Number(String(v == null ? '' : v).replace(/,/g, '')) || 0;
  const a1 = num(cells.C36), l1 = num(cells.G36);
  OUT.detail.balance = { asset: a1, liabEquity: l1, diff: Math.round((a1 - l1) * 100) / 100 };
  OUT.result = Math.abs(a1 - l1) < 0.01 ? 'DONE' : 'UNBALANCED';
  return JSON.stringify(OUT);
}

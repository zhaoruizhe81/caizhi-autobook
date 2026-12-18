// 只读探针：queryBoxId → BS 全行 dump（定位负债+权益侧差额科目）
async page => {
  const CONFIG = { stepNo: 0, name: 'bs-diff-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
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
  const qy = await qyData();
  await ar.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const data = await ar.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(String(p.qyid), C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: String(p.qyid), 'content-type': 'application/json', 'YZF-Requested-With': 'ajax', Authorization: 'bearer ' + (window.token || '') };
    const P = '/api/fintax/application/dz/account';
    const bx = await fetch(P + '/kjbb/queryBoxId?kjnd=' + p.kjnd + '&kjqj=' + p.kjqj + '&qyid=' + p.qyid + '&xzqhid=32', { headers: H, credentials: 'include' }).then(x => x.json());
    const boxId = (bx.result && (bx.result.boxId || bx.result.id)) || (typeof bx.result === 'string' ? bx.result : null);
    if (!boxId) return { err: 'NO_BOXID', raw: JSON.stringify(bx).slice(0, 300) };
    const r = await fetch(P + '/book/getTemplateData', { method: 'POST', credentials: 'include', headers: H, body: JSON.stringify({ boxId: String(boxId) }) }).then(x => x.json());
    const cells = (((r.result || {}).rptCellResult) || []);
    const bs = cells.filter(c => (c.location || '').includes('资产负债表') && c.value !== null && c.value !== '' && Number(c.value) !== 0);
    const rows = {};
    for (const c of bs) { (rows[c.row] = rows[c.row] || []).push(c.col + ':' + c.v); }
    const lines = Object.keys(rows).sort((a, b) => Number(a) - Number(b)).map(rw => rw + ' | ' + rows[rw].join(' | '));
    return { boxId: String(boxId), lines };
  }, { qyid: qy.qyid, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail = data;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3500);
}

// 只读探针 v2：report.yunzhangfang.com 帧 getTemplateData → BS 全行非零 dump（定位差额科目）
async page => {
  const CONFIG = { stepNo: 0, name: 'bs-diff-v2', noCursor: true, /*__CZWL_CONFIG__*/ };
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
  const recalc = await ar.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const bs = [...document.querySelectorAll('button')].filter(b => nz(b.textContent).includes('重新计算') && b.offsetWidth > 0);
    if (!bs.length) return 'NO_BTN';
    bs[0].click();
    return 'CLICKED';
  });
  await sleep(9000);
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
  if (!box || !box.boxId) throw new Error('NO_BOXID');
  const cells = await rep.evaluate(async (a) => {
    const r = await fetch('/edu/reportDesigner/reportBox/getTemplateData', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boxId: a.boxId, kjnd: a.kjnd, kjqj: a.kjqj, qyId: a.qyid, access_token: a.token })
    }).then(x => x.json()).catch(e => ({ err: String(e) }));
    const cr = (r && r.result && r.result.rptCellResult) || null;
    const bs = cr && cr['资产负债表'];
    const rows = {};
    if (Array.isArray(bs)) {
      for (const c of bs) {
        if (c.value === null || c.value === '' || Number(c.value) === 0) continue;
        const m = /^(C|G)(\d+)$/.exec(c.location || '');
        if (!m) continue;
        (rows[m[2]] = rows[m[2]] || { row: m[2] });
        rows[m[2]][m[1]] = c.value;
      }
    }
    return { code: r && r.code, n: Array.isArray(bs) ? bs.length : 0, rows: Object.values(rows).sort((x, y) => Number(x.row) - Number(y.row)) };
  }, { boxId: box.boxId, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid, token });
  OUT.detail.recalc = recalc;
  OUT.detail.boxId = box.boxId;
  OUT.detail.n = cells.n;
  OUT.detail.rows = cells.rows.map(r => r.row + ':C=' + (r.C==null?'':r.C) + ' G=' + (r.G==null?'':r.G));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3800);
}

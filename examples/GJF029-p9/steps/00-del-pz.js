// 删购工作台购置凭证（lsh=1，摘要含购工作台）：listPz → deletePz。
async page => {
  const CONFIG = { stepNo: 0, name: 'del-pz-workbench', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = exeTab(); if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront(); await waitLedger(15000);
  const qy = await qyData();
  const cf = exe.frames().filter(isLedFrame).find(fr => /pingzheng\/html\/pzList\.html\?/.test(fr.url()));
  if (!cf) throw new Error('NO_PZLIST_CONTENT');
  await cf.evaluate(async () => {
    if (!window.CryptoJS) {
      const src = await fetch('/js/crypto-js.min.js').then(x => x.text());
      new Function(src)();
    }
  });
  const call = async (path, body, method) => cf.evaluate(async (a) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(a.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const qs = Object.entries(a.body).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
    const r = await fetch(a.method === 'GET' ? a.path + '?' + qs : a.path, {
      method: a.method, credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'Accop-Control': sig, 'cq': a.qyid, 'YZF-Requested-With': 'ajax' },
      body: a.method === 'GET' ? undefined : JSON.stringify(a.body),
    }).then(x => x.text());
    return r.slice(0, 2000);
  }, { path, body, qyid: qy.qyid, method }).catch(e => ({ err: String(e).slice(0, 100) }));
  const listRes = await call('/pingzheng/api/pz/listPz', { ztdm: qy.ztdm, kjnd: '2023', kjqj: qy.kjqj, qyid: qy.qyid, page: 1, rows: 100 }, 'GET');
  let rows = null;
  try {
    const j = JSON.parse(listRes);
    const d = (j.result && (j.result.rows || j.result)) || j.rows || [];
    rows = Array.isArray(d) ? d : null;
  } catch (e) { OUT.parseErr = String(e).slice(0, 80); }
  if (!rows) { OUT.result = 'LIST_FAIL'; return JSON.stringify(OUT); }
  OUT.n = rows.length;
  const items = rows.map(r => ({ id: r.kPzid || r.pzid || r.id, lsh: r.kLsh || r.lsh, zy: ((r.pzmxList || [])[0] || {}).kZy || (r.kZy || r.zy || '') }));
  OUT.items = items.map(x => ({ lsh: x.lsh, zy: String(x.zy).slice(0, 24) }));
  const target = items.find(x => String(x.zy || '').includes('购工作台'));
  if (!target) { OUT.result = 'NO_TARGET'; return JSON.stringify(OUT); }
  const del = await call('/pingzheng/api/pz/deletePz', { pzid: target.id, qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj }, 'POST');
  OUT.del = String(del).slice(0, 200);
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 1800);
}

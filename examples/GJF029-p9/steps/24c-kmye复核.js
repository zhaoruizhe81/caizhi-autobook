async page => {
  // GJF029-p4 / 24c-kmye 科目余额复核（qckmye 接口）
  const CONFIG = { stepNo: 0, name: 'kmye复核', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  await exe.bringToFront();
  const qy = await qyData();
  const led = await ledFrame();
  await dzEnsureCrypto(led);
  const r = await led.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(p.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: p.qyid, 'YZF-Requested-With': 'ajax', 'content-type': 'application/json' };
    const paths = [
      ['/account/qckmye/list', { ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, qyid: p.qyid, pageNumber: 1, pageSize: 400 }],
      ['/account/kmye/list', { ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, qyid: p.qyid, pageNumber: 1, pageSize: 400 }],
    ];
    for (const [path, body] of paths) {
      try {
        const resp = await fetch('/api/fintax/application/dz' + path, { method: 'POST', headers: H, credentials: 'include', body: JSON.stringify(body) }).then(x => x.json());
        if (resp && resp.result) return { path, code: resp.code, result: resp.result };
      } catch (e) {}
    }
    return { path: 'NONE' };
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj }).catch(e => ({ err: String(e).slice(0, 120) }));
  OUT.detail.path = r.path;
  OUT.detail.err = r.err;
  const res = r.result;
  if (res) {
    const rows = res.rows || res.list || (Array.isArray(res) ? res : (res.row || []));
    OUT.detail.rowsN = rows.length;
    const keyCodes = ['1001', '100201', '100202', '1403', '1405', '1601', '1602', '2202', '2211', '2221', '4001', '5001', '5401', '5403', '5602'];
    const key = [];
    for (const k of rows) {
      const bm = String(k.kmbm || k.kKmbm || '');
      const isKey = keyCodes.includes(bm) || bm === '100202' || (bm.length === 6 && (bm.startsWith('1405') || bm.startsWith('1403') || bm.startsWith('6001') || bm.startsWith('6401')));
      if (isKey) {
        key.push({ bm, nm: String(k.kmmc || k.kKmmc || '').slice(0, 16), qc: k.kqcye, jf: k.kjffse, df: k.kdffse, qm: k.kqmye });
      }
    }
    OUT.detail.key = key.slice(0, 50);
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3200);
}

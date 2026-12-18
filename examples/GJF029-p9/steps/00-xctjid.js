// 只读探针：getGzXcList 读薪酬表实例（xctjid/lx/rs）。
async page => {
  const CONFIG = { stepNo: 0, name: 'xctjid-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const qy = await qyData();
  await dzEnsureCrypto(ledFrame());
  const rows = await ledFrame().evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(p.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: p.qyid, 'YZF-Requested-With': 'ajax', Authorization: 'bearer ' + (window.token || '') };
    const r0 = await fetch('/api/fintax/application/dz/salary/xctjb/getGzXcList?notcopy=1', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, H), credentials: 'include', body: JSON.stringify({ qyid: p.qyid, ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj }) }).then(x => x.json());
    let body = r0 && r0.result;
    if (typeof body === 'string') { try { body = C.AES.decrypt(body, C.enc.Utf8.parse('fintaxfintaxfint'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString(C.enc.Utf8); } catch (e) {} try { body = JSON.parse(body); } catch (e) {} }
    const rows = Array.isArray(body) ? body : ((body && (body.rows || body.datalist)) || []);
    return rows.map(t => ({ xctjid: String(t.xctjid), lx: t.gzXclxMc, rs: t.rs }));
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail.list = rows;
  OUT.detail.qy = qy;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

// 只读探针：直接调 qmjz/scjzpz 拿返回码（判断 201080006 还是已结/无损益）
async page => {
  const CONFIG = { stepNo: 0, name: 'scjzpz-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const led = ledFrame();
  await dzEnsureCrypto(led);
  const r = await led.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(String(p.qyid), C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: String(p.qyid), 'content-type': 'application/json', 'YZF-Requested-With': 'ajax' };
    const out = {};
    const P = (path, body) => fetch('/api/fintax/application/dz' + path, { method: 'POST', credentials: 'include', headers: H, body: JSON.stringify(body) }).then(x => x.json()).catch(e => ({ err: String(e).slice(0, 60) }));
    out.check = await P('/voucher/qmjz/checkHasQmJzJl', { ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, qyid: p.qyid });
    out.sc = await P('/voucher/qmjz/scjzpz', { ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, qyid: p.qyid, yzfSYSPer: 72, sfhdsyjz: true });
    return out;
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail = { check: JSON.stringify(r.check).slice(0, 300), sc: JSON.stringify(r.sc).slice(0, 500) };
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

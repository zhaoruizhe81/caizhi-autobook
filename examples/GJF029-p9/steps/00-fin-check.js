// 诊断：3200020007 check 的完整 exceptionCount + fetch 返回（判断账是否真平）
async page => {
  const CONFIG = { stepNo: 0, name: 'fin-check-diag', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const led = ledFrame();
  await dzEnsureCrypto(led);
  const r = await led.evaluate(async (q) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(q.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'content-type': 'application/json', 'Accop-Control': sig, 'cq': q.qyid, 'YZF-Requested-With': 'ajax', 'Authorization': 'bearer ' + (window.token || '') };
    const out = {};
    for (const tid of [3200010016, 3200020003, 3200020007]) {
      const body = { kjnd: q.kjnd, kjqj: q.kjqj, qyId: q.qyid, sbszId: tid, initIgnore: true, qimoNeedInitIgnore: false, ignoreIfTzzjcfyOver6wFlag: false, writeBackIgnore: false, sbIgnore: false, ignoreCopyLwbc: false, ignoreSrSame: false, ztdm: q.ztdm };
      const chk = await fetch('/api/fintax/application/dz/tax/fetchData/check', { method: 'PUT', headers: H, credentials: 'include', body: JSON.stringify(body) }).then(x => x.json()).catch(e => ({ err: String(e) }));
      out['chk' + tid] = { code: chk.code, dep: (chk.result && chk.result.checkDataDependenceList && chk.result.checkDataDependenceList.exceptionCount), init: (chk.result && chk.result.checkDataInit && chk.result.checkDataInit.exceptionCount) };
      const f = await fetch('/api/fintax/application/dz/tax/fetchData', { method: 'PUT', headers: H, credentials: 'include', body: JSON.stringify(body) }).then(x => x.json()).catch(e => ({ err: String(e) }));
      out['fetch' + tid] = { code: f.code, msg: String(f.message || '').slice(0, 40), success: f.result && f.result.success };
      await new Promise(r2 => setTimeout(r2, 2500));
    }
    return out;
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail = r;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

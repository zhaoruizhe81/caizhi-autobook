// 只读探针：科目余额视图（selectKmyeViewData）dump 期末余额，定位负债/权益侧 98,267.05 差额科目
async page => {
  const CONFIG = { stepNo: 0, name: 'kmye-view', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  const led = ledFrame();
  await dzEnsureCrypto(led);
  const r = await led.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(String(p.qyid), C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: String(p.qyid), 'content-type': 'application/json', 'YZF-Requested-With': 'ajax' };
    const out = {};
    const tryCall = async (name, path, body) => {
      try {
        const x = await fetch('/api/fintax/application/dz' + path, { method: 'POST', credentials: 'include', headers: H, body: JSON.stringify(body) }).then(r => r.json());
        out[name] = { code: x.code, n: (x.result && (x.result.length || (x.result.list || []).length)) || 0, sample: JSON.stringify(x.result).slice(0, 200) };
        return x.result;
      } catch (e) { out[name] = { err: String(e).slice(0, 50) }; return null; }
    };
    const base = { ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, qyid: p.qyid };
    const v1 = await tryCall('view', '/account/cwcsh/selectKmyeViewData', Object.assign({ page: 1, rows: 2000 }, base));
    if (Array.isArray(v1) || (v1 && (v1.rows || v1.list))) {
      const list = Array.isArray(v1) ? v1 : (v1.rows || v1.list);
      out.rows = list.map(k => ({
        bm: String(k.kKmbm || k.kmbm || ''),
        mc: String(k.kKmmc || k.kmmc || '').slice(0, 14),
        qc: Number(k.kQcye || k.qcye || 0),
        jf: Number(k.kJffse || k.jffse || 0),
        df: Number(k.kDffse || k.dffse || 0),
        qm: Number(k.kQmye || k.qmye || 0),
      })).filter(x => x.bm);
    }
    return out;
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail.probe = r;
  OUT.detail.rows = r && r.rows ? r.rows : null;
  if (OUT.detail.probe) delete OUT.detail.probe.rows;
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3800);
}

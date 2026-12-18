// 只读探针：queryPzids → getPzInfo 逐张分录全景 + 借贷平衡/单边检查（定位 98,267.05）
async page => {
  const CONFIG = { stepNo: 0, name: 'pz-full-v2', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  if (!(await dzEnsureCrypto(ledFrame()))) throw new Error('NO_CJS');
  const out = await ledFrame().evaluate(async ({ qy, key }) => {
    const sig = window.CryptoJS.AES.encrypt(qy.qyid, window.CryptoJS.enc.Utf8.parse(key), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: qy.qyid, 'content-type': 'application/json', 'YZF-Requested-With': 'ajax' };
    const ids = await fetch('/api/fintax/application/dz/voucher/base/queryPzids', { method: 'POST', credentials: 'include', headers: H, body: JSON.stringify({ ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, kjndStart: String(qy.kjnd), kjqjStart: String(qy.kjqj), kjndEnd: String(qy.kjnd), kjqjEnd: String(qy.kjqj), page: 1, rows: 500, yhzhId: null }) }).then(r => r.json());
    const arr = Array.isArray(ids.result) ? ids.result : [];
    const res = [];
    for (const pid of arr) {
      const b = await fetch(`/api/fintax/application/dz/voucher/base/getPzInfo?pzId=${pid}&ztdm=${qy.ztdm}`, { method: 'GET', credentials: 'include', headers: H }).then(r => r.json()).catch(() => ({}));
      const x = b && b.result;
      if (!x) { res.push({ lsh: '?', sum: 'NO_INFO' }); continue; }
      const mx = (x.pzxVOS || x.pzmxList || x.kPzmxList || []).map(m => ({ bm: String((m.kKmbm || m.kmbm || '')), mc: String((m.kKmmc || m.kmmc || '')).slice(0, 16), jf: Number(m.kJf || m.jf || 0), df: Number(m.kDf || m.df || 0) }));
      const jfS = mx.reduce((a, m) => a + m.jf, 0), dfS = mx.reduce((a, m) => a + m.df, 0);
      res.push({ lsh: Number(x.kPzLsh || x.pzLsh || 0), sum: String(x.kSummray || '').slice(0, 24), n: mx.length, jf: Math.round(jfS * 100) / 100, df: Math.round(dfS * 100) / 100, d: Math.round((jfS - dfS) * 100) / 100, mx });
    }
    res.sort((a, b) => Number(a.lsh) - Number(b.lsh));
    return res;
  }, { qy, key: DZ_KEY });
  OUT.detail.n = out.length;
  OUT.detail.lines = out.map(p => 'lsh' + p.lsh + '|' + p.sum + '|n' + p.n + '|J' + p.jf + '|D' + p.df + '|diff' + p.d + '|' + (p.mx || []).map(m => m.bm + m.mc + (m.jf ? '+J' + m.jf : '') + (m.df ? '+D' + m.df : '')).join(' ; '));
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

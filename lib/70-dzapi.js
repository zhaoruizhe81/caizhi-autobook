// ==== 70-dzapi.js ====
// 账套业务接口（/api/fintax/application/dz）的签名调用与工资科目链。
// 注意：本族接口的 qyid 参数大小写不统一，传错只会得到 101/空结果，不会报错：
//   getJtkm / getGzkmFzhsType      -> qyId（大写 I）
//   autoSetJtkm / chkKmPzCreate /
//   getGzXcList / saveGzXctjb      -> qyid（全小写）
const DZ_KEY = '5YRSSCBW02708102';

// 账套 frame 默认没有 window.CryptoJS，必须现注入
const dzEnsureCrypto = async (f) => {
  const has = await f.evaluate(() => !!(window.CryptoJS && window.CryptoJS.AES));
  if (has) return true;
  return f.evaluate(async () => {
    try {
      const src = await fetch('/js/crypto-js.min.js').then(r => r.text());
      (new Function(src))();
    } catch (e) { return false; }
    return !!(window.CryptoJS && window.CryptoJS.AES);
  });
};

// 带签名的 POST。返回原始 {code,message,result}
const dzCall = async (path, body, f) => {
  const t = f || ledFrame();
  if (!t) throw new Error('NO_LEDGER_FRAME');
  if (!(await dzEnsureCrypto(t))) throw new Error('CJS_INJECT_FAIL');
  return t.evaluate(async ({ path, body, key }) => {
    const q = (() => {
      let w = window;
      while (w) {
        try { if (w.YZF && w.YZF.GlobalData && w.YZF.GlobalData.QyData) return w.YZF.GlobalData.QyData; } catch (e) {}
        if (w === w.parent) break;
        w = w.parent;
      }
      return null;
    })();
    if (!q) return { code: '-2', message: 'NO_QYDATA' };
    const qyid = String(q.qyid);
    const sig = window.CryptoJS.AES.encrypt(
      qyid,
      window.CryptoJS.enc.Utf8.parse(key),
      { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }
    ).toString();
    const r = await fetch('/api/fintax/application/dz' + path, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
        'Accop-Control': sig,
        'cq': qyid,
        'YZF-Requested-With': 'ajax'
      },
      body: JSON.stringify(Object.assign({
        qyid,
        ztdm: String(q.ztdm || ''),
        kjnd: String(q.kjnd || ''),
        kjqj: String(q.kjqj || '')
      }, body || {}))
    });
    const txt = await r.text();
    let j = txt;
    try { j = JSON.parse(txt); } catch (e) {}
    return (j && typeof j === 'object') ? j : { code: '-3', message: String(txt).slice(0, 120) };
  }, { path, body: body || {}, key: DZ_KEY });
};

const dzOk = (r) => String(r && r.code) === '0';

// 工资计提科目映射：autoSetJtkm 建映射 → getJtkm 读回校验。
// 返回 { ok, qy, auto, get, miss, row }
const dzSetupGzkm = async (f) => {
  const qy = await qyData();
  if (!qy) throw new Error('NO_QYDATA');
  const kjnd = qy.kjnd;
  const auto = await dzCall('/salary/gzkm/autoSetJtkm', { qyid: qy.qyid, kjnd, fylxIdList: [] }, f);
  const get = await dzCall('/salary/gzkm/getJtkm', { qyId: qy.qyid, gzkmxz: '1', kjnd }, f);
  const rows = Array.isArray(get.result) ? get.result : [];
  const row = rows[0] || {};
  // 计提凭证必需科目：工资/社保/公积金/个人社保/个税
  const need = ['gz', 'qysb', 'qygjj', 'grsb', 'gs'];
  const miss = need.filter(k => !row[k]);
  return { ok: dzOk(get) && rows.length > 0 && miss.length === 0, qy, auto, get, miss, row, count: rows.length };
};

// 断言工资科目链就绪，未就绪直接中断（不让它掉进利润表空的坑）
const dzAssertGzkm = async (f) => {
  const g = await dzSetupGzkm(f);
  if (!g.ok) {
    throw new Error('GZKM_NOT_READY ' + JSON.stringify({
      autoCode: g.auto && g.auto.code, autoMsg: g.auto && g.auto.message,
      getCode: g.get && g.get.code, count: g.count, miss: g.miss
    }));
  }
  return { count: g.count, gz: g.row.gz, gs: g.row.gs, grsb: g.row.grsb };
};

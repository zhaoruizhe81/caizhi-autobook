// oneKeyFetch 全量重取（含财报季报依赖链）→ 逐表状态回读
async page => {
  const CONFIG = { stepNo: 29, name: 'oneKeyFetch-全量', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const leds = () => exe.frames().filter(isLedFrame);
  const qy = await qyData();
  let swb = leds().find(f => /\/ledger\/tjbb\/swbb/.test(f.url()));
  if (!swb) {
    const mf = await menuFrame();
    await mf.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001040');
    for (let i = 0; i < 20 && !swb; i++) { await sleep(1500); swb = leds().find(f => /\/ledger\/tjbb\/swbb/.test(f.url())); }
  }
  if (!swb) throw new Error('NO_SWBB_FRAME');
  await dzEnsureCrypto(swb);
  const r = await swb.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(String(p.qyid), C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: String(p.qyid), 'content-type': 'application/json', 'YZF-Requested-With': 'ajax' };
    const list = async () => {
      const x = await fetch('/api/fintax/application/dz/tax/report', { method: 'POST', headers: H, credentials: 'include', body: '{}' }).then(r => r.json()).catch(() => ({}));
      const rows = Array.isArray(x.result) ? x.result : ((x.result && x.result.rows) || []);
      return (Array.isArray(rows) ? rows : []).map(y => ({ s: String(y.sbszId), fs: Number(y.fetchStatusCode), ds: Number(y.declareStatusCode) }));
    };
    const before = await list();
    const ids = before.map(x => Number(x.s));
    const one = await fetch('/api/fintax/application/dz/tax/fetchData/oneKeyFetch', { method: 'PUT', credentials: 'include', headers: H, body: JSON.stringify({ kjnd: p.kjnd, kjqj: p.kjqj, qyId: p.qyid, sbszids: ids, xzqhid: '32' }) }).then(async x => { const t = await x.text(); try { return JSON.parse(t); } catch (e) { return { raw: t.slice(0, 100) }; } });
    await new Promise(r2 => setTimeout(r2, 8000));
    const after = await list();
    return { before: before.map(x => x.s + ':' + x.fs), one: { code: one.code, msg: String(one.message || '').slice(0, 60) }, after: after.map(x => x.s + ':' + x.fs + '/ds' + x.ds) };
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail = r;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

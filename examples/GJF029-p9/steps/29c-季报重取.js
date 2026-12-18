// 财报季报 3200020007 重取 + BS 重算（三段式：单表取数 → 重新计算 → 读行）
async page => {
  const CONFIG = { stepNo: 29, name: '财报季报重取', doOnly: true, /*__CZWL_CONFIG__*/ };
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
    const put = (path, body) => fetch('/api/fintax/application/dz/tax/fetchData' + path, { method: 'PUT', credentials: 'include', headers: H, body: JSON.stringify(body) }).then(async x => { const t = await x.text(); try { return JSON.parse(t); } catch (e) { return { raw: t.slice(0, 120) }; } });
    const body = { kjnd: p.kjnd, kjqj: p.kjqj, qyId: p.qyid, sbszId: 3200020007, initIgnore: true, qimoNeedInitIgnore: false, ignoreIfTzzjcfyOver6wFlag: false, writeBackIgnore: false, sbIgnore: false, ignoreCopyLwbc: false, ignoreSrSame: false, ztdm: p.ztdm };
    const chk = await put('/check', body);
    const f = await put('', body);
    return { chk: JSON.stringify(chk).slice(0, 160), fetch: JSON.stringify(f).slice(0, 200) };
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail.fetch = r;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

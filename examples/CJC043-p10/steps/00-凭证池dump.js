async page => {
  // CJC043-p6 / 00-凭证池dump：queryPzids 全量 id + pzList datagrid 行（id/lsh/zt/je）。
  // 用途：16a 计提前后各跑一次，id 差集 = 计提新增凭证；kZje ∈ {1293.25,554.25,369.50} = 附加 3 张（21.5 删除目标）。
  const CONFIG = { stepNo: 0, name: '00-凭证池dump', noCursor: true, doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(25000);
  const leds = () => exe.frames().filter(isLedFrame);
  let pz = leds().find(f => /\/static\/pingzheng\/html\/pzList\.html\?/.test(f.url())) || null;
  if (!pz) {
    for (const f of leds()) await f.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001028').catch(() => {});
    for (let i = 0; i < 18 && !pz; i++) { await sleep(1000); pz = leds().find(f => /\/static\/pingzheng\/html\/pzList\.html\?/.test(f.url())); }
  }
  if (!pz) throw new Error('NO_PZLIST');
  await sleep(2000);
  await dzEnsureCrypto(pz);
  const qy = await qyData();
  const d = OUT.detail;
  const ids = await pz.evaluate(async (p) => {
    const sig = v => window.CryptoJS.AES.encrypt(v, window.CryptoJS.enc.Utf8.parse('5YRSSCBW02708102'), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const r = await fetch('/api/fintax/application/dz/voucher/base/queryPzids', {
      method: 'POST', credentials: 'include',
      headers: { 'content-type': 'application/json; charset=utf-8', 'Accop-Control': sig(p.qyid), 'cq': p.qyid, 'YZF-Requested-With': 'ajax' },
      body: JSON.stringify({ ztdm: p.ztdm, kjnd: p.kjnd, kjqj: p.kjqj, kjndStart: String(p.kjnd), kjqjStart: String(Number(p.kjqj)), kjndEnd: String(p.kjnd), kjqjEnd: String(Number(p.kjqj)), page: 1, rows: 50000, yhzhId: null }),
    }).then(x => x.json());
    return Array.isArray(r.result) ? r.result.map(String) : [];
  }, { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid });
  d.pzN = ids.length;
  d.ids = ids;
  await pz.evaluate(() => { const g = window.$ && window.$('#dg'); if (g && g.length) g.datagrid('reload'); });
  await sleep(3500);
  d.rows = await pz.evaluate(() => {
    const g = window.$ && window.$('#dg');
    return g.datagrid('getRows').map(r => ({ id: String(r.kPzid), lsh: r.kLsh, zt: r.kPzzt, je: r.kZje, ly: r.kLy }));
  });
  OUT.result = 'DONE';
  return OUT;
}

async page => {
  // GJF029-p4 / 08b-销项接口复核：读销项发票池（接口权威），断言 14 张 8,188 / 245.64
  const CONFIG = { stepNo: 0, name: '销项接口复核', noCursor: true, expectTotal: 14, expectAmt: 8188, expectTax: 245.64, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  const KEY = '5YRSSCBW02708102';
  const led = await waitLedger(20000);
  const r = await led.evaluate(async ({ qyid, ztdm, key, kjqj }) => {
    if (!(window.CryptoJS && window.CryptoJS.AES)) {
      const src = await fetch('/js/crypto-js.min.js').then(x => x.text());
      (new Function(src))();
    }
    const sig = window.CryptoJS.AES.encrypt(qyid, window.CryptoJS.enc.Utf8.parse(key), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const res = await fetch('/api/fintax/application/dz/api/invoice/xs/page?kjqj=' + kjqj + '&page=1&rows=50', { credentials: 'include', headers: { 'Accop-Control': sig, cq: qyid, 'YZF-Requested-With': 'ajax' } });
    const j = await res.json();
    const rows = ((j.result || {}).rows || []);
    return { code: j.code, total: (j.result || {}).total, rows: rows.map(x => ({ fphm: x.kFphm || x.fphm, je: x.kje || x.je, se: x.kse || x.se, ghf: x.kGhfmc || x.ghfmc })) };
  }, { qyid: qy.qyid, ztdm: qy.ztdm, key: KEY, kjqj: qy.kjqj });
  OUT.detail = r;
  const amt = (r.rows || []).reduce((s, x) => s + Number(x.je || 0), 0);
  const tax = (r.rows || []).reduce((s, x) => s + Number(x.se || 0), 0);
  OUT.detail.sumAmt = Math.round(amt * 100) / 100;
  OUT.detail.sumTax = Math.round(tax * 100) / 100;
  const ok = r.total >= CONFIG.expectTotal && Math.abs(OUT.detail.sumAmt - CONFIG.expectAmt) < 0.01 && Math.abs(OUT.detail.sumTax - CONFIG.expectTax) < 0.01;
  OUT.result = ok ? 'DONE' : 'NOT_YET';
  return JSON.stringify(OUT);
}

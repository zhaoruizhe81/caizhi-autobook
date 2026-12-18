async page => {
  // GJF029-p4 / 08c2-任务轮询+池复核（不重传）
  const CONFIG = { stepNo: 0, name: '任务轮询+池复核', noCursor: true, expectTotal: 14, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  const led = await waitLedger(20000);
  await dzEnsureCrypto(led);
  const qs = 'kjnd=' + qy.kjnd + '&kjqj=' + qy.kjqj + '&qyid=' + qy.qyid + '&type=invoice_xx';
  OUT.task = await led.evaluate(async (qs) => {
    const series = [];
    let final = null;
    for (let i = 0; i < 24; i++) {
      const j = await (await fetch('/api/fintax/application/dz/file/async/queryCurrentUnConfirmTask?' + qs, { credentials: 'include' })).json();
      const t = j.result;
      if (t && t.id) {
        series.push({ id: t.id, status: t.status, msg: String(t.message || '').slice(0, 260), result: String(t.result || '').slice(0, 260) });
        if (Number(t.status) !== 1) { final = series[series.length - 1]; break; }
      } else {
        series.push({ none: true, code: j.code, msg: j.message });
        if (i > 4) { final = { noneAfter: i }; break; }
      }
      await new Promise(r => setTimeout(r, 1500));
    }
    return { series: series.slice(-8), final };
  }, qs);
  const KEY = '5YRSSCBW02708102';
  const r = await led.evaluate(async ({ qyid, key, kjqj }) => {
    const sig = window.CryptoJS.AES.encrypt(qyid, window.CryptoJS.enc.Utf8.parse(key), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const res = await fetch('/api/fintax/application/dz/api/invoice/xs/page?kjqj=' + kjqj + '&page=1&rows=50', { credentials: 'include', headers: { 'Accop-Control': sig, cq: qyid, 'YZF-Requested-With': 'ajax' } });
    const j = await res.json();
    return { code: j.code, msg: j.message, total: (j.result || {}).total, rows: (((j.result || {}).rows) || []).map(x => ({ fphm: x.kFphm || x.fphm, je: x.kje || x.je, se: x.kse || x.se })) };
  }, { qyid: qy.qyid, key: KEY, kjqj: qy.kjqj });
  OUT.pool = r;
  OUT.result = (r.total >= CONFIG.expectTotal) ? 'DONE' : 'NOT_YET';
  return JSON.stringify(OUT);
}

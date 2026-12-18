async page => {
  // 只读探针：销售成本核算完成态核验 v2（xsHszt localStorage + balance/list 出库金额）
  const CONFIG = { noCursor: true, doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  let f = leds()[0] || ledFrame();
  const qy = await qyData();
  const r = await f.evaluate(async ({ qyid, ztdm, kjnd, kjqj }) => {
    if (!(window.CryptoJS && window.CryptoJS.AES)) {
      const src = await fetch('/js/crypto-js.min.js').then(r2 => r2.text());
      (new Function(src))();
    }
    const sig = window.CryptoJS.AES.encrypt(qyid, window.CryptoJS.enc.Utf8.parse('5YRSSCBW02708102'), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const dec = (s) => { try { return JSON.parse(window.CryptoJS.AES.decrypt(s, window.CryptoJS.enc.Utf8.parse('fintaxfintaxfint'), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString(window.CryptoJS.enc.Utf8)); } catch (e) { return null; } };
    const out = { xsHszt: null, crkRows: null, balRows: null };
    try { out.xsHszt = localStorage.getItem('xsHszt'); } catch (e) {}
    try {
      const r4 = await fetch('/api/fintax/application/dz/api/stock/manage/qy/' + qyid + '/zt/' + ztdm + '/balance/list?kjnd=' + kjnd + '&kjqj=' + kjqj + '&page=1&rows=20', { credentials: 'include', headers: { 'Accop-Control': sig, cq: qyid } }).then(x => x.json());
      let d4 = r4 && r4.result;
      if (typeof d4 === 'string') d4 = dec(d4);
      out.balRows = (d4 && d4.rows ? d4.rows : (Array.isArray(d4) ? d4 : [])).map(x => ({ mc: x.kChmc || x.chmc || x.kCkmc, qcsl: x.qcsl, qcje: x.qcje, ck: x.ckje || x.ckJE || x.ckSl || null, raw: JSON.stringify(x).slice(0, 150) })).slice(0, 8);
    } catch (e) { out.balErr = e.message; }
    return out;
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  OUT.detail = r;
  OUT.result = (String(r.xsHszt) === '9' || (r.balRows && r.balRows.length)) ? 'DONE' : 'CHECK_MANUAL';
  return OUT;
}

async page => {
  // GJC018-p4 / 21f：销项出库接口绑定（GJF010/18e 完整 body：param+processTypeId:'2'）
  const CONFIG = { stepNo: 20, name: '2431-销项出库绑定-接口v2', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  const qy = await qyData();
  const led = await ledFrame();
  await dzEnsureCrypto(led);
  OUT.res = await led.evaluate(async (q) => {
    const key = window.CryptoJS.enc.Utf8.parse('5YRSSCBW02708102');
    const sig = window.CryptoJS.AES.encrypt(String(q.qyid), key, { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: String(q.qyid), 'content-type': 'application/json', 'YZF-Requested-With': 'ajax' };
    const P = (m, p, b) => fetch('/api/fintax/application/dz/api/stock' + p, { method: m, credentials: 'include', headers: H, body: b ? JSON.stringify(b) : undefined }).then(x => x.json()).catch(e => ({ code: 'ERR', message: String(e).slice(0, 60) }));
    const bal = await P('POST', '/manage/stock/balance/list', { kjnd: String(q.kjnd), kjqj: String(q.kjqj), qyid: String(q.qyid), ztdm: String(q.ztdm), pageNumber: 1, pageSize: 50 });
    const arr = ((bal.result || {}).list) || [];
    const zp = arr.find(x => (x.name || '').includes('水果'));
    if (!zp) return { err: 'NO_STOCK' };
    const stockId = String(zp.stockId || zp.id);
    const pageBody = { kjnd: String(q.kjnd), kjqj: String(q.kjqj), ztdm: String(q.ztdm), invoiceType: '001', matchType: 'INVOICE', fuzzyMatch: '', salesFlag: '', ignoreType: '', matchedStatus: '', unitMatched: '', stockFuzzyMatch: '', invoiceNumber: '', stockTypeIdList: null, pageNumber: 1, pageSize: 50 };
    const pg = await P('PUT', '/accounting/invoice/match/page', pageBody);
    const rows = ((pg.result || {}).list) || [];
    const out = [];
    for (const r of rows) {
      const exp = r.entityExpand || {};
      if (Number(exp.matchedStatus) === 1) { out.push({ fphm: r.fphm, skip: 'matched' }); continue; }
      const body = {
        kjnd: String(q.kjnd), kjqj: String(q.kjqj), ztdm: String(q.ztdm),
        param: { invoiceType: '001', matchType: 'INVOICE', fuzzyMatch: '', limitNumber: 1000, processTypeId: '2', kjnd: String(q.kjnd), kjqj: String(q.kjqj), ztdm: String(q.ztdm), salesFlag: '', ignoreType: '', matchedStatus: '', unitMatched: '', stockFuzzyMatch: '', invoiceNumber: '', invoiceFuzzyMatch: '', stockTypeIdList: null },
        selectIdList: [String(r.id)],
        expandIdList: [],
        all: false,
        processTypeId: '2',
        stockIdList: [stockId],
      };
      const m = await P('POST', '/accounting/invoice/match/batch/match', body);
      out.push({ fphm: r.fphm, code: m && m.code, msg: m && m.message ? String(m.message).slice(0, 40) : null });
      await new Promise(r2 => setTimeout(r2, 1100));
    }
    await new Promise(r2 => setTimeout(r2, 2500));
    const pg2 = await P('PUT', '/accounting/invoice/match/page', pageBody);
    const rows2 = ((pg2.result || {}).list) || [];
    const okN = rows2.filter(r => Number(((r.entityExpand || {}).matchedStatus)) === 1).length;
    return { stockId, total: rows.length, sample: out.slice(0, 4), okN, totalAfter: rows2.length };
  }, qy);
  const res = OUT.res;
  if (res.err) throw new Error(res.err);
  OUT.result = res.okN === res.totalAfter && res.totalAfter > 0 ? 'DONE' : 'PARTIAL';
  return JSON.stringify(OUT).slice(0, 2200);
}

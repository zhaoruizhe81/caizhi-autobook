async page => {
  // CJC043-py-r2 / 00-票库核查：menuGo 进项页 → queryInvoiceByFphmAndFpdm 逐票实查（UI 计数假 0 的权威判据，PITFALLS 4.5 假 COUNT_ZERO）
  const CONFIG = {
    stepNo: 0, name: '00-票库核查', noCursor: true,
    fps: ['05157061', '05157062', '05157066', '03445138'],
    fpdms: ['3700182130', '3700182130', '3700182130', '3700172130'],
    /*__CZWL_CONFIG__*/
  };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; }));
  await waitLedger(25000);
  const led = () => exe.frames().filter(isLedFrame);
  const invF = () => led().find(f => /importInvoice|invoice\/(index|income)/i.test(f.url())) || null;
  if (!invF()) {
    await menuGo({ submenu: '发票', itemId: '114001011', waitRe: /importInvoice|invoice/i, ms: 25000 });
    await sleep(4000);
  }
  const f = invF();
  if (!f) throw new Error('NO_INVOICE_FRAME urls=' + led().map(x => x.url().slice(0, 70)).join(' | '));
  await dzEnsureCrypto(f);
  const d = OUT.detail;
  d.frame = f.url().slice(0, 80);
  const qy = await qyData();
  d.rows = [];
  for (let i = 0; i < CONFIG.fps.length; i++) {
    // README 新坑 3：queryInvoiceByFphmAndFpdm 必须 URL qs 带参 + 签名头，body 传参恒 101「缺少参数：qyid」
    const qs = 'fpdm=' + CONFIG.fpdms[i] + '&fphm=' + CONFIG.fps[i] + '&jxxlx=0&ztdm=' + qy.ztdm + '&kjnd=' + qy.kjnd + '&kjqj=' + qy.kjqj + '&qyid=' + qy.qyid;
    const r = await dzCall('/invoice/queryInvoiceByFphmAndFpdm?' + qs, {}, f).catch(e => ({ err: String(e).slice(0, 90) }));
    const rows = (r && r.result && (r.result.rows || r.result.list || r.result.data)) || (Array.isArray(r && r.result) ? r.result : []);
    const first = rows[0] || null;
    d.rows.push({ fphm: CONFIG.fps[i], code: r && r.code, n: rows.length, brief: first ? { dkzt: first.dkzt, je: first.jehj, se: first.sehj } : String((r && r.message) || '').slice(0, 50) });
  }
  const got = d.rows.filter(x => x.n > 0).length;
  if (got !== CONFIG.fps.length) throw new Error('FP_POOL_MISS ' + got + '/' + CONFIG.fps.length + ' ' + JSON.stringify(d.rows));
  OUT.result = 'DONE';
  return OUT;
}

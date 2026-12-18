async page => {
  // GJF029-p4 / 22h：新增存货「水果罐头」（类别=库存商品，单位=个，科目=1405）
  const CONFIG = { stepNo: 20, name: '2432-新增存货水果罐头', doOnly: true, names: ['水果罐头'], unit: '个', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(20000);
  const leds = () => exe.frames().filter(isLedFrame);
  const f = leds().find(x => /\/vt\/stock\/(sccbhsCtsc|xscbhs|costAccounting)\?/.test(x.url()));
  if (!f) throw new Error('NO_STOCK_FRAME');
  const qy = await qyData();
  await dzEnsureCrypto(f);
  const r = await f.evaluate(async (p) => {
    const C = window.CryptoJS;
    const H = { 'Accop-Control': C.AES.encrypt(p.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString(), cq: p.qyid, 'YZF-Requested-With': 'ajax', Authorization: 'bearer ' + (window.token || '') };
    const P = '/api/fintax/application/dz';
    const chlb = await fetch(P + '/api/stock/manage/qy/' + p.qyid + '/zt/' + p.ztdm + '/chlb?chlbmc=&kjnd=' + p.kjnd, { headers: H, credentials: 'include' }).then(x => x.json());
    const flat = [];
    const walk = (nodes) => { for (const n of (Array.isArray(nodes) ? nodes : [])) { flat.push({ id: n.kChlbid || n.id, nm: n.kChlbmc || n.chlbmc || n.name, pid: n.kSjchlbid || n.pid || null }); walk(n.children || n.childList || n.kChildList); } };
    walk((chlb.result && (chlb.result.rows || chlb.result.row)) || chlb.data || []);
    const km = await fetch(P + '/api/stock/cost/selectLastlevelKmForCh', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, H), credentials: 'include', body: JSON.stringify({ kjnd: p.kjnd, kjqj: p.kjqj, ztdm: p.ztdm }) }).then(x => x.json());
    const kmList = km.result || [];
    const km1405 = kmList.find(k => k.kmbm === '1405') || kmList.find(k => (k.kmbm || '').startsWith('1405'));
    const saved = [];
    for (const nm of p.names) {
      const chk = await fetch(P + '/api/stock/manage/qy/' + p.qyid + '/zt/' + p.ztdm + '/chExist?chmc=' + encodeURIComponent(nm) + '&kjnd=' + p.kjnd + '&kjqj=' + p.kjqj, { headers: H, credentials: 'include' }).then(x => x.json()).catch(() => null);
      if (chk && chk.result && (chk.result.exist || chk.result === true)) { saved.push({ nm, already: true }); continue; }
      const body = { stockTypeId: null, salesFlag: 0, subjectId: km1405 ? String(km1405.id) : null, unit: p.unit, unitId: null, name: nm, stockId: null, code: null, status: 1, model: null, stockUnitList: [], kjnd: p.kjnd, kjqj: p.kjqj, ztdm: p.ztdm };
      const kc = flat.find(x => (x.nm || '').includes('库存商品'));
      body.stockTypeId = kc ? kc.id : (flat[0] ? flat[0].id : null);
      const sv = await fetch(P + '/api/stock/manage/stock', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, H), credentials: 'include', body: JSON.stringify(body) }).then(x => x.json());
      saved.push({ nm, code: sv.code, msg: sv.message, typeId: body.stockTypeId, subjectId: body.subjectId, chid: sv.result && (sv.result.kChid || sv.result.id || sv.result.stockId) });
    }
    return { chlbCode: chlb.code, flatN: flat.length, flatSample: flat.slice(0, 8), km1405: km1405 ? String(km1405.id) : null, kmSample: kmList.slice(0, 6).map(k => k.kmbm + ' ' + (k.kmmc || '').slice(0, 12)), saved };
  }, { qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, names: CONFIG.names, unit: CONFIG.unit }).catch(e => ({ err: String(e).slice(0, 250) }));
  if (r.err) throw new Error('API_ERR ' + r.err);
  OUT.detail = { chlbCode: r.chlbCode, flatN: r.flatN, flatSample: r.flatSample, km1405: r.km1405, kmSample: r.kmSample, saved: r.saved };
  const fails = (r.saved || []).filter(x => x.code && x.code !== '0' && !x.already);
  if (fails.length) throw new Error('SAVE_FAIL ' + JSON.stringify(fails));
  OUT.result = 'DONE';
  return OUT;
}

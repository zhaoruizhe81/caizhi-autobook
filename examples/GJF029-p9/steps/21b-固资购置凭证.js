async page => {
  // GJC028-p4 / 21b：手工补工作台购置凭证（2512 force 票未入池，GJF011 教训=立即补）
  // 建应付户山东会展经贸（2202 段 99/99 已满 → 挂 2241 下 224106，与 C软件公司同款层级残差）+ 借1601/贷2241户 13,560 单轮原子 + 哨兵读回
  const CONFIG = { stepNo: 0, name: '21b-固资购置手工凭证', noCursor: true, targetPeriod: '3',
    seller: '华腾商贸有限公司', je: 13560.00, sentinel: '购工作台', wlParent: '2241', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(25000);
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; }));
  const qy = await qyData();
  if (Number(qy.kjqj) !== Number(CONFIG.targetPeriod)) throw new Error('PERIOD_MISMATCH ' + JSON.stringify(qy));
  const led = await ledFrame();

  const pullPool = async () => {
    const r = await dzCall('/account/ztkm/selectLastlevelKmForPz', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj }, led);
    return Array.isArray(r) ? r : (r.result || []);
  };
  let pool = await pullPool();
  const byNm = nm => pool.find(k => (k.kmmc || '').trim() === nm);
  const idOfCode = code => {
    const hit = pool.find(k => String(k.kmbm || '') === code);
    if (!hit) throw new Error('KM_NOT_IN_POOL ' + code);
    return String(hit.id || hit.saveDzid);
  };
  // 应付户不在池则建（挂 2241，下级宽度按池内现有子编码自适应：2241 段是 3 位尾数 2241001 系）
  let sellerId = null;
  const sellerKm = byNm(CONFIG.seller);
  if (sellerKm) {
    sellerId = String(sellerKm.id || sellerKm.saveDzid);
    OUT.detail.seller = 'EXIST ' + sellerKm.kmbm;
  } else {
    const subs = pool.map(k => String(k.kmbm || '')).filter(b => b.startsWith(CONFIG.wlParent) && b.length > CONFIG.wlParent.length);
    const minLen = subs.length ? Math.min(...subs.map(b => b.length)) : CONFIG.wlParent.length + 3;
    const sameLen = subs.filter(b => b.length === minLen);
    const maxS = sameLen.reduce((a, b) => Math.max(a, Number(b.slice(CONFIG.wlParent.length))), 0);
    const nbm = CONFIG.wlParent + String(maxS + 1).padStart(minLen - CONFIG.wlParent.length, '0');
    const save = await dzCall('/account/ztkm/saveZtkm', { sjkmbm: CONFIG.wlParent, kmbm: nbm, kmmc: CONFIG.seller, kmfx: 1, kmlx: '1', sffzhs: 0, qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj }, led);
    OUT.detail.saveSeller = nbm + ' code=' + String(save.code) + ' ' + (save.message || '');
    if (String(save.code) !== '0' && !/重复|已存在/.test(String(save.message || ''))) throw new Error('SAVE_SELLER_FAIL ' + JSON.stringify(save).slice(0, 150));
    for (let i = 0; i < 20; i++) {
      await sleep(3000);
      pool = await pullPool();
      const hit = byNm(CONFIG.seller);
      if (hit) { sellerId = String(hit.id || hit.saveDzid); OUT.detail.seller = 'CREATED ' + hit.kmbm; break; }
    }
    if (!sellerId) throw new Error('SELLER_NOT_IN_POOL_AFTER_WAIT');
  }
  const gdzcId = idOfCode('1601');
  OUT.detail.kmIds = { gdzc: gdzcId, seller: sellerId };

  await menuGo({ itemId: '114001028', waitRe: /pzList|pingzheng/, ms: 25000 }).catch(() => {});
  await sleep(3500);
  const leds = () => exe.frames().filter(isLedFrame);
  const pf = leds().filter(x => /pingzheng\/html\/pzList\.html/.test(x.url())).pop() || leds().find(x => /pzList/.test(x.url()));
  if (!pf) throw new Error('NO_PZLIST_FRAME');
  let rows = null;
  for (let i = 0; i < 5 && (!rows || !rows.length); i++) {
    rows = await pf.evaluate(() => {
      try {
        const dg = window.jQuery && window.jQuery('#dg');
        if (!dg || !dg.length) return null;
        const d = dg.datagrid('getData');
        return (d.rows || []).map(r => ({ id: r.kPzid, lsh: r.kLsh, zy: (r.pzmxList || [])[0] ? r.pzmxList[0].kZy : '', je: r.kZje }));
      } catch (e) { return null; }
    });
    if (!rows || !rows.length) { await pf.evaluate(() => { const dg = window.jQuery('#dg'); if (dg && dg.length) dg.datagrid('reload'); }).catch(() => {}); await sleep(4000); }
  }
  if (!rows) throw new Error('DG_NOT_READABLE');
  OUT.detail.beforeN = rows.length;
  const dup = rows.filter(r => (r.zy || '').includes(CONFIG.sentinel));
  if (dup.length) { OUT.result = 'ALREADY'; OUT.detail.dup = dup; return OUT; }
  const maxLsh = rows.reduce((a, r) => Math.max(a, Number(r.lsh) || 0), 0);
  const lsh = maxLsh + 1;
  OUT.detail.lsh = lsh;

  const d2 = n => Number(n.toFixed(2));
  const add = await led.evaluate(async (p) => {
    const r = await fetch('/api/fintax/application/dz/voucher/base/add', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'YZF-Requested-With': 'ajax' },
      body: JSON.stringify(p.body),
    });
    return await r.json();
  }, { body: {
    ztdm: qy.ztdm, kjnd: Number(qy.kjnd), kjqj: Number(qy.kjqj), pzz: 1,
    lsh, fjs: 0, zzrq: '2023-03-31',
    addPzxVOS: [
      { row: 1, zy: '购工作台（华腾商贸有限公司）价税合计', kmId: gdzcId, jf: d2(CONFIG.je), df: 0 },
      { row: 2, zy: '华腾商贸有限公司 工作台挂账', kmId: sellerId, jf: 0, df: d2(CONFIG.je) },
    ],
  } });
  OUT.detail.add = { code: add.code, msg: (add.message || '').slice(0, 80) };
  if (String(add.code) !== '0') throw new Error('VOUCHER_ADD_FAIL ' + JSON.stringify(add).slice(0, 200));

  await pf.evaluate(() => { const dg = window.jQuery('#dg'); if (dg && dg.length) dg.datagrid('reload'); }).catch(() => {});
  await sleep(4500);
  const rows2 = await pf.evaluate(() => {
    try {
      const dg = window.jQuery && window.jQuery('#dg');
      if (!dg || !dg.length) return null;
      const d = dg.datagrid('getData');
      return (d.rows || []).map(r => ({ id: r.kPzid, lsh: r.kLsh, zy: (r.pzmxList || [])[0] ? r.pzmxList[0].kZy : '', je: r.kZje }));
    } catch (e) { return null; }
  });
  const hit = (rows2 || []).find(r => (r.zy || '').includes(CONFIG.sentinel));
  OUT.detail.afterN = rows2 ? rows2.length : null;
  OUT.detail.hit = hit || null;
  if (!hit) throw new Error('READBACK_MISS');
  OUT.result = 'DONE';
  return OUT;
}

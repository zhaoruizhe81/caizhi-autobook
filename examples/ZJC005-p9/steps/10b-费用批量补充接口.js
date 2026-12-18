async page => {
  const CONFIG = { /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(25000);
  // qyData() 沿 parent 链取值比对，避免 frame 漂移时 ledFrame() 误抛 NO_QYDATA（PITFALLS 4.5·17）
  const qy0 = await qyData();
  if (Number(qy0.kjqj) !== Number(CONFIG.targetPeriod)) throw new Error('PERIOD_MISMATCH ' + qy0.kjqj);
  const qy = await qyData();

  // 0) 费用列表（接口，带分页参数）
  const listRes = await dzCall('/invoice/cost/getCostList', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, pageNum: 1, pageSize: 50, qyid: qy.qyid });
  const rows = [];
  if (listRes && String(listRes.code) === '0' && listRes.result) for (const c of (listRes.result.costVOList || [])) for (const d of (c.costDetailVOList || [])) rows.push(d);
  if (!rows.length) throw new Error('NO_COST_LIST ' + JSON.stringify(listRes).slice(0, 200));
  OUT.detail.rows = rows.map(d => ({ rmk: d.remark, dwmc: d.dwmc || d.wlqymc || '', wl: d.wldwKmqc || null, dwId: d.dwmcKmDzId || null, ctId: d.costTypeKmDzId || null, ctNm: d.costTypeName || null, id: d.costDetailId, costId: d.costId }));

  // 已补充的不动
  const need = rows.filter(d => !(d.costTypeKmDzId || d.costTypeName) || ((d.dwmc || d.wlqymc) && !(d.wldwKmqc || d.dwmcKmDzId)));
  OUT.detail.needN = need.length;
  if (!need.length) { OUT.result = 'DONE'; OUT.detail.already = true; return OUT; }

  // 会计科目页 frame（Subject.change 启用降级路径用），没有就打开
  const ensureSubjectFrame = async () => {
    const leds = () => exe.frames().filter(isLedFrame);
    const find = async () => {
      for (const f of leds()) {
        if (!/\/static\/subject\/settings\.html/.test(f.url())) continue;
        if (await f.evaluate(() => !!(window.Api && window.Subject)).catch(() => false)) return f;
      }
      return null;
    };
    let ef = await find();
    if (!ef) {
      for (const f of leds()) { await f.evaluate(() => { const el = document.getElementById('114001042'); if (el) el.click(); }).catch(() => {}); }
      for (let i = 0; i < 15 && !ef; i++) { await sleep(1500); ef = await find(); }
    }
    if (!ef) throw new Error('SUBJECT_FRAME_NOT_FOUND');
    return ef;
  };

  // 1) 科目池
  const poolRes = await dzCall('/account/ztkm/selectLastlevelKmForPz', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
  const pool = Array.isArray(poolRes) ? poolRes : (poolRes.result || poolRes.rows || []);
  const byNm = nm => pool.find(k => (k.kmmc || '').trim() === nm || (k.kmmc || '').trim() === nm.split('_')[1]);
  const idOf = k => String(k.id || k.saveDzid);

  // 2) 建缺失的费用科目（父级：管理费用 5602）；重复报错 = 已建过，容忍
  // 编码本地自增：pool 在循环内不刷新，同轮多科目会推导出同一编码互相撞号
  const wantCt = { '快递费': '管理费用_快递费', '差旅费': '管理费用_差旅费', '办公费': '管理费用_办公费' };
  const created = [];
  let nextSub = 0;
  for (const d of need) {
    const rmk = (d.remark || '').trim();
    const nm = wantCt[rmk];
    if (!nm) throw new Error('NO_CT_MAP ' + rmk);
    if (byNm(nm)) continue;
    if (!nextSub) {
      const subs = pool.map(k => String(k.kmbm || k.kKmbm || '')).filter(b => b.length === 6 && b.startsWith('5602'));
      nextSub = subs.reduce((a, b) => Math.max(a, Number(b.slice(4))), 0) + 1;
    }
    const nbm = '5602' + String(nextSub).padStart(2, '0');
    nextSub++;
    const save = await dzCall('/account/ztkm/saveZtkm', { sjkmbm: '5602', kmbm: nbm, kmmc: nm.split('_')[1], kmfx: 1, kmlx: '1', sffzhs: 0, qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
    const sCode = String(save.code);
    OUT.detail['save_' + nm] = nbm + ' code=' + sCode;
    if (sCode !== '0' && !/重复/.test(String(save.message))) throw new Error('SAVEZTKM_FAIL ' + nm + ' ' + JSON.stringify(save).slice(0, 150));
    if (sCode === '0') created.push(nm + '=' + nbm);
  }
  OUT.detail.created = created;
  if (created.length) await sleep(2500);

  // 3) 停用科目启用：getAllZtkm 找目标科目，kKmzt=0 的调 enableZtkm（接口），失败降级 Subject.change
  // 密文响应手动解（selectAllZtkm 返回密文，dzCall 不解密）
  const dzDec = async (r) => {
    if (r && r.result && typeof r.result === 'string' && /^[A-Za-z0-9+/=\s]{40,}$/.test(r.result)) {
      const t = ledFrame();
      const s = await t.evaluate(k => {
        const C = window.CryptoJS;
        return C.AES.decrypt(k, C.enc.Utf8.parse('fintaxfintaxfint'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString(C.enc.Utf8);
      }, r.result);
      try { r.result = JSON.parse(s); } catch (e) { r.result = s; }
    }
    return r;
  };
  // 启用段：科目状态权威判据 = 池（selectLastlevelKmForPz 只含启用末级）。
  // getAllZtkm 数据源不含 saveZtkm 新建的科目（实测 113 条无新科目），不再作为判据。
  // 4) 统一刷新池，缺哪个短名才需要启用（池缓存有延迟：轮询等待，最多 60 秒）
  const needNames = need.map(d => (d.remark || '').trim()).filter(rmk => wantCt[rmk]);
  let km5602Now = [];
  for (let i = 0; i < 12; i++) {
    const pAll = await dzCall('/account/ztkm/selectLastlevelKmForPz', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
    const p2 = Array.isArray(pAll) ? pAll : (pAll.result || pAll.rows || []);
    pool.length = 0; pool.push(...p2);
    km5602Now = pool.filter(k => /^5602/.test(String(k.kmbm || k.kKmbm || ''))).map(k => (k.kmbm || k.kKmbm) + ' ' + k.kmmc);
    const missing = needNames.filter(rmk => !pool.find(k => (k.kmmc || '').trim() === rmk));
    OUT.detail['poll' + i] = missing.join(',') || 'ALL_IN_POOL';
    if (!missing.length) break;
    await sleep(5000);
  }
  OUT.detail.km5602 = km5602Now;
  const missingInPool = needNames.filter(rmk => !pool.find(k => (k.kmmc || '').trim() === rmk));
  if (missingInPool.length) throw new Error('ZTKM_NOT_IN_POOL ' + missingInPool.join(',') + ' pool5602=' + JSON.stringify(OUT.detail.km5602));

  // 3) 组装提交
  const details = [];
  for (const d of need) {
    const rmk = (d.remark || '').trim();
    const ctK = byNm(wantCt[rmk]) || pool.find(k => (k.kmmc || '').trim() === rmk);
    if (!ctK) throw new Error('CT_STILL_MISSING ' + rmk);
    const dwmc = d.dwmc || d.wlqymc || '';
    let dwId = d.dwmcKmDzId || null;
    if (dwmc && !(d.wldwKmqc || dwId)) {
      // 往来科目：单位名匹配科目名（如 220202 银河物业公司）；缺失先 saveZtkm 预建（应付账款 2202 下级）
      const shortNm = dwmc.replace(/公司$/, '');
      let dwK = pool.find(k => (k.kmmc || '').includes(shortNm)) || pool.find(k => (k.kmmc || '').includes(dwmc));
      if (!dwK) {
        const p2202 = pool.map(k => String(k.kmbm || k.kKmbm || '')).filter(b => b.length === 6 && b.startsWith('2202'));
        const nbm2 = '2202' + String(p2202.reduce((a, b) => Math.max(a, Number(b.slice(4))), 0) + 1).padStart(2, '0');
        const sv = await dzCall('/account/ztkm/saveZtkm', { sjkmbm: '2202', kmbm: nbm2, kmmc: shortNm, kmfx: 1, kmlx: '1', sffzhs: 0, qyid: qy.qyid, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
        OUT.detail['save_wl_' + shortNm] = nbm2 + ' code=' + String(sv.code);
        if (String(sv.code) !== '0' && !/重复/.test(String(sv.message))) throw new Error('SAVE_WL_FAIL ' + shortNm + ' ' + JSON.stringify(sv).slice(0, 150));
        for (let i = 0; i < 12; i++) {
          await sleep(5000);
          const pAllW = await dzCall('/account/ztkm/selectLastlevelKmForPz', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
          const p2w = Array.isArray(pAllW) ? pAllW : (pAllW.result || pAllW.rows || []);
          pool.length = 0; pool.push(...p2w);
          dwK = pool.find(k => (k.kmmc || '').includes(shortNm)) || pool.find(k => (k.kmmc || '').includes(dwmc));
          if (dwK) break;
        }
        if (!dwK) throw new Error('WL_KM_POOL_TIMEOUT ' + shortNm);
      }
      dwId = idOf(dwK);
    }
    details.push({ costDetailId: d.costDetailId, costId: d.costId, costDate: d.costDate, ywsjId: d.ywsjId, dwmcKmDzId: dwId, costTypeKmDzId: idOf(ctK) });
  }
  OUT.detail.submitN = details.length;
  const save = await dzCall('/invoice/cost/saveCostSupplyComplete', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid, costDetailList: details, sfldz: true });
  OUT.detail.save = JSON.stringify(save).slice(0, 200);
  if (String(save.code) !== '0') throw new Error('SAVE_FAIL ' + JSON.stringify(save).slice(0, 200));

  // 4) 回读断言
  const chk = await dzCall('/invoice/cost/getCostList', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, pageNum: 1, pageSize: 50, qyid: qy.qyid });
  const rows2 = [];
  if (chk && String(chk.code) === '0' && chk.result) for (const c of (chk.result.costVOList || [])) for (const d of (c.costDetailVOList || [])) rows2.push(d);
  const bad = rows2.filter(d => !(d.costTypeKmDzId || d.costTypeName) || ((d.dwmc || d.wlqymc) && !(d.wldwKmqc || d.dwmcKmDzId)));
  OUT.detail.pendingAfter = bad.length;
  if (bad.length) throw new Error('FY_SUPPLY_INCOMPLETE ' + JSON.stringify(bad).slice(0, 300));
  OUT.result = 'DONE';
  return OUT;
}

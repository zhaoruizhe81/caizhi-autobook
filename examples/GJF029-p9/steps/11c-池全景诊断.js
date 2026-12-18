async page => {
  // GJF029-p4 / 11c-池全景诊断：getAllZtkm 全量（含停用）+ selectLastlevelKmForPz 对照
  const CONFIG = { stepNo: 0, name: '池全景诊断', noCursor: true,
    want: ['刻章费', '通讯费', '快递费', '绿植费', '会议展览费', '维修费', '业务招待费', 'C园艺公司', 'B修理公司', 'D广告公司', 'B餐饮公司'],
    /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  let ef = null;
  const leds = () => exe.frames().filter(isLedFrame);
  for (const f of leds()) {
    if (await f.evaluate(() => !!(window.Api && window.Api.ztkmMangerController)).catch(() => false)) { ef = f; break; }
  }
  if (!ef) throw new Error('EASYUI_FRAME_NOT_FOUND');
  const all = await ef.evaluate(async (a) => {
    const r = await window.Api.ztkmMangerController.getAllZtkm_POST({ ztdm: a.ztdm, kjnd: a.kjnd, kjqj: a.kjqj, qyid: a.qyid, sjly: 3, yzfSYSPer: 56 });
    return (r.result && r.result.ztkmList) || [];
  }, { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid });
  OUT.total = all.length;
  OUT.hits = all.filter(k => CONFIG.want.some(n => (k.kKmmc || '').trim() === n))
    .map(k => ({ bm: String(k.kKmbm), nm: String(k.kKmmc || '').trim(), zt: String(k.kKmzt), cj: k.kmcj, sj: k.sjkmbm || null }));
  // 5602 与 2202 段现有叶子
  OUT.seg5602 = all.filter(k => /^5602/.test(String(k.kKmbm))).map(k => String(k.kKmbm) + ' ' + String(k.kKmmc || '').trim() + ' zt' + k.kKmzt);
  OUT.seg2202tail = all.filter(k => /^2202/.test(String(k.kKmbm))).map(k => String(k.kKmbm)).sort();
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

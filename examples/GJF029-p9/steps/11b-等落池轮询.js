async page => {
  // GJF029-p4 / 11b-等落池轮询：每 30s 拉 selectLastlevelKmForPz，直到目标科目全落池（最多 25 分钟）
  const CONFIG = { stepNo: 0, name: '等落池轮询', noCursor: true,
    want: ['刻章费', '通讯费', '快递费', '绿植费', '会议展览费', 'C园艺公司', 'D广告公司', 'B餐饮公司'],
    /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  const led = await waitLedger(20000);
  await dzEnsureCrypto(led);
  const pull = async () => {
    const r = await dzCall('/account/ztkm/selectLastlevelKmForPz', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj });
    return Array.isArray(r) ? r : (r.result || r.rows || []);
  };
  const have = new Set();
  let rounds = 0;
  for (let i = 0; i < 50; i++) {
    rounds = i + 1;
    const pool = await pull();
    have.clear();
    for (const k of pool) have.add((k.kmmc || '').trim());
    const missing = CONFIG.want.filter(n => !have.has(n));
    OUT['r' + rounds] = missing.length ? missing.join(',') : 'ALL_IN';
    if (!missing.length) break;
    await sleep(30000);
  }
  const missing = CONFIG.want.filter(n => !have.has(n));
  OUT.missing = missing;
  OUT.rounds = rounds;
  OUT.result = missing.length ? 'STILL_MISSING' : 'DONE';
  return JSON.stringify(OUT);
}

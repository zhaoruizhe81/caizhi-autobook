// 税表状态只读 + 3200020007 单表重取（dzCall /tax/report 权威口径）
async page => {
  const CONFIG = { stepNo: 0, name: 'tax-report-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const qy = await qyData();
  const led = ledFrame();
  await dzEnsureCrypto(led);
  const list = async () => {
    const rep = await dzCall('/tax/report', {}, led);
    const rows = Array.isArray(rep && rep.result) ? rep.result : ((rep && rep.result && rep.result.rows) || []);
    return rows.map(x => ({ s: String(x.sbszId), fs: Number(x.fetchStatusCode), ds: Number(x.declareStatusCode), name: String(x.sbszName || '').slice(0, 12) }));
  };
  const before = await list();
  OUT.detail.before = before.map(x => x.s + ':' + x.name + ':fs' + x.fs + '/ds' + x.ds);
  // 3200020007 单表重取
  for (const tid of []) {
    const target = before.find(x => x.s === String(tid));
    if (!target || target.fs === 2 || target.fs === 30) continue;
    const body = { kjnd: qy.kjnd, kjqj: qy.kjqj, qyId: qy.qyid, sbszId: tid, initIgnore: true, qimoNeedInitIgnore: false, ignoreIfTzzjcfyOver6wFlag: false, writeBackIgnore: false, sbIgnore: false, ignoreCopyLwbc: false, ignoreSrSame: false, ztdm: qy.ztdm };
    const chk = await dzCall('/tax/fetchData/check', body, led);
    await sleep(1500);
    const f = await dzCall('/tax/fetchData', body, led);
    OUT.detail['chk' + tid] = { code: chk.code, msg: String(chk.message || '').slice(0, 50) };
    OUT.detail['fetch' + tid] = { code: f.code, msg: String(f.message || '').slice(0, 80), success: f.result && f.result.success, ml: JSON.stringify((f.result || {}).messageList || []).slice(0, 200) };
    await sleep(6000);
  }
  OUT.detail.after = (await list()).map(x => x.s + ':fs' + x.fs);
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2500);
}

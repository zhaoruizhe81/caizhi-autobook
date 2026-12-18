// 只读探针：queryPzids 原始返回 dump + 逐张凭证分录全景（定位单边/不平凭证）
async page => {
  const CONFIG = { stepNo: 0, name: 'pz-panorama', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const led = ledFrame();
  const qy = await qyData();
  await dzEnsureCrypto(led);
  const raw = await led.evaluate(async (p) => {
    const v = await fetch('/api/fintax/application/dz/voucher/base/queryPzids', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'YZF-Requested-With': 'ajax' },
      credentials: 'include',
      body: JSON.stringify({ ztdm: p.ztdm, kjnd: '2023', kjqj: '03', kjndStart: '2023', kjqjStart: '3', kjndEnd: '2023', kjqjEnd: '3', page: 1, rows: 50000, yhzhId: null }),
    }).then(x => x.json());
    return v;
  }, { ztdm: qy.ztdm });
  const ids = Array.isArray(raw.result) ? raw.result : [];
  OUT.detail.pzidType = Array.isArray(raw.result) ? (typeof raw.result[0] === 'object' ? 'object' : 'string') : String(typeof raw.result);
  const idList = ids.map(x => typeof x === 'object' ? String(x.kPzid || x.id || x) : String(x));
  // 逐张分录（queryMxzKm/明细通道尝试 + pzList UI 池兜底）
  const rows = [];
  for (const id of idList) {
    const det = await dzCall('/voucher/base/queryPzmx', { pzid: id, ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid }).catch(e => ({ err: String(e).slice(0, 40) }));
    rows.push({ id: id.slice(-6), det: JSON.stringify(det).slice(0, 260) });
  }
  OUT.detail.rows = rows;
  OUT.detail.rawSample = JSON.stringify(ids[0]).slice(0, 200);
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3600);
}

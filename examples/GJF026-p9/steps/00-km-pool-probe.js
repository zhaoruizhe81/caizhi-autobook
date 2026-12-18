// 只读探针：拉 getAllZtkm 全池，打印编码/名称/启用态，对照 GJF026 附件 22 行名单。
async page => {
  const CONFIG = { stepNo: 0, name: 'km-pool-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  let exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const leds = () => exe.frames().filter(isLedFrame);
  await menuGo({ itemId: '114001042', waitRe: /subject\/settings/ });
  let ef = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 20000 && !ef) {
    for (const f of leds()) {
      if (await f.evaluate(() => !!(window.Api && window.Api.ztkmMangerController)).catch(() => false)) { ef = f; break; }
    }
    if (!ef) await sleep(800);
  }
  if (!ef) throw new Error('EASYUI_FRAME_NOT_FOUND');
  const qy = await qyData();
  const list = await ef.evaluate(async (a) => {
    const r = await window.Api.ztkmMangerController.getAllZtkm_POST({ ztdm: a.ztdm, kjnd: a.kjnd, kjqj: a.kjqj, qyid: a.qyid, sjly: 3, yzfSYSPer: 56 });
    return (r.result && r.result.ztkmList) || [];
  }, { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid });
  const rows = list.map(k => ({ bm: String(k.kKmbm), nm: (k.kKmmc || '').trim(), zt: String(k.kKmzt), fxdm: String(k.kKmfx || '') }));
  OUT.detail = { pool: rows.length, rows };
  OUT.result = 'DONE';
  return OUT;
}

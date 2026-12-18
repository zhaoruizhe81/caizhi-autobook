async page => {
  // CJC043-p6 / 20b-只审清单凭证（破解纪律版）：只审 cfg.ids 里的凭证（快照 A 的 lsh1-4 清单凭证），
  // 计提 5 张（lsh5-9，含附加 3 张删除目标）绝不 audit——保持未审态是 21.5 删除前提（py-r4 全审教训）。
  // 判据：audit status:2 对清单凭证 code0=审核成功 / 101「已审核」=服务端已审（r3 形态）。
  const CONFIG = {
    stepNo: 20, name: '3555b-只审清单凭证(破解纪律版)', doOnly: true,
    ids: [],   // 4 张清单凭证 id（快照 A 实读显传）
    skipIds: ['1XX****XXXX19198465', '1XX****XXXX19198469', '1XX****XXXX19198473', '1XX****XXXX19198477', '1XX****XXXX19198481'], // 计提 5 张（禁审）
    /*__CZWL_CONFIG__*/
  };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(15000);
  const led = ledFrame();
  if (!led) throw new Error('NO_LED');
  await ACT.assertPeriod(led, CONFIG.targetPeriod, '20b-p6');
  await dzEnsureCrypto(led);
  const qy = await qyData();
  const d = OUT.detail;
  const auditIds = (CONFIG.ids || []).map(String).filter(id => !(CONFIG.skipIds || []).map(String).includes(id));
  if (!auditIds.length || auditIds.length !== 4) throw new Error('IDS_CFG_REQUIRED：cfg.ids 必须显传 4 张清单凭证 id（快照 A）');
  d.steps = [];
  let ok = 0;
  for (const id of auditIds) {
    const a = await dzCall('/voucher/advance/audit', { id: String(id), ztdm: String(qy.ztdm), kjnd: String(qy.kjnd), kjqj: String(qy.kjqj), status: 2 }, led);
    const good = a && (a.code === '0' || (a.code === '101' && /已审核/.test(a.message || '')));
    d.steps.push({ id: id.slice(-4), code: a && a.code, msg: String((a && a.message) || '').slice(0, 30), good });
    if (good) ok++;
    await sleep(800);
  }
  d.auditOk = ok + '/' + auditIds.length;
  if (ok !== auditIds.length) throw new Error('AUDIT_FAIL ' + d.auditOk);
  d.verdict = 'LIST_ONLY_AUDITED（计提 5 张未触碰）';
  OUT.result = 'DONE';
  const n = await cursorNext();
  OUT.next = { code: n.code, sort: n.result && n.result.sort };
  return OUT;
}

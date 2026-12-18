async page => {
  // CJC043-p6 / 00-读企所税pay（只读探针）：读 3200020003 的 pay 与行内全部字段，验证 ×5% 公式
  // 公式（2026-12-16 破解定案）：pay = 取数时点账面利润总额 × 5%
  //   13,011.23 = 260,224.63×5%（无附加：收入284,231.03−工资24,000−手续费6.40）
  //   12,900.38 = 258,007.63×5%（含附加：再−城建1,293.25−教育554.25−地方教育369.50）
  // 不取数、不写、不推游标；比值偏离 0.05 即账面结构与 CJC043 基线不符。
  const CONFIG = {
    stepNo: 0, name: '00-读企所税pay', noCursor: true, doOnly: true,
    sbszId: '3200020003',
    baseNoFj: 260224.63,   // 无附加基数
    baseFj: 258007.63,     // 含附加基数
    /*__CZWL_CONFIG__*/
  };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(15000);
  const led = ledFrame();
  if (!led) throw new Error('NO_LED');
  await ACT.assertPeriod(led, CONFIG.targetPeriod, '00-pay');
  await dzEnsureCrypto(led);
  const qy = await qyData();
  const d = OUT.detail;
  const rep = await dzCall('/tax/report', {}, led);
  const rows = Array.isArray(rep && rep.result) ? rep.result : [];
  d.taxRows = rows.map(r => ({ id: r.sbszId, fs: r.fetchStatusCode, pay: r.paymentMoney }));
  const row = rows.find(r => String(r.sbszId) === CONFIG.sbszId);
  if (!row) throw new Error('NO_QYSJ_ROW ' + CONFIG.sbszId);
  d.rowFull = row;
  const pay = Number(row.paymentMoney == null ? 0 : row.paymentMoney);
  d.pay = pay;
  d.fs = row.fetchStatusCode;
  const rNoFj = Math.round((pay / CONFIG.baseNoFj) * 10000) / 10000;
  const rFj = Math.round((pay / CONFIG.baseFj) * 10000) / 10000;
  d.ratioNoFj = rNoFj;
  d.ratioFj = rFj;
  if (Math.abs(pay - CONFIG.baseNoFj * 0.05) <= 0.01) {
    d.verdict = 'CLEAN pay=' + pay + ' ≈ 无附加基数×5%（比值' + rNoFj + '）——附加已删/未计提态，可申报';
  } else if (Math.abs(pay - CONFIG.baseFj * 0.05) <= 0.01) {
    d.verdict = 'ATTACH_IN_BOOKS pay=' + pay + ' ≈ 含附加基数×5%（比值' + rFj + '）——附加在账，跑 21.5 删 3 张附加计提后重取';
  } else {
    d.verdict = 'OFF_FORMULA pay=' + pay + ' ≠ 两基数×5%（比值 ' + rNoFj + '/' + rFj + '）——账面结构与 CJC043 基线不符，人工核对利润表与凭证池';
  }
  OUT.result = 'DONE';
  return OUT;
}

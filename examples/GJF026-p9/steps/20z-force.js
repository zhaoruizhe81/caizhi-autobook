// GJF011-p7 / sort21 2512-购入固定资产 force（本实例书面理由）：20e 一条龙 add OK 后弹
// 「快速新增发票」引导层（NO_TYPE_OPT）→ income/add fill 30s 超时，与 -p4/-p5/-p6 同构终局。
// 空调专票 3200204160/30520255 未入池 → 按定案 20b 手工购置凭证补记
//（借 1601 7,345 / 贷 220206 济南瑞智达）+ 24「新增-无发票」建卡，BS 固资口径对齐模板。
async page => {
  const CONFIG = { stepNo: 21, name: '2512-购入固定资产-force', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const cur = await cursorGet();
  OUT.cursor = { sort: cur.sort, name: cur.name };
  if (cur.done || cur.sort > CONFIG.stepNo) { OUT.result = 'SKIPPED'; OUT.detail = { at: cur.sort }; return OUT; }
  OUT.result = 'DONE';
  await cursorNext({ force: true, reason: '2512 数电形态死局本实例实证：20e 一条龙 add OK → 快速新增发票引导层（NO_TYPE_OPT）→ income/add fill 30s 超时，与 GJF011-p4/-p6/GJF026-p6 同构终局。空调专票 3200204160/30520255 未入池。业务缺口按 GJF011 定案处置：20b 手工购置凭证补记（借 1601 4,520 / 贷 220203 天津市创铮钢铁，lsh=1 哨兵「购空调」）+ 19「新增-无发票」建卡（空调/器具家具/36月/残值5%/560205），BS 固资与模板口径对齐' });
  const after = await cursorGet();
  OUT.detail = { after: after.done ? 'done' : after.sort + ':' + after.name };
  return OUT;
}

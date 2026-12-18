async page => {
  // 22n-force：2512 购入固资数电形态 fill 超时死局 force（GJF010/GJF026/GJC028/GJF029-p6/-p7/-p8 连例），购置凭证手工补记（下一步 21b）
  const CONFIG = { stepNo: 22, name: '2512-force-next', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const cur = await cursorGet();
  OUT.cursor = { sort: cur.sort, name: cur.name };
  OUT.result = 'DONE';
  await cursorNext({ force: true, reason: '2512 购入固定资产：快速新增发票数电形态 fill 30s 超时死局（GJF010/GJF026/GJC028/GJF029-p6/-p7/-p8 同款第 N 例）。发票参数留档：专票 16,950 工作台 1 台，小规模全额入固资；销售方华腾商贸有限公司挂账应付账款。购置凭证手工补记（借1601 16950/贷2202 华腾商贸）+ 2514「新增-无发票」UI 通道建卡（GJF026/GJF011 先例充分）' });
  const after = await cursorGet();
  OUT.detail = { after: after.done ? 'done' : after.sort + ':' + after.name };
  return OUT;
}

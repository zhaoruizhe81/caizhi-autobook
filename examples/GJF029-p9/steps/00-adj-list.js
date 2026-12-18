// 探针：成本调整列表接口（POST /api/stock/account/adjust/cost/stockList）。
async page => {
  const CONFIG = { stepNo: 0, name: 'adj-list', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const r = await dzCall('/api/stock/account/adjust/cost/stockList', { pageNumber: 0, pageSize: 0, needCount: false });
  OUT.detail.raw = JSON.stringify(r).slice(0, 1800);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

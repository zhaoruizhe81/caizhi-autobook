// 成本调整：queryAdjustCheck → again 重算 → 库存复核。
async page => {
  const CONFIG = { stepNo: 0, name: 'adj-again', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const r1 = await dzCall('/api/stock/account/adjust/cost/again', { pageNumber: 0, pageSize: 0, needCount: false });
  OUT.detail.again = { code: r1.code, message: r1.message, result: JSON.stringify(r1.result || null).slice(0, 300) };
  const r2 = await dzCall('/api/stock/account/adjust/cost/stockList', { pageNumber: 0, pageSize: 0, needCount: false });
  OUT.detail.after = (r2.result || []).map(x => ({ stock: x.stockName, end: x.endBalance, fwd: x.forwardBalance, zgrkJe: x.zgrkJe, sfZgrk: x.sfZgrk }));
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

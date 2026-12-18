// 成本调整接口直发：stockList 行 + changeUnitPrice:false → saveStockList。
async page => {
  const CONFIG = { stepNo: 0, name: 'adj-save', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const r0 = await dzCall('/api/stock/account/adjust/cost/stockList', { pageNumber: 0, pageSize: 0, needCount: false });
  if (String(r0.code) !== '0') throw new Error('QRY_FAIL ' + JSON.stringify(r0).slice(0, 150));
  const rows = (r0.result || []).map(x => Object.assign({}, x, { changeUnitPrice: false }));
  OUT.detail.rows = rows.map(x => ({ stock: x.stockName, fwd: x.forwardBalance, end: x.endBalance }));
  if (!rows.length) { OUT.result = 'NOTHING_TO_ADJUST'; return JSON.stringify(OUT); }
  const r1 = await dzCall('/api/stock/account/adjust/cost/saveStockList', {
    stockAdjustCostViewList: rows,
    pageNumber: 0, pageSize: 0,
    userName: '',
  });
  OUT.detail.save = { code: r1.code, message: r1.message, result: JSON.stringify(r1.result || null).slice(0, 200) };
  // 复核：再查一次列表（保存后应返回空或已调整）
  const r2 = await dzCall('/api/stock/account/adjust/cost/stockList', { pageNumber: 0, pageSize: 0, needCount: false });
  OUT.detail.after = (r2.result || []).map(x => ({ stock: x.stockName, end: x.endBalance }));
  OUT.result = String(r1.code) === '0' ? 'DONE' : 'SAVE_FAIL';
  return JSON.stringify(OUT);
}

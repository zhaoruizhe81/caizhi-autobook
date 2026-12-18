// 删 14 张销售出库单（保留领料/生产入库）：order/page 查列表 → batch/deletion 删销售出库。
async page => {
  const CONFIG = { stepNo: 0, name: 'del-sales-ck', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const r0 = await dzCall('/api/stock/report/order/page', { pageNumber: 1, pageSize: 50, fuzzyMatch: '', businessTypeName: '', voucherFlag: '', beginMonth: 3, beginYear: 2023, endMonth: 3, endYear: 2023 });
  const list = ((r0.result || {}).list) || [];
  OUT.detail.total = (r0.result || {}).total;
  OUT.detail.all = list.map(x => ({ id: x.kDjid, yw: x.kYwlxmc, pz: x.kPzid || '', no: x.kDjbm }));
  const sales = list.filter(x => (x.kYwlxmc || '') === '销售出库' && !x.kPzid);
  OUT.detail.salesN = sales.length;
  if (!sales.length) { OUT.result = 'NO_SALES_CK'; return JSON.stringify(OUT); }
  const ids = sales.map(x => x.kDjid);
  const r1 = await dzCall('/api/stock/cost/zt/' + qy.ztdm + '/storage/order/batch/deletion', { djIdList: ids });
  OUT.detail.del = { code: r1.code, message: r1.message };
  const r2 = await dzCall("/api/stock/report/order/page", { pageNumber: 1, pageSize: 50, fuzzyMatch: "", businessTypeName: "", voucherFlag: "", beginMonth: 3, beginYear: 2023, endMonth: 3, endYear: 2023 });
  const list2 = ((r2.result || {}).list) || [];
  OUT.detail.after = list2.map(x => x.kYwlxmc + ':' + x.kDjbm + (x.kPzid ? '(pz)' : ''));
  OUT.detail.afterTotal = (r2.result || {}).total;
  OUT.result = String(r1.code) === '0' ? 'DONE' : 'DEL_FAIL';
  return JSON.stringify(OUT).slice(0, 2600);
}

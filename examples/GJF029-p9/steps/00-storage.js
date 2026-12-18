// 只读探针 v2：dzCall 查 JXC 出入库单 bill/page 原文 dump。
async page => {
  const CONFIG = { stepNo: 0, name: 'storage-list2', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const qy = await qyData();
  const jxc = await dzCall('/api/stock/bill/page', { kjnd: qy.kjnd, kjqj: qy.kjqj, ztdm: qy.ztdm, pageNo: 1, pageSize: 30 });
  OUT.detail.raw = JSON.stringify(jxc).slice(0, 1500);
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

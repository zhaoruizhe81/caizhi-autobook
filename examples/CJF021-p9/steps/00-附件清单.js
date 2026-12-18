// CJF021-p6 / 00 探针：列出游标附件文件（只读）。cfg 传 relId。
async page => {
  const CONFIG = { stepNo: 0, name: '附件清单', noCursor: true, relId: '', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const files = await stepFiles(CONFIG.relId);
  OUT.result = 'DONE';
  OUT.detail = files.map(f => ({ name: f.name, url: String(f.url).slice(0, 300) }));
  return JSON.stringify(OUT.detail);
}

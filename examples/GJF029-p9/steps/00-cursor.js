// 只读探针：cursorGet 单步实读（get/case/task 通道，list 0004 封死时唯一权威）。
async page => {
  const CONFIG = { stepNo: 0, name: 'cursor-probe', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const cur = await cursorGet();
  OUT.cursor = cur;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

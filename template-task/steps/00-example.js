// 示例步骤：三段式骨架。固定开头 CONFIG + /*__CZWL_LIB__*/，build.py 会内联 lib 并注入 cfg。
// 运行：scripts/czwl-step.sh <本文件> '<cfg JSON>' [超时秒]
const CONFIG = { stepNo: 1, name: '示例步骤', /*__CZWL_CONFIG__*/ };

/*__CZWL_LIB__*/

(async () => {
  const OUT = stepRes();           // lib 提供，写 OUT.result 与 OUT.detail
  try {
    // ---- pre：前置断言 ----
    await ACT.assertPeriod(CONFIG.targetPeriod);   // 写操作前必须核对账期
    // ---- run：接口优先，UI 兜底 ----
    // const r = await dzCall('/api/...', { body });
    // ---- post：读回断言，失败即 throw ----
    OUT.result = 'DONE';           // DONE 才允许 cursorNext()；G-CURSOR 会拦非 DONE 推进
    OUT.detail = { note: '读回证据写这里' };
  } catch (e) {
    OUT.result = 'FAILED';
    OUT.detail = { error: String(e && e.message || e) };
    throw e;
  }
  return JSON.stringify(OUT);
})();
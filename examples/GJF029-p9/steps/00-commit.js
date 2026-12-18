// 交卷后落库：实训页手动 window.onbeforeunload() 触发 holdOperaTime/update/usetime XHR + 抓包。
async page => {
  const exe = page.context().pages().find(p => p.url().includes('toExercise'));
  if (!exe) return JSON.stringify({ err: 'NO_EXE' });
  await exe.bringToFront();
  const r = await exe.evaluate(async () => {
    const out = { beforeUnload: null, fetchLog: [] };
    const orig = window.fetch;
    window.fetch = function (...args) {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      if (/usetime|holdOperaTime/.test(url)) out.fetchLog.push(String(url).slice(0, 120));
      return orig.apply(this, args);
    };
    try { if (typeof window.onbeforeunload === 'function') { const v = window.onbeforeunload.call(window, new Event('beforeunload')); out.beforeUnload = String(v).slice(0, 60); } else out.beforeUnload = 'NO_HANDLER'; } catch (e) { out.beforeUnload = 'ERR:' + e.message; }
    await new Promise(r2 => setTimeout(r2, 4000));
    window.fetch = orig;
    return out;
  });
  return JSON.stringify(r);
}

// CJF013-p5 / 99 路线B挂机：等待顶栏「已用时」达到 mm:ss 目标（默认 30分30秒），每 60s 读一次。
// 纯等待不销毁页面（计时器是页面内 setInterval，页面活着就累计）。
async page => {
  const CONFIG = { stepNo: 0, name: '路线B挂机', noCursor: true, targetSec: 1830, maxWaitMin: 22, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  const parse = t => {
    const m = (t || '').match(/已用时[：:]\s*(\d+)分(?:钟)?(\d+)秒/);
    if (!m) {
      const h = (t || '').match(/已用时[：:]\s*(\d+)小时(\d+)分/);
      if (h) return Number(h[1]) * 3600 + Number(h[2]) * 60;
      return null;
    }
    return Number(m[1]) * 60 + Number(m[2]);
  };
  const read = () => exe.evaluate(() => {
    const t = document.body.innerText || '';
    const i = t.indexOf('已用时');
    return i >= 0 ? t.slice(i, i + 16).replace(/\s+/g, ' ') : null;
  });
  const samples = [];
  const deadline = Date.now() + CONFIG.maxWaitMin * 60 * 1000;
  while (Date.now() < deadline) {
    const bar = await read();
    const sec = parse(bar);
    samples.push({ bar, sec, at: new Date().toISOString().slice(11, 19) });
    if (sec !== null && sec >= CONFIG.targetSec) break;
    await page.waitForTimeout(60000);
  }
  const last = samples[samples.length - 1] || {};
  if (!last.sec || last.sec < CONFIG.targetSec) throw new Error('IDLE_TIMEOUT last=' + JSON.stringify(last));
  OUT.result = 'DONE';
  OUT.detail = { samples: samples.filter((_, i) => i === 0 || i === samples.length - 1), finalBar: last.bar, finalSec: last.sec };
  return OUT;
}

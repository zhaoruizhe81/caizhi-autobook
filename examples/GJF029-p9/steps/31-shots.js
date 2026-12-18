// GJF029-p5 专用截图：结账/税务报表/会计报表（当前实训页，03 期，结转下期前）
// 用法: python3 scripts/build.py --cfg '{}' <this> /tmp/g29-shots.js && timeout 240 playwright-cli --raw run-code --filename=/tmp/g29-shots.js
async page => {
  const SHOTS = [
    { id: '114001038', re: /ledger\/checkout/, path: 'scripts/tasks/GJF029-p5/shots/01-closing.png' },
    { id: '114001040', re: /ledger\/tjbb\/swbb|swbb/, path: 'scripts/tasks/GJF029-p5/shots/02-tax.png' },
    { id: '114001039', re: /ledger\/kjbb|accountReport/, path: 'scripts/tasks/GJF029-p5/shots/03-report.png' },
  ];
  const sleep = ms => page.waitForTimeout(ms);
  const ctx = page.context();
  const report = [];
  const isLed = f => /fintaxjyb\.yunzhangfang\.com/.test(f.url());
  let exe = ctx.pages().find(p => /toExercise/.test(p.url())) || null;
  if (!exe) throw new Error('NO_EXE_TAB');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLed);
  const hideRobot = async () => { for (const f of leds()) { await f.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {}); } };
  // 关弹窗（风险检测结果 |知道了 等）
  for (const f of leds()) {
    await f.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        const b = [...w.querySelectorAll('button')].find(x => ['知道了', '确定', '关 闭'].includes(nz(x.innerText)));
        if (b) b.click();
      });
    }).catch(() => {});
  }
  await sleep(2000);
  const raiseBar = async () => {
    await hideRobot();
    return exe.evaluate(() => {
      const ops = [...document.querySelectorAll('.operation')];
      ops.forEach(el => {
        el.dataset.czshot = el.style.zIndex || '';
        el.dataset.czbg = el.style.background || '';
        el.style.position = 'absolute';
        el.style.zIndex = '1002';
        el.style.transform = 'translateZ(0)';
        el.style.background = '#fff';
      });
      const nameEls = [...document.querySelectorAll('*')].filter(el => el.children.length === 0 && (el.textContent || '').trim() === 'StudentA');
      return { ops: ops.length, name: nameEls.map(el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) }; }) };
    });
  };
  const restoreBar = async () => {
    await exe.evaluate(() => {
      document.querySelectorAll('.operation[data-czshot]').forEach(el => {
        el.style.zIndex = el.dataset.czshot;
        el.style.background = el.dataset.czbg;
        el.style.transform = '';
        el.removeAttribute('data-czshot');
        el.removeAttribute('data-czbg');
      });
    }).catch(() => {});
  };
  for (const s of SHOTS) {
    const nav = await (async () => {
      for (const f of leds()) {
        const ok = await f.evaluate(id => { const el = document.getElementById(id); if (!el) return false; el.click(); return true; }, s.id).catch(() => false);
        if (ok) return 'clicked-' + s.id;
      }
      return 'NOT_CLICKED';
    })();
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      await sleep(900);
      if (s.re.test(leds().map(x => x.url()).join('|'))) break;
    }
    await sleep(4000);
    const z = await raiseBar();
    await sleep(2600);
    await exe.mouse.move(1500, 40).catch(() => {});
    await sleep(1400);
    await exe.screenshot({ path: s.path });
    await restoreBar();
    report.push({ id: s.id, nav, name: z.name, saved: s.path });
  }
  return JSON.stringify({ ok: true, report });
}

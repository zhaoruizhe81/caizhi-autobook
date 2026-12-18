// 已交卷账套补截图：结账 / 税务报表 / 会计报表（只浏览 + 截图，不做任何业务操作）
// 用法: playwright-cli --raw run-code --filename=scripts/probe/shots-run.js
async page => {
  const ONLY = ['CJC043-p10'];
  const TASKS = [
    { text: '2.7', month: 3, dir: 'scripts/tasks/2.7/shots', tag: 'CJF021' },
    { text: '2.8', month: 3, dir: 'scripts/tasks/2.8/shots', tag: 'CJF022' },
    { text: '2.9', month: 3, dir: 'scripts/tasks/2.9/shots', tag: 'CJF023' },
    { text: '2.10', month: 3, dir: 'scripts/tasks/CJF024-ymq/shots', tag: 'CJF024-ymq' },
    { text: 'CJC043-百汇科技有限', month: 6, dir: 'scripts/tasks/CJC043-p10/shots', tag: 'CJC043-p10' },
  ];
  const BASE = 'http://student.caizhiweilai.com';
  const MODULE = '初级案例';
  const ctx = page.context();
  const sleep = ms => page.waitForTimeout(ms);
  const report = [];

  // 任意新 tab 都自动接受对话框，避免 beforeunload 卡住 CLI
  const hook = p => { p.on('dialog', d => d.accept().catch(() => {})); };
  hook(page);
  ctx.on('page', hook);

  const isLed = f => /fintaxjyb\.yunzhangfang\.com/.test(f.url());
  const hideRobot = async (exe) => {
    for (const f of exe.frames()) {
      await f.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
    }
  };
  const ledFrame = exe => exe.frames().filter(isLed).slice(-1)[0] || null;
  const waitLedger = async (exe, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < (ms || 40000)) {
      const f = ledFrame(exe);
      if (f) { try { if ((await f.locator('li.ant-menu-item').count()) >= 5) return f; } catch (e) {} }
      await sleep(800);
    }
    throw new Error('LEDGER_FRAME_TIMEOUT ' + exe.frames().map(f => f.url().slice(0, 60)).join(' | '));
  };
  const navMenu = async (exe, id, waitRe) => {
    const f = await waitLedger(exe);
    const before = exe.frames().map(x => x.url()).join('|');
    await f.evaluate(i => { const el = document.getElementById(i); if (!el) throw new Error('menu ' + i + ' missing'); el.click(); }, id);
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      await sleep(700);
      if (waitRe.test(exe.frames().map(x => x.url()).join('|'))) break;
      if (!waitRe && exe.frames().map(x => x.url()).join('|') !== before) break;
    }
    await sleep(3500);
    return exe.frames().filter(isLed).map(x => x.url());
  };
  // 抬 z-index 露出学生端顶栏（含姓名），返回姓名是否可证可见
  const raiseBar = async (exe) => {
    await hideRobot(exe);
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
      const seen = nameEls.map(el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
      return { ops: ops.length, name: seen };
    });
  };
  const restoreBar = async (exe) => {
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
  const shoot = async (exe, path) => {
    const z = await raiseBar(exe);
    await sleep(2600);
    await exe.mouse.move(1500, 40).catch(() => {});
    await sleep(1400);
    await exe.screenshot({ path });
    await restoreBar(exe);
    return z;
  };

  for (const t of TASKS) {
    if (ONLY.length && !ONLY.includes(t.tag)) continue;
    const rec = { task: t.text, tag: t.tag, ok: false, shots: {} };
    report.push(rec);
    try {
      // 1) 回到首页 → 班级 → 模块 → 任务行
      for (const p of ctx.pages()) { if (p !== page) await p.close({ runBeforeUnload: false }).catch(() => {}); }
      await page.goto(BASE + '/home', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await sleep(2500);
      const info = await page.evaluate(async () => {
        const tok = localStorage.getItem('accessToken');
        const h = { accessToken: tok };
        const [u, c] = await Promise.all([
          fetch('/api/uc/user/get/byaccesstoken', { headers: h }).then(r => r.json()).catch(() => ({})),
          fetch('/api/uc/getcommoninfo?host=' + location.host, { headers: h }).then(r => r.json()).catch(() => ({})),
        ]);
        return { name: (u.result || {}).name, phone: (u.result || {}).phone, schools: (((c.result || {}).studentUrl || {}).schoolList || []).map(s => String(s.id)) };
      });
      rec.who = info.name + '/' + info.phone;
      if (info.name !== 'StudentA') throw new Error('WRONG_ACCOUNT ' + info.name);
      if (info.schools.length && (await page.evaluate(() => localStorage.getItem('schoolId'))) !== info.schools[0]) {
        const sid = info.schools[0];
        await page.evaluate(id => localStorage.setItem('schoolId', id), sid);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await sleep(2000);
      }
      await page.locator('li.class-item:visible').first().waitFor({ timeout: 20000 });
      const card = () => page.locator('li.class-item:visible').filter({ has: page.locator('div.button-wrapper', { hasText: '进入' }) }).first();
      let entered = false;
      for (const tab of [null, '正在学', '将要学', '已学完']) {
        if (tab) { await page.getByText(tab, { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await sleep(1200); }
        if (await card().count()) { await card().locator('div.button-wrapper', { hasText: '进入' }).first().click({ timeout: 10000 }); entered = true; break; }
      }
      if (!entered) throw new Error('CLASS_CARD_NOT_FOUND');
      await page.waitForURL(/train-center/, { timeout: 25000 });
      await page.locator('.el-collapse-item').first().waitFor({ timeout: 20000 });
      const moduleItem = page.locator('.el-collapse-item').filter({ has: page.locator('.el-collapse-item__header', { hasText: MODULE }) }).first();
      if (!(await moduleItem.count())) throw new Error('MODULE_NOT_FOUND');
      const header = moduleItem.locator('.el-collapse-item__header').first();
      const taskRe = new RegExp(t.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const taskRow = () => moduleItem.locator('div.el-tooltip.ellipsis').filter({ hasText: taskRe }).first();
      for (let i = 0; i < 3; i++) {
        if (await taskRow().isVisible().catch(() => false)) break;
        if (!(await header.evaluate(h => h.classList.contains('is-active')).catch(() => false))) await header.click({ timeout: 10000 });
        await sleep(2200);
      }
      if (!(await taskRow().isVisible().catch(() => false))) throw new Error('TASK_ROW_NOT_FOUND ' + t.text);
      await taskRow().click({ timeout: 15000 });
      await page.waitForURL(/account-page\?userTaskId=(\d+)/, { timeout: 25000 });
      rec.accountUrl = page.url();
      rec.userTaskId = (page.url().match(/userTaskId=(\d+)/) || [])[1];
      await sleep(3000);

      // 2) 点「进入」→ 实训页（同 tab 导航或新 tab 都兼容）
      const before = new Set(ctx.pages());
      await page.getByRole('button', { name: '进入', exact: true }).first().click({ timeout: 15000 });
      let exe = page;
      const t0 = Date.now();
      while (Date.now() - t0 < 30000) {
        const np = ctx.pages().find(p => !before.has(p));
        if (np) { exe = np; break; }
        if (/toExercise/.test(page.url())) break;
        await sleep(500);
      }
      hook(exe);
      await exe.waitForLoadState('domcontentloaded').catch(() => {});
      rec.exeUrl = exe.url().slice(0, 80);
      if (!/toExercise/.test(exe.url())) throw new Error('NOT_IN_EXERCISE ' + exe.url());
      let mf = await waitLedger(exe, 50000);
      await sleep(2500);

      // 3) 账期切到本单月份（重开会重置成 12 期）
      const pickers0 = await mf.evaluate(() => [...document.querySelectorAll('.ant-picker input')].map(i => i.value));
      rec.pickers0 = pickers0;
      if (!new RegExp('第' + t.month + '期$').test(pickers0[0] || '')) {
        await mf.locator('.ant-picker').first().click({ timeout: 8000 });
        await sleep(1500);
        const opt = mf.locator('.ant-picker-dropdown:visible td, .ant-picker-dropdown:visible div')
          .filter({ hasText: new RegExp('^\\s*' + t.month + '\\s*期\\s*$') }).first();
        await opt.waitFor({ timeout: 8000 });
        await opt.click({ timeout: 8000 });
        await sleep(6000);
      }
      mf = await waitLedger(exe);
      rec.pickers1 = await mf.evaluate(() => [...document.querySelectorAll('.ant-picker input')].map(i => i.value));
      if (!new RegExp('第' + t.month + '期$').test(rec.pickers1[0] || '')) throw new Error('PERIOD_NOT_SET ' + JSON.stringify(rec.pickers1));

      // 4) 结账
      await navMenu(exe, '114001038', /\/ledger\/checkout/);
      await hideRobot(exe);
      rec.closingText = await (async () => {
        const f = exe.frames().filter(x => /\/ledger\/checkout/.test(x.url()))[0];
        return f ? (await f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200))) : '';
      })();
      await sleep(1200);
      rec.zClosing = await shoot(exe, t.dir + '/01-closing.png');
      rec.shots.closing = t.dir + '/01-closing.png';

      // 5) 税务报表
      await navMenu(exe, '114001040', /\/ledger\/tjbb\/swbb/);
      await sleep(4000);
      await hideRobot(exe);
      rec.taxText = await (async () => {
        const f = exe.frames().filter(x => /\/ledger\/tjbb\/swbb/.test(x.url()))[0];
        if (!f) return '';
        return f.evaluate(() => {
          const t = document.body.innerText;
          return { declared: (t.match(/申报完成/g) || []).length, notDeclared: (t.match(/未申报/g) || []).length, got: (t.match(/取数完成/g) || []).length, head: t.replace(/\s+/g, ' ').slice(0, 160) };
        });
      })();
      rec.zTax = await shoot(exe, t.dir + '/02-tax.png');
      rec.shots.tax = t.dir + '/02-tax.png';

      // 6) 会计报表
      await navMenu(exe, '114001039', /\/ledger\/accountReport/);
      await sleep(5000);
      await hideRobot(exe);
      rec.reportFrames = exe.frames().filter(x => /report\.yunzhangfang\.com/.test(x.url())).map(x => x.url().slice(-60));
      rec.zReport = await shoot(exe, t.dir + '/03-report.png');
      rec.shots.report = t.dir + '/03-report.png';
      rec.ok = true;
    } catch (e) {
      rec.error = String(e && e.message || e).slice(0, 300);
    }
    try { await page.evaluate(r => localStorage.setItem('czShotReport', JSON.stringify(r)), { at: Date.now(), done: false, report }); } catch (e) {}
  }
  try { await page.evaluate(r => localStorage.setItem('czShotReport', JSON.stringify(r)), { at: Date.now(), done: true, report }); } catch (e) {}
  return report;
}

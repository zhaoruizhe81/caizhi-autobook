// 补救探针（只读+轻交互）：重开已交卷 CJA002 实训页，验证计时器从服务端历史值续跑。
// 链路同 shots-run.js：home → 班级卡进入 → train-center → 任务行 → account-page → 「进入」→ toExercise。
// 读顶栏「已用时」两次（间隔 65s）：第二次比第一次多 ≈60s = 计时器活性实证。
async page => {
  const ctx = page.context();
  const sleep = ms => page.waitForTimeout(ms);
  const BASE = 'http://student.caizhiweilai.com';
  const out = {};
  // 只留一个标签页
  for (const p of ctx.pages()) { if (p !== page) await p.close().catch(() => {}); }
  await page.goto(BASE + '/home?orgId=<SCHOOL_ID>', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('li.class-item:visible').first().waitFor({ timeout: 20000 });
  const card = () => page.locator('li.class-item:visible').filter({ has: page.locator('div.button-wrapper', { hasText: '进入' }) }).first();
  let entered = false;
  for (const tab of [null, '正在学', '已学完']) {
    if (tab) { await page.getByText(tab, { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await sleep(1200); }
    if (await card().count()) { await card().locator('div.button-wrapper', { hasText: '进入' }).first().click({ timeout: 10000 }); entered = true; break; }
  }
  if (!entered) throw new Error('CLASS_CARD_NOT_FOUND');
  await page.waitForURL(/train-center/, { timeout: 25000 });
  await page.locator('.el-collapse-item').first().waitFor({ timeout: 20000 });
  const moduleItem = page.locator('.el-collapse-item').filter({ has: page.locator('.el-collapse-item__header', { hasText: '模块二、初级案例' }) }).first();
  if (!(await moduleItem.count())) throw new Error('MODULE_NOT_FOUND');
  const header = moduleItem.locator('.el-collapse-item__header').first();
  const taskRe = new RegExp('初级账套演示：CJC043-百汇科技有限(?=\\s|$)');
  const taskRow = () => moduleItem.locator('div.el-tooltip.ellipsis').filter({ hasText: taskRe }).first();
  for (let i = 0; i < 3; i++) {
    if (await taskRow().isVisible().catch(() => false)) break;
    if (!(await header.evaluate(h => h.classList.contains('is-active')).catch(() => false))) await header.click({ timeout: 10000 });
    await sleep(2200);
  }
  if (!(await taskRow().isVisible().catch(() => false))) throw new Error('TASK_ROW_NOT_FOUND');
  await taskRow().click({ timeout: 15000 });
  await page.waitForURL(/account-page\?userTaskId=(\d+)/, { timeout: 25000 });
  out.userTaskId = (page.url().match(/userTaskId=(\d+)/) || [])[1];
  await sleep(3000);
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
  await exe.waitForLoadState('domcontentloaded').catch(() => {});
  if (!/toExercise/.test(exe.url())) throw new Error('NOT_IN_EXERCISE ' + exe.url().slice(0, 80));
  out.exeUrl = exe.url().slice(0, 120);
  out.trainStateInUrl = (exe.url().match(/trainState=(\d+)/) || [])[1] || null;
  await sleep(12000);
  const readBar = async () => {
    try {
      return await exe.evaluate(() => {
        const t = document.body.innerText || '';
        const i = t.indexOf('已用时');
        return i >= 0 ? t.slice(i, i + 16).replace(/\s+/g, ' ') : null;
      });
    } catch (e) { return 'ERR ' + String(e).slice(0, 40); }
  };
  out.bar1 = await readBar();
  await sleep(65000);
  out.bar2 = await readBar();
  return out;
}

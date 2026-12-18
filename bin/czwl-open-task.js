// 公共脚本：打开指定实训任务（走 UI 链路，动态提取 userTaskId / classId / 考核游标参数）
// 用法: playwright-cli run-code --filename=scripts/czwl-open-task.js   （换任务改 CONFIG，或由 czwl-run.sh 注入）
// 前置: 已登录（先跑 czwl-login.js）
// 幂等: 任务已完成时不注册、不进实训，直接返回 alreadyDone
async page => {
  const CONFIG = {
    studentBase: 'http://student.caizhiweilai.com',
    phone: '',                      // 传了就校验当前登录的是不是这个号（多账号批量时防串号）
    schoolId: '',                   // 指定学校 id；空 = 取该账号 getcommoninfo 返回的第一所学校
    classText: '',                  // 班级卡筛选（课程名/班级名片段），空 = 第一个班级卡
    entryText: '进入',
    moduleText: '模块二、初级案例',    // 要展开的模块
    taskText: '2.1',                // 模块内任务编号（2.2、2.10 …）
    openTimeoutMs: 25000,           // 等「进入」弹出实训页的时间
    /*__CZWL_CONFIG__*/
  };
  const ctx = page.context();
  const sleep = ms => page.waitForTimeout(ms);
  const out = {
    taskText: CONFIG.taskText, userTaskId: null, classId: null, task: null,
    alreadyDone: false, exerciseOpened: false, cursorParams: null,
  };

  // 只保留一个标签页（顺手关掉上次残留的实训页）
  for (const p of ctx.pages()) { if (p !== page) await p.close().catch(() => {}); }

  // 0) 登录态 + 当前是谁 + 学校
  // 账号没绑学校时必须带 orgId，否则弹 0009 被踢回官网；来源优先级 cfg(account.json 注入) > 默认值，显式传空串则不带
  const orgId = CONFIG.orgId === undefined ? '<SCHOOL_ID>' : CONFIG.orgId;
  await page.goto(CONFIG.studentBase + '/home' + (orgId ? '?orgId=' + orgId : ''), { waitUntil: 'domcontentloaded', timeout: 30000 });
  await sleep(3000);
  if (!page.url().startsWith(CONFIG.studentBase)) throw new Error('NOT_LOGGED_IN: 先运行 scripts/czwl-login.js');
  const me = await page.evaluate(async () => {
    const tok = localStorage.getItem('accessToken');
    if (!tok) return null;
    const get = u => fetch(u, { headers: { accessToken: tok } }).then(r => r.json());
    try {
      const [u, c] = await Promise.all([get('/api/uc/user/get/byaccesstoken'), get('/api/uc/getcommoninfo?host=' + location.host)]);
      return { user: u.result || null, schools: ((c.result || {}).studentUrl || {}).schoolList || [] };
    } catch (e) { return { error: String(e) }; }
  });
  if (!me || !me.user || !me.user.phone) throw new Error('NOT_LOGGED_IN: 会话无效，先运行 scripts/czwl-login.js');
  out.user = { phone: me.user.phone, name: me.user.name };
  if (CONFIG.phone && String(me.user.phone) !== String(CONFIG.phone)) {
    throw new Error(`WRONG_ACCOUNT: 当前登录 ${me.user.phone}(${me.user.name})，期望 ${CONFIG.phone}`);
  }
  const schools = (me.schools || []).map(s => ({ id: String(s.id), name: s.name || '' }));
  out.schools = schools.map(s => s.id + ':' + s.name);
  const school = CONFIG.schoolId ? schools.find(s => s.id === String(CONFIG.schoolId)) : (schools[0] || null);
  if (!school) throw new Error('SCHOOL_NOT_FOUND: schoolId=' + CONFIG.schoolId + ' 可选=' + out.schools.join(','));
  out.school = school;

  // 首页班级列表依赖 localStorage.schoolId（登录不会自动写），没有或不对就补上再刷新
  const curSid = await page.evaluate(() => localStorage.getItem('schoolId'));
  if (curSid !== school.id) {
    await page.evaluate(id => localStorage.setItem('schoolId', id), school.id);
    await page.reload({ waitUntil: 'domcontentloaded' });
  }

  // 1) 班级卡「进入」 -> train-center（班级在哪个页签下不确定，三个页签依次找）
  await page.locator('li.class-item:visible').first().waitFor({ timeout: 20000 });
  const cards = () => page.locator('li.class-item:visible');
  const card = () => (CONFIG.classText ? cards().filter({ hasText: CONFIG.classText }) : cards())
    .filter({ has: page.locator('div.button-wrapper', { hasText: CONFIG.entryText }) }).first();
  let opened = false;
  for (const tab of [null, '正在学', '将要学', '已学完']) {
    if (tab) { await page.getByText(tab, { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await sleep(1500); }
    if (await card().count()) {
      await card().locator('div.button-wrapper', { hasText: CONFIG.entryText }).first().click({ timeout: 10000 });
      await page.waitForURL(/train-center/, { timeout: 20000 });
      opened = true;
      break;
    }
  }
  if (!opened) throw new Error('CLASS_CARD_NOT_FOUND: classText=' + CONFIG.classText);
  await page.locator('.el-collapse-item').first().waitFor({ timeout: 20000 });
  out.classId = (page.url().match(/[?&]id=(\d+)/) || [])[1] || null;

  // 2) 展开模块 -> 点任务行 -> account-page
  const moduleItem = page.locator('.el-collapse-item').filter({ has: page.locator('.el-collapse-item__header', { hasText: CONFIG.moduleText }) }).first();
  if (!(await moduleItem.count())) throw new Error('MODULE_NOT_FOUND: ' + CONFIG.moduleText);
  const header = moduleItem.locator('.el-collapse-item__header').first();
  const taskRe = new RegExp(CONFIG.taskText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)'); // 2.1 不会误中 2.10
  const taskRow = () => moduleItem.locator('div.el-tooltip.ellipsis').filter({ hasText: taskRe }).first();
  for (let i = 0; i < 3; i++) {
    if (await taskRow().isVisible().catch(() => false)) break;
    if (!(await header.evaluate(h => h.classList.contains('is-active')).catch(() => false))) {
      await header.click({ timeout: 10000 });
    }
    await sleep(2500);
  }
  if (!(await taskRow().isVisible().catch(() => false))) throw new Error('TASK_ROW_NOT_FOUND: ' + CONFIG.taskText + ' in ' + CONFIG.moduleText);
  await taskRow().click({ timeout: 15000 });
  // 首次点还没开始的任务会先弹「是否执行任务?」确认框（已开始的直接跳转）
  const startBox = page.locator('.el-message-box__wrapper:visible, .el-dialog__wrapper:visible').filter({ hasText: /是否执行任务/ }).first();
  for (let i = 0; i < 16 && !/account-page\?userTaskId=/.test(page.url()) && !(await startBox.isVisible().catch(() => false)); i++) await sleep(500);
  if (!/account-page\?userTaskId=/.test(page.url()) && await startBox.isVisible().catch(() => false)) {
    await startBox.locator('button').filter({ hasText: /^\s*确\s*定\s*$/ }).first().click({ timeout: 8000 });
    out.started = true;
  }
  await page.waitForURL(/account-page\?userTaskId=(\d+)/, { timeout: 20000 });
  out.userTaskId = (page.url().match(/userTaskId=(\d+)/) || [])[1];
  await sleep(3000);

  // 3) 任务详情（账套/企业）
  const details = await page.evaluate(async id => {
    try {
      const r = await fetch(`/api/class/stu/usertask/get/task/details?userTaskId=${id}`, { headers: { accessToken: localStorage.getItem('accessToken') || '' } });
      return await r.json();
    } catch (e) { return { error: String(e) }; }
  }, out.userTaskId);
  const res = details.result || {};
  const course = res.courseTaskDTO || {}, userTask = res.userTaskDTO || {};
  const accSet = (res.gxhResList || [])[0] || (res.recommendAccountSetList || [])[0] || {};
  out.task = {
    name: course.name || null, status: userTask.status, isCxz: course.isCxz, cxzId: course.cxzId,
    accountSet: accSet.code || accSet.accountSetCode || null, company: accSet.name || accSet.enterpriseName || accSet.companyName || null,
  };

  // 页面按钮态（文本去空格比较）
  const readState = () => page.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return {
      txt: document.body.innerText,
      btns: [...document.querySelectorAll('button')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '') + '|' + b.className),
    };
  });
  let st = await readState();
  const has = t => st.btns.some(b => b.startsWith(t + '|'));
  const enabled = t => { const b = st.btns.find(x => x.startsWith(t + '|')); return !!b && !/disable-click|is-disabled|disabled/.test(b); };

  // 已完成：有「已完成」字样且没有「完成任务」按钮
  if (/已完成/.test(st.txt) && !has('完成任务')) {
    out.alreadyDone = true;
    out.pageButtons = st.btns;
    return out;
  }

  // 4) 注册账套（未注册时按钮可点；已注册带 disable-click）-> 弹「新增企业信息」确认
  if (has('注册') && enabled('注册')) {
    await page.getByRole('button', { name: '注册', exact: true }).first().click();
    // 弹「新增企业信息」确认框（按钮文本带空格：「确 定」；antd / element 两种弹窗都兼容）
    const ok = page.locator('.ant-modal-wrap:visible button, .el-dialog__wrapper:visible button').filter({ hasText: /^\s*确\s*定\s*$/ }).first();
    await ok.waitFor({ timeout: 10000 });
    await ok.click({ timeout: 8000 });
    let okReg = false; // 注册是异步的：等「注册」按钮变灰（带上 disable-click）
    for (let i = 0; i < 20 && !okReg; i++) { await sleep(1000); st = await readState(); okReg = !enabled('注册'); }
    if (!okReg) throw new Error('REGISTER_FAILED: buttons=' + st.btns.join(','));
    out.registered = true;
  }

  // 5) 进入实训（新标签页）。先进监听再点：实训页自己发的 get/case/task 带全套游标参数
  const caught = { body: null };
  const onReq = req => {
    const u = req.url();
    if (!/cxzstudenttaskrecord\/(get|update)\/case\/task/.test(u) || caught.body) return;
    let b = {};
    try { for (const [k, v] of new URL(u).searchParams) b[k] = v; } catch (e) {}
    const pd = req.postData() || '';
    try { const d = JSON.parse(pd); if (d && typeof d === 'object') Object.assign(b, d); } catch (e) { for (const [k, v] of new URLSearchParams(pd)) b[k] = v; }
    if (b.classTaskId && b.cxzId && b.caseId && b.userId) caught.body = b;
  };
  ctx.on('request', onReq);
  if (!has('进入')) throw new Error('ENTER_BUTTON_NOT_FOUND: buttons=' + st.btns.join(','));
  const exe = await Promise.all([
    ctx.waitForEvent('page', { timeout: CONFIG.openTimeoutMs }),
    page.getByRole('button', { name: CONFIG.entryText, exact: true }).first().click(),
  ]).then(([p]) => p).catch(e => { ctx.off('request', onReq); throw new Error('ENTER_NO_NEW_TAB: 点「进入」后实训页没弹出来（' + String(e).slice(0, 120) + '）'); });
  out.exerciseOpened = true;
  await exe.waitForLoadState('domcontentloaded').catch(() => {});
  for (let i = 0; i < 15 && !caught.body; i++) await sleep(1000);
  ctx.off('request', onReq);
  if (caught.body) {
    out.cursorParams = caught.body;
  } else {
    // 兜底：从实训页 URL 取（拿不到 userId，留给任务脚本从实训页请求里补）
    let q = {};
    try { q = Object.fromEntries(new URL(exe.url()).searchParams); } catch (e) {}
    out.cursorParams = q.cxzId && q.caseId ? { classId: out.classId, classTaskId: q._classTaskId, cxzId: q.cxzId, caseId: q.caseId, _fromUrl: true } : null;
  }
  out.exeUrl = exe.url();
  return out;
}

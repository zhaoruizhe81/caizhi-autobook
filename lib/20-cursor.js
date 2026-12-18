// ==== 20-cursor.js ====
// 考核游标 API（header accessToken = 学生端 localStorage）+ G-CURSOR 游标门
const stuTab = () => exeTab() || accTab();

const stuApi = (path, body) => stuTab().evaluate(async ({ path, body }) => {
  const r = await fetch('/api/course/cxzstudenttaskrecord/' + path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', accessToken: localStorage.accessToken || '' },
    body: JSON.stringify(body || {})
  });
  return await r.json();
}, { path, body });

// 读当前游标步。ES1001 => {done:true}; 否则 {done:false, sort, name, content, remaining, relId}
// cfg 必须带完整 cursor（classId/classTaskId/cxzId/caseId/userId）：空 body 的响应是
// code 0「成功」但无 result（CJF024-ymq 2026-12-08 教训：曾被误诊为游标记录损坏/传输层失效）。
const cursorCfg = () => {
  const c = CONFIG.cursor;
  if (!c || !c.classTaskId || !c.classId || !c.caseId || !c.userId) {
    throw new Error('CURSOR_CFG_MISSING cfg 必须带完整 cursor（classId/classTaskId/cxzId/caseId/userId），缺参 body 会得到「成功但无 result」假象');
  }
  return c;
};
const cursorGet = async () => {
  const r = await stuApi('get/case/task', cursorCfg());
  if (String(r.code) === 'ES1001') return { done: true };
  if (String(r.code) !== '0' || !r.result || !r.result.sort) {
    throw new Error('CURSOR_API_ERROR ' + JSON.stringify(r).slice(0, 300));
  }
  const x = r.result;
  return { done: false, sort: Number(x.sort), name: x.name, content: x.content || '', remaining: Number(x.remainingNum || 0), relId: x.id };
};

// 当前步骤附件列表：POST get/case/task/res?relCxzStepsId=<id>（query 形式）
const stepRes = async (relId) => stuTab().evaluate(async (id) => {
  const r = await fetch('/api/course/cxzstudenttaskrecord/get/case/task/res?relCxzStepsId=' + id, {
    method: 'POST', credentials: 'include',
    headers: { accessToken: localStorage.accessToken || '' }
  });
  return await r.json();
}, relId);

// ---- gate 公共件（20 游标 / 82 申报 / 88 交卷 共用）----
// 页面 hook（scripts/gate/page-gate.js，经 cli.config.json 的 browser.initScript 注入）只放行带许可的
// declare / submit / cursor 请求；许可由 lib 签发到各 origin 的 localStorage['__czwl_permit']。
const GATE_PERMIT_KEY = '__czwl_permit';
const GATE_TASK = () => String(CONFIG.userTaskId || (CONFIG.cursor && (CONFIG.cursor.classTaskId || CONFIG.cursor.userTaskId)) || '');
const gateErr = (code, msg) => { const e = new Error(code + ' ' + msg); e.code = code; return e; };
const gateFrames = () => { const a = []; for (const pg of page.context().pages()) for (const f of pg.frames()) a.push(f); return a; };

// hook 不在就停：绝不静默降级成「无门裸跑」
const gateHookAlive = async () => {
  const t = stuTab();
  if (!t) return false;
  return t.evaluate(() => !!(window.__czwlGate && window.__czwlGate.v)).catch(() => false);
};
const gateRequireHook = async () => {
  if (await gateHookAlive()) return true;
  throw gateErr('GATE_HOOK_ABSENT', '浏览器未带 gate hook 启动。重开：playwright-cli open http://student.caizhiweilai.com/home --persistent --config=.playwright/cli.config.json');
};

const gatePermit = async (scope, data, ttlMs, uses) => {
  const p = Object.assign({ scope, at: Date.now(), exp: Date.now() + (ttlMs || 60000), uses: uses || 1, task: GATE_TASK() }, data || {});
  const s = JSON.stringify(p);
  let seeded = 0, frames = 0;
  for (const f of gateFrames()) {
    frames++;
    try { await f.evaluate(v => { localStorage.setItem('__czwl_permit', v); return true; }, s); seeded++; } catch (e) { /* 已脱离或不可访问的 frame 跳过 */ }
  }
  return { frames, seeded, permit: p };
};
const gatePermitClear = async () => {
  for (const f of gateFrames()) {
    try { await f.evaluate(k => { localStorage.removeItem(k); return true; }, GATE_PERMIT_KEY); } catch (e) { /* 同上 */ }
  }
  return true;
};

// G-CURSOR：只有 OUT.result 已是 DONE / COMPLETED 才允许推进；确属平台缺陷要修游标，必须带书面理由
const cursorNext = async (opt) => {
  const o = opt || {};
  const okRes = OUT.result === 'DONE' || OUT.result === 'COMPLETED';
  let reason = null;
  if (!okRes) {
    const forced = o.force === true && typeof o.reason === 'string' && o.reason.trim().length >= 8;
    if (!forced) {
      throw gateErr('GATE_CURSOR_NOT_DONE',
        'result=' + JSON.stringify(OUT.result) + '。修法：先让读回断言通过并写 OUT.result = "DONE"，再 cursorNext()；' +
        '禁止为跳过失败推游标；确属平台缺陷需要修游标时用 cursorNext({ force: true, reason: "<书面理由>" })');
    }
    reason = o.reason.trim();
  }
  await gateRequireHook();
  await gatePermit('cursor', { reason: reason ? 'forced:' + reason : 'step done' }, 30000, 1);
  let r;
  try {
    r = await stuApi('update/case/task/next', Object.assign({ type: 1 }, cursorCfg()));
  } finally {
    await gatePermitClear().catch(() => null);
  }
  if (String(r.code) !== '0') throw new Error('NEXT_FAILED ' + JSON.stringify(r).slice(0, 300));
  OUT.gate = OUT.gate || {};
  OUT.gate.cursorNext = { at: new Date().toISOString(), forced: !okRes, reason };
  return r;
};

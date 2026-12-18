// ==== lib/88-submit.js ==== 交卷门 gateSubmit(cfg)：证据 + 申报态复核 + hook 许可 + 查分 + 低于 60 全局锁
// cfg: { sbsz:[白名单 sbszId, 必填] }
// 放行条件（全满足才点「完成任务」）：
//   1. 本实例存在 declareGate() 签发的申报证据（localStorage['__czwl_gate_declared_<userTaskId>']）
//   2. 账套在线且就是证据里的账套；当前账期 = 申报期 或 申报期+1（结转下期后交卷是正常顺序）
//   3. 按申报期重读 tax/report：白名单每张 declareStatusCode === 2
//   4. 浏览器带 gate hook，签发 submit 许可（无许可时页面内的交卷请求会被 hook 拦掉）
// 交卷后轮询 student/account/list 查分；< 60 分 → 各 origin 写 __czwl_lock（之后申报/交卷/推游标全部被拦）。
// 用法：const sc = await gateSubmit({ sbsz: CONFIG.sbsz });
const gateSubmit = async (cfg) => {
  const c = cfg || {};
  const task = GATE_TASK();
  if (!task) throw gateErr('GATE_SUBMIT_CFG', 'cfg 必须带 userTaskId（证据与锁都按它定位）');
  const SBSZ = (c.sbsz || []).map(String);
  if (!SBSZ.length) throw gateErr('GATE_SUBMIT_CFG', 'cfg.sbsz 白名单不能为空（与 declareGate 用同一份）');
  const S = (OUT.gate = OUT.gate || {}).submit = { userTaskId: task, sbsz: SBSZ };

  const acc = accTab();
  if (!acc) throw gateErr('NO_ACCOUNT_PAGE', '找不到 account-page?userTaskId=' + task + '，先开任务页再交卷');
  await acc.bringToFront().catch(() => null);
  await sleep(1200);

  // 查分函数提前定义（幂等出口与交卷出口共用；ingest 对 score=null 一律上锁，每个出口都必须带分）
  const fetchScore = () => acc.evaluate(async (a) => {
    const tk = localStorage.accessToken || '';
    if (!tk) return { err: 'NO_TOKEN' };
    let uid = localStorage.userId || '';
    if (!uid) {
      try {
        const me = await fetch('/api/uc/user/get/byaccesstoken', { credentials: 'include' }).then(x => x.json()).catch(() => null);
        uid = String((me && me.result && (me.result.id || me.result.userId)) || '');
      } catch (e) { uid = ''; }
    }
    if (!uid) return { err: 'NO_USERID' };
    const r = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: tk },
      body: JSON.stringify({ size: 200, page: 1, name: '', userId: uid, schoolId: a.schoolId || localStorage.schoolId || '<SCHOOL_ID>', classId: a.classId || '1XX****XXXX75624192' }),
    }).then(x => x.json()).catch(e => ({ err: String(e).slice(0, 120) }));
    if (r.err) return r;
    const res = r.result || {};
    // account/list 的行数组在 res.data（page/size/total/data 结构，2026-12-07 实测）；rows/list 是旧结构兜底
    let rows = res.rows || res.list || res.data || null;
    if (!rows) rows = Object.values(res);
    if (!Array.isArray(rows)) rows = Object.values(rows || {});
    // 行里没有 userTaskId 字段（只有 caseId/caseName，StudentF账号实测），先按 task id 找，
    // 找不到再用 a.scoreMatch（任务名/公司名唯一片段）兜底，避免出分行被误判 ROW_NOT_FOUND → 假 0 分上锁
    let row = rows.find(x => x && JSON.stringify(x).includes(a.task));
    if (!row && a.scoreMatch) row = rows.find(x => x && JSON.stringify(x).includes(String(a.scoreMatch)));
    if (!row) return { err: 'ROW_NOT_FOUND' };
    const num = v => (v == null || v === '' ? null : Number(v));
    return { taskName: row.taskName || row.name || '', cw: num(row.cwScore), sw: num(row.swScore), total: num(row.cwSwScore) };
  }, { task, scoreMatch: c.scoreMatch || null, schoolId: c.schoolId || '', classId: c.classId || '' }).catch(e => ({ err: String(e).slice(0, 120) }));

  // 证据必须存在：没有申报证据就不许交卷
  const ev = await acc.evaluate((k) => {
    const raw = localStorage.getItem(k);
    return raw ? raw.slice(0, 20000) : null;
  }, '__czwl_gate_declared_' + task);
  if (!ev) throw gateErr('GATE_NO_DECLARE_EVIDENCE', '实例 ' + task + ' 没有 declareGate() 签发的申报证据。交卷前必须先跑申报步（declareGate），不许手工申报后交卷');
  let E;
  try { E = JSON.parse(ev); } catch (e) { throw gateErr('GATE_EVIDENCE_CORRUPT', '申报证据不是合法 JSON'); }
  S.evidence = { qyid: E.qyid, kjnd: E.kjnd, kjqj: E.kjqj, sbsz: E.sbsz, at: E.at, idempotent: !!E.idempotent };
  const evSbsz = (E.sbsz || []).map(String);
  const missing = SBSZ.filter(s => !evSbsz.includes(s));
  if (missing.length) throw gateErr('GATE_EVIDENCE_MISMATCH', 'cfg 白名单有表不在申报证据里：' + missing.join(',') + '。要么补申报，要么改 cfg 与证据一致');

  // 已交卷：幂等返回（不重复点），但必须查分带分返回——ingest 对 score=null 一律上锁，
  // 幂等出口没分数会把已交付的单误锁（2026-12-07 CJF021-ymq 实证）
  const bodyTxt = await acc.evaluate(() => document.body.innerText);
  if (/已完成/.test(bodyTxt) && !/完成任务/.test(bodyTxt)) {
    S.note = '页面已是「已完成」，未重复交卷';
    let sc0 = null;
    for (let i = 0; i < 6; i++) {
      sc0 = await fetchScore();
      if (sc0 && sc0.total != null) break;
      await sleep(5000);
    }
    S.score = sc0 && sc0.total != null ? sc0.total : null;
    S.cw = sc0 && sc0.cw != null ? sc0.cw : null;
    S.sw = sc0 && sc0.sw != null ? sc0.sw : null;
    S.taskName = sc0 && sc0.taskName || '';
    S.scoreRaw = sc0 && sc0.err ? sc0.err : null;
    const t0 = S.score == null ? 0 : Number(S.score);
    S.locked = !(t0 >= 60);
    S.msg = S.locked
      ? '已交卷但查分失败/低于60（' + (S.scoreRaw || t0) + '），按低分处理，先复盘再 unlock'
      : '已交卷，本单 ' + t0 + ' 分 ≥ 60';
    OUT.detail.submit = { score: S.score, cw: S.cw, sw: S.sw, locked: S.locked };
    OUT.result = 'ALREADY_DONE';
    return OUT;
  }

  // 账套必须在线，且就是证据里的账套
  const fr = ledFrame();
  if (!fr) throw gateErr('GATE_RECHECK_NO_LEDGER', '账套页不在线，无法复核申报状态。不要重开实训页（重开会把账期重置成 12 期）；回到已开的实训页再交卷');
  let qy = null;
  try { qy = await qyData(); } catch (e) { qy = null; }
  if (!qy || !qy.kjnd || !qy.kjqj) throw gateErr('GATE_RECHECK_NO_LEDGER', '读不到账套参数（qyData），无法复核');
  if (String(qy.qyid) !== String(E.qyid)) throw gateErr('GATE_EVIDENCE_MISMATCH', '当前账套 ' + qy.qyid + ' 不是申报证据里的账套 ' + E.qyid);
  const cy = Number(qy.kjnd), cm = Number(qy.kjqj), ey = Number(E.kjnd), em = Number(E.kjqj);
  let ny = ey, nm = em + 1;
  if (nm > 12) { nm = 1; ny += 1; }
  const samePeriod = cy === ey && cm === em;
  const nextPeriod = cy === ny && cm === nm;
  if (!samePeriod && !nextPeriod) {
    throw gateErr('GATE_PERIOD_DRIFT', '当前账期 ' + qy.kjnd + '-' + qy.kjqj + ' 既不是申报期 ' + E.kjnd + '-' + E.kjqj + ' 也不是下一期。先把账期切回申报期或下一期再交卷');
  }
  S.period = { now: qy.kjnd + '-' + qy.kjqj, declared: E.kjnd + '-' + E.kjqj };

  // 按申报期重读申报状态（结转后 tax/report 默认查新账期，必须显式传申报期）
  await dzEnsureCrypto(fr);
  const rpt = await dzCall('/tax/report', { kjnd: String(E.kjnd), kjqj: String(E.kjqj) }, fr);
  if (!dzOk(rpt)) throw gateErr('GATE_RECHECK_DS', 'tax/report 读取失败：' + String(rpt && rpt.message).slice(0, 120));
  const rows = Array.isArray(rpt.result) ? rpt.result : [];
  const st = rows.map(x => ({ sbszId: String(x.sbszId), fs: x.fetchStatusCode, ds: x.declareStatusCode }));
  S.tax = st;
  const notDeclared = SBSZ.filter(s => {
    const row = st.find(x => x.sbszId === s);
    return !row || Number(row.ds) !== 2;
  });
  if (notDeclared.length) throw gateErr('GATE_RECHECK_DS', '这些表在申报期不是已申报态（ds=2）：' + notDeclared.join(',') + '。申报证据存在但申报态丢了，先查原因再交卷');

  // 许可 + 真点「完成任务」
  await gateRequireHook();
  await gatePermit('submit', { reason: 'gateSubmit' }, 120000, 2);
  let dialogTxt = null;
  try {
    const btn = acc.locator('button:visible').filter({ hasText: /完\s*成\s*任\s*务/ }).first();
    await btn.click();
    await sleep(1500);
    for (let i = 0; i < 5; i++) {
      const box = acc.locator('.el-message-box__wrapper:visible, .el-dialog__wrapper:visible').filter({ hasText: /完成任务|确定/ }).first();
      if (await box.count()) {
        dialogTxt = await box.evaluate(w => w.innerText.slice(0, 200)).catch(() => null);
        const ok = box.locator('button:visible').filter({ hasText: /^\s*确\s*定\s*$/ }).first();
        await ok.click();
        break;
      }
      await sleep(1200);
    }
    let done = false;
    for (let i = 0; i < 8; i++) {
      await sleep(2000);
      const t = await acc.evaluate(() => document.body.innerText).catch(() => '');
      if (/已完成/.test(t) && !/完成任务/.test(t)) { done = true; break; }
    }
    if (!done) throw gateErr('GATE_SUBMIT_UNVERIFIED', '点了「完成任务」但页面没有变成「已完成」。检查是否被 gate hook 拦截（console 里搜 CZWL_GATE）或弹窗未确认');
  } finally {
    await gatePermitClear().catch(() => null);
  }
  S.dialog = dialogTxt;
  OUT.result = 'COMPLETED';

  // 查分（评分异步，轮询到出分为止；fetchScore 定义在函数前部，幂等出口共用）
  let sc = null;
  for (let i = 0; i < 18; i++) {
    sc = await fetchScore();
    if (sc && sc.total != null) break;
    await sleep(5000);
  }
  S.score = sc && sc.total != null ? sc.total : null;
  S.cw = sc && sc.cw != null ? sc.cw : null;
  S.sw = sc && sc.sw != null ? sc.sw : null;
  S.taskName = sc && sc.taskName || '';
  S.scoreRaw = sc && sc.err ? sc.err : null;

  // 低于 60 分 → 全局锁
  const total = S.score == null ? 0 : Number(S.score);
  if (!(total >= 60)) {
    const lock = { score: total, cw: S.cw, sw: S.sw, at: new Date().toISOString(), userTaskId: task, taskName: S.taskName };
    let n = 0;
    for (const f of gateFrames()) {
      try { await f.evaluate((v) => { localStorage.setItem('__czwl_lock', v); return true; }, JSON.stringify(lock)); n++; } catch (e) { /* 跨源/已销毁的 frame 跳过 */ }
    }
    S.locked = true;
    S.lockFrames = n;
    S.msg = '本单 ' + total + ' 分 < 60：已写入全局锁。之后的申报/交卷/推游标全部被拦，先复盘（写复盘文件）再 python3 scripts/gate.py unlock --review <复盘文件> --reason "…"';
  } else {
    S.locked = false;
    S.msg = '本单 ' + total + ' 分 ≥ 60';
  }
  OUT.detail.submit = { score: S.score, cw: S.cw, sw: S.sw, locked: S.locked };
  return S;
};

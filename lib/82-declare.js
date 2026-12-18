// ==== G-DECLARE 申报唯一入口 ====
// 申报 = 评分且只有一次。declareGate 强制：账期断言 → predeclare 全过 → 页面 hook 许可 → 逐张申报
// → 读回断言白名单每张 ds=2 → 签发证据（OUT.gate.declare + 各 origin localStorage）。
// 直接 fetch /edu/tax/declare 会被 scripts/gate/page-gate.js 拦截（NO_PERMIT）。
// cfg: { targetPeriod, sbsz:[白名单 sbszId，必填], bankYe, bankYeTol, recalc, costOverride, revOverride, profitOverride }
const declareGate = async (cfg) => {
  cfg = cfg || {};
  const G = (OUT.gate = OUT.gate || {}).declare = {};
  const SBSZ = Array.isArray(cfg.sbsz) ? cfg.sbsz.map(String) : [];
  if (!SBSZ.length) throw gateErr('GATE_DECLARE_CFG', 'declareGate 必须传 sbsz 白名单（本任务要申报的 sbszId 数组），不许全量申报');

  const exe = exeTab() || accTab();
  if (!exe) throw gateErr('NO_EXE', '实训页未开');
  const qy = await qyData();
  G.qy = { qyid: String(qy.qyid), ztdm: String(qy.ztdm || ''), kjnd: String(qy.kjnd), kjqj: String(qy.kjqj) };
  if (cfg.targetPeriod != null && String(Number(qy.kjqj)) !== String(Number(cfg.targetPeriod))) {
    throw gateErr('GATE_PERIOD_MISMATCH', '当前账期 ' + qy.kjqj + ' ≠ 任务账期 ' + cfg.targetPeriod + '，先切回真实账期');
  }

  const fr = ledFrame();
  if (!fr) throw gateErr('NO_LEDGER_FRAME', '账套 frame 未找到，等账套页加载完再申报');
  if (!(await dzEnsureCrypto(fr))) throw gateErr('CJS_INJECT_FAIL', '账套 frame 注入 CryptoJS 失败');

  // 税表状态：fs=取数状态（2 已取 / 30 无需取数 / 21 需重新取数），ds=申报状态（2 已申报）
  const readTax = async () => {
    const r = await dzCall('/tax/report', { qyid: G.qy.qyid, kjnd: G.qy.kjnd, kjqj: G.qy.kjqj }, fr);
    const rows = (r && Array.isArray(r.result) ? r.result : []) || [];
    return rows.map(x => ({ sbszId: String(x.sbszId), fs: x.fetchStatusCode, ds: x.declareStatusCode, name: String(x.sbszName || x.name || '').slice(0, 24) }));
  };
  const allDeclared = (tax) => SBSZ.every(s => tax.some(t => t.sbszId === s && Number(t.ds) === 2));
  G.before = await readTax();
  const missing = SBSZ.filter(s => !G.before.some(t => t.sbszId === s));
  if (missing.length) throw gateErr('GATE_DECLARE_CFG', '白名单里的表不在本账套税表列表中：' + missing.join(',') + '（当前表：' + G.before.map(t => t.sbszId).join(',') + '）');
  G.idempotent = allDeclared(G.before);

  if (!G.idempotent) {
    const pd = await predeclare({
      targetPeriod: cfg.targetPeriod, sbsz: SBSZ, bankYe: cfg.bankYe, bankYeTol: cfg.bankYeTol,
      recalc: cfg.recalc, costOverride: cfg.costOverride, revOverride: cfg.revOverride, profitOverride: cfg.profitOverride
    });
    G.pd = pd;
    if (!pd.ok) {
      throw gateErr('GATE_PREDECLARE_FAIL', '申报前自检未通过，未发任何申报请求：' + pd.fails.join(' | ') + (pd.warns.length ? ' ｜ warns: ' + pd.warns.join(' | ') : ''));
    }
    OUT.detail.predeclare = pd;

    await gateRequireHook();
    await gatePermit('declare', { qyid: G.qy.qyid, kjnd: G.qy.kjnd, kjqj: G.qy.kjqj, sbsz: SBSZ, reason: 'declareGate' }, 120000, SBSZ.length);
    G.sent = [];
    try {
      for (const s of SBSZ) {
        const row = G.before.find(t => t.sbszId === s);
        if (row && Number(row.ds) === 2) continue;
        const r = await fr.evaluate(async ({ q, s, key }) => {
          const sig = window.CryptoJS.AES.encrypt(q.qyid, window.CryptoJS.enc.Utf8.parse(key), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
          const res = await fetch('/api/fintax/application/dz/edu/tax/declare', {
            method: 'POST', credentials: 'include',
            headers: { 'content-type': 'application/json', 'Accop-Control': sig, 'cq': q.qyid, 'YZF-Requested-With': 'ajax' },
            body: JSON.stringify({ kjnd: q.kjnd, kjqj: q.kjqj, qyId: q.qyid, sbszIds: [s] })
          });
          const txt = await res.text();
          let j = txt; try { j = JSON.parse(txt); } catch (e) {}
          return (j && typeof j === 'object') ? j : { code: '-3', message: String(txt).slice(0, 160) };
        }, { q: G.qy, s, key: DZ_KEY });
        G.sent.push({ sbszId: s, code: r.code, msg: String(r.message || r.msg || '').slice(0, 120), res: String(r.result || '').slice(0, 80) });
        if (String(r.code) !== '0') throw gateErr('GATE_DECLARE_REJECTED', s + ' code=' + r.code + ' ' + (r.message || r.msg || '') + '（已停在这里：不推游标、不交卷）');
      }
    } finally { await gatePermitClear().catch(() => null); }

    await sleep(3000);
    G.after = await readTax();
    const bad = SBSZ.filter(s => !G.after.some(t => t.sbszId === s && Number(t.ds) === 2));
    if (bad.length) throw gateErr('GATE_DECLARE_INCOMPLETE', '申报后未全部 ds=2：' + bad.join(',') + '（不推游标、不交卷）');
  }

  const rp = (G.pd && G.pd.detail && G.pd.detail.report) || {};
  const bs = rp.bs || {}, pr = rp.pr || {};
  G.declared = {
    userTaskId: GATE_TASK(), qyid: G.qy.qyid, ztdm: G.qy.ztdm, kjnd: G.qy.kjnd, kjqj: G.qy.kjqj, sbsz: SBSZ,
    idempotent: !!G.idempotent,
    pd: {
      ok: G.idempotent ? null : G.pd.ok,
      fails: G.idempotent ? [] : G.pd.fails, warns: G.idempotent ? [] : G.pd.warns,
      overrides: [].concat(cfg.costOverride ? ['costOverride:' + cfg.costOverride] : [], cfg.revOverride ? ['revOverride:' + cfg.revOverride] : [], cfg.profitOverride ? ['profitOverride:' + cfg.profitOverride] : []),
      tax: G.after || G.before,
      bs: { C6: bs.C6, C20: bs.C20, C34: bs.C34, C35: bs.C35, C36: bs.C36, inv: bs.inv, ar: bs.ar, adv: bs.adv },
      pr: { sheet: pr.sheet, rev: pr.rev, cost: pr.cost }
    },
    at: new Date().toISOString()
  };
  const ev = JSON.stringify(G.declared);
  await gateFrames().reduce((p, f) => p.then(() => f.evaluate(v => { try { localStorage.setItem('__czwl_gate_declared_' + JSON.parse(v).userTaskId, v); } catch (e) {} return true; }, ev).catch(() => false)), Promise.resolve());
  return G.declared;
};

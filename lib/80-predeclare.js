// ==== 80-predeclare.js ====
// 申报前强阻断守卫（2026-12-07 新增）。客户红线：每一单必须 60 分以上，申报即冻结、无二次机会。
// 教训来源：CJF013 财报表带红色「校验失败」申报（fs=30 接口值掩盖）sw 只拿 26.25；货币资金 -21,871.65；
//           CJC043 存货全额挂账利润表无营业成本行；ZJC012 企所税 5%/25% 口径波动未比对。
// 本函数只读数据 + 触发报表重算，不做任何写操作，可反复跑；任何 FAIL 都必须先修再申报。
// 用法（步骤内）：
//   const pd = await predeclare({ targetPeriod:'3', sbsz:['3200010001',...], bankYe:3098.71 });
//   if (!pd.ok) throw new Error('PREDECLARE_FAIL ' + pd.fails.join(' | '));
// cfg 可选项：
//   targetPeriod  账期守卫（数字或字符串，与 qyData().kjqj 比数值）
//   sbsz          允许申报的税表白名单，白名单外多表 fail（非居民所得等要先删）
//   bankYe        附件对账单期末余额；传入则与报表货币资金比对（差值只 warn，含期初现金时正常）；
//                 货币资金为负但与 bankYe 一致（≤bankYeTol，默认 1）时 CASH_NEGATIVE 降级 warn
//                 （BANK_NEGATIVE_PER_ATTACHMENT：附件期末余额本身为负是业务事实，判据见 _reviews/2026-12-08-CJF024-ymq-cashneg-bankye.md）
//   recalc        默认 true：进会计报表页点「重新计算」刷新报表数；传 false 跳过
// 收入/成本检查是数据驱动的（没有人工关闭开关，只有带书面理由的 override，会写进证据供验收标红）：
//   营业收入 ≤ 0 且资产负债表有应收账款/预收账款余额 → fail REVENUE_ZERO_WITH_RECEIVABLE
//     （销项凭证未生成或收入落了预收，CJF013 实证）；无应收/预收则只 warn（纯薪酬型单无收入属正常，2.7/2.8 满分实证）
//   有存货、有营业收入、营业成本 ≤ 0 → fail COST_ZERO（销售成本未结转，CJC043/CJF013/ZJC012 扣分主因）；
//     无存货的单不检查。逃生口：costOverride:"<书面理由>" / revOverride:"<书面理由>"
const predeclare = async (cfg) => {
  cfg = cfg || {};
  const out = { ok: false, fails: [], warns: [], detail: {} };
  const num = (v) => { const n = Number(String(v == null ? '' : v).replace(/[,，\s]/g, '')); return isFinite(n) ? n : null; };

  const exe = exeTab() || accTab();
  if (!exe) { out.fails.push('NO_EXE 实训页未开'); return out; }
  await exe.bringToFront().catch(() => {});
  const qy = await qyData();
  out.detail.qy = { qyid: qy.qyid, kjnd: qy.kjnd, kjqj: qy.kjqj };
  if (cfg.targetPeriod != null && String(Number(qy.kjqj)) !== String(Number(cfg.targetPeriod))) {
    out.fails.push('PERIOD_MISMATCH cur=' + qy.kjqj + ' want=' + cfg.targetPeriod);
    return out;
  }

  // --- A. tax/report：fs 必须全 2/30；白名单外多表 fail ---
  const fr = ledFrame();
  if (!fr) { out.fails.push('NO_LEDGER_FRAME'); return out; }
  const rpt = await dzCall('/tax/report', { qyid: qy.qyid, kjnd: String(qy.kjnd), kjqj: String(qy.kjqj) }, fr)
    .catch(e => ({ err: String(e).slice(0, 80) }));
  const rows = (rpt && rpt.result) || [];
  if (!rows.length) { out.fails.push('TAX_REPORT_EMPTY 税表列表为空，先跑取数'); }
  else {
    out.detail.tax = rows.map(x => ({ sbszId: String(x.sbszId), fs: x.fetchStatusCode, ds: x.declareStatusCode, name: String(x.sbszName || x.name || '').slice(0, 24) }));
    for (const t of out.detail.tax) {
      if (!(Number(t.fs) === 2 || Number(t.fs) === 30)) out.fails.push('FS_BAD ' + t.sbszId + ' fs=' + t.fs + '（21=需重新取数，重取后再申报）');
    }
    if (Array.isArray(cfg.sbsz) && cfg.sbsz.length) {
      const wl = cfg.sbsz.map(String);
      const extra = out.detail.tax.filter(t => !wl.includes(t.sbszId));
      if (extra.length) out.fails.push('EXTRA_TAX_TABLE ' + extra.map(t => t.sbszId + ':' + t.name).join(',') + '（白名单外多表，非居民所得等先删）');
    }
  }

  // --- B. 税务报表页 UI「校验失败」检查（fs=30 掩盖校验失败，CJF013 实证）---
  const findSwbb = () => exe.frames().filter(isLedFrame).find(f => /ledger\/tjbb\/swbb/.test(f.url()));
  let sw = findSwbb();
  if (!sw) {
    for (const f of exe.frames().filter(isLedFrame)) {
      await f.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001040').catch(() => {});
    }
    for (let i = 0; i < 25 && !sw; i++) { await sleep(1000); sw = findSwbb(); }
  }
  if (!sw) {
    out.fails.push('SWBB_FRAME_NOT_FOUND 税务报表页打不开=无法验证校验状态，不许申报');
  } else {
    await sleep(4000);
    const swtxt = await sw.evaluate(() => (document.body.innerText || '')).catch(() => '');
    out.detail.swbb = { checkFail: /校验失败/.test(swtxt), hasStatusCol: /取数状态|校验状态/.test(swtxt), len: swtxt.length };
    if (out.detail.swbb.checkFail) out.fails.push('TAX_UI_CHECK_FAIL 税务报表页存在「校验失败」表（fs 接口值看不到它），先修数据再申报');
    if (swtxt.length < 200) out.warns.push('SWBB_TEXT_SHORT 税务报表页文本过少（len=' + swtxt.length + '），可能未渲染，人工复核');
  }

  // --- C/D/F. 会计报表数字：平衡 / 货币资金非负 / 收入>0 / 成本>0 ---
  const findAR = () => exe.frames().filter(isLedFrame).find(f => /ledger\/accountReport/.test(f.url()));
  let ar = findAR();
  if (!ar) {
    for (const f of exe.frames().filter(isLedFrame)) {
      await f.evaluate(id => { const el = document.getElementById(id); if (el) el.click(); }, '114001039').catch(() => {});
    }
    for (let i = 0; i < 30 && !ar; i++) { await sleep(1000); ar = findAR(); }
  }
  if (!ar) { out.fails.push('AR_FRAME_NOT_FOUND 会计报表页打不开'); return out; }
  if (cfg.recalc !== false) {
    await ar.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const bs = [...document.querySelectorAll('button')].filter(b => nz(b.textContent).includes('重新计算') && b.offsetWidth > 0);
      if (bs.length) bs[0].click();
    }).catch(() => {});
    await sleep(8000);
  }
  const box = await ar.evaluate(async (a) => {
    const C = window.CryptoJS;
    if (!C) return { err: 'NO_CJS' };
    const sig = v => C.AES.encrypt(v, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig(a.qyid), 'cq': a.qyid, 'YZF-Requested-With': 'ajax', 'Authorization': 'bearer ' + (window.token || '') };
    const u = '/api/fintax/application/dz/account/kjbb/queryBoxId?kjnd=' + a.kjnd + '&kjqj=' + a.kjqj + '&qyid=' + a.qyid + '&xzqhid=32';
    const r = await fetch(u, { method: 'GET', headers: H, credentials: 'include' }).then(x => x.json()).catch(e => ({ err: String(e) }));
    return (r && r.result) || r;
  }, { qyid: qy.qyid, kjnd: qy.kjnd, kjqj: qy.kjqj }).catch(e => ({ err: String(e).slice(0, 80) }));
  if (!box || !box.boxId) { out.fails.push('NO_BOXID 会计报表取不到 boxId ' + JSON.stringify(box).slice(0, 120)); return out; }
  const rep = exe.frames().find(f => /report\.yunzhangfang\.com/.test(f.url()));
  if (!rep) { out.fails.push('REPORT_FRAME_NOT_FOUND 报表渲染 frame 不存在'); return out; }
  const token = await exe.evaluate(() => localStorage.access_token || localStorage.accessToken || '').catch(() => '');
  const data = await rep.evaluate(async (a) => {
    const r = await fetch('/edu/reportDesigner/reportBox/getTemplateData', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boxId: a.boxId, kjnd: a.kjnd, kjqj: a.kjqj, qyId: a.qyid, access_token: a.token })
    }).then(x => x.json()).catch(e => ({ err: String(e) }));
    const cr = (r && r.result && r.result.rptCellResult) || null;
    const sheets = cr ? Object.keys(cr) : [];
    const num2 = v => { const n = Number(String(v == null ? '' : v).replace(/[,，\s]/g, '')); return isFinite(n) ? n : null; };
    // 行定位：优先 location（C=本期/期末，G=年初），缺了按行名文本兜底
    const bsArr = cr && cr['资产负债表'];
    const bs = { raw: null };
    if (Array.isArray(bsArr) && bsArr.length) {
      bs.raw = bsArr.length;
      const colMax = (re) => {
        // 资产总计 = 指定列（默认 C=期末）中行号最大的非空非零数值行——模板行位无关（初级 C20/中级 C36 都兼容）
        // 跳过 0：渲染中途的 box 可能带出尾部 0 值行（合计行本身恒非零）
        // 2026-12-07 CJF001-ymq 盲区修复：纯薪酬无期初账套的合计行真实为 0（资产 0 = 负债 8000 + 权益 -8000），
        // 此时「最大非零行」会落在权益合计（G35=-8000）→ 结构性误报 BS_UNBALANCE。修正：若「含 0 的最大行号」
        // 大于「最大非零行号」且紧邻（≤2 行，即尾部 0 是紧接总计行的真实合计），总计应取 0。
        // 2026-12-07 CJB003-ymq 反例修复：尾部 0 行远离总计行（>2 行，渲染垃圾）时取最大非零——
        // 初级账套（货款+流水大额账套）C36=1543690.78 后跟远端 0 行曾被误判资产 0。
        let best = null;
        let maxAll = null;
        for (const c of bsArr) {
          const loc = String(c.location || '');
          const m = loc.match(re);
          if (!m) continue;
          const n = num2(c.value);
          if (n == null) continue;
          const rowNo = Number(m[1]);
          if (maxAll == null || rowNo > maxAll.rowNo) maxAll = { rowNo, n };
          if (n === 0) continue;
          if (best == null || rowNo > best.rowNo) best = { rowNo, n };
        }
        if (maxAll && maxAll.n === 0 && (!best || maxAll.rowNo - best.rowNo <= 2)) return 0;
        return best ? best.n : (maxAll ? maxAll.n : null);
      };
      for (const c of bsArr) {
        const loc = String(c.location || '');
        if (/^C(6|20|34|35|36)$/.test(loc)) bs[loc] = num2(c.value);
      }
      const byName = (re) => {
        const cells = bsArr.filter(x => re.test(String(x.rowName || x.name || x.title || x.text || '')));
        for (const c of cells) { const n = num2(c.value); if (n != null) return n; }
        return null;
      };
      if (bs.C6 == null) bs.C6 = byName(/货币资金/);
      // 资产总计/负债和权益总计：初级模板 C36/G36（本单 13 步实测），老模板 C20。
      // colMax 的「最大行号」假设在 rptCellResult 混入多表 cell（C39=增值税税款等）时崩坏（CJB003-ymq），
      // 改为已知行位优先（C36/G36 → C20 → byName → colMax 原语义兜底）。
      bs.assetTotal = bs.C36 != null && bs.C36 !== 0 ? bs.C36 : (bs.C20 != null && bs.C20 !== 0 ? bs.C20 : colMax(/^C(\d+)$/));
      // 负债+权益总计取 G 列同级行（G36/G20）
      const g36 = num2((bsArr.find(c => c.location === 'G36') || {}).value);
      const g20 = num2((bsArr.find(c => c.location === 'G20') || {}).value);
      bs.leTotal = g36 != null && g36 !== 0 ? g36 : (g20 != null && g20 !== 0 ? g20 : colMax(/^G(\d+)$/));
      // 2026-12-11 GJF019（6.1-wyx）盲区修复：高级模板合计行在 43 行（C43/G43），C 列 colMax 会错拿
      // 更大行号的净值类行（C47=固定资产净值 542941.31）→ assetTotal 虚小 → BS_UNBALANCE 假警报。
      // 修法：资产负债表左右栏合计同行配对是全模板通用结构——若 G 列最大非零行号在 C 列同行也有非零值
      // 且两值相等（±0.01），直接配对采信（初级 C36/G36、中级同行为有值时此分支不触发，零回归）。
      {
        const gMax = (() => { let b = null; for (const c of bsArr) { const m = String(c.location || '').match(/^G(\d+)$/); if (!m) continue; const n = num2(c.value); if (n == null || n === 0) continue; const rn = Number(m[1]); if (b == null || rn > b.rowNo) b = { rowNo: rn, n }; } return b; })();
        const cPair = gMax ? num2((bsArr.find(c => c.location === 'C' + gMax.rowNo) || {}).value) : null;
        if (gMax && cPair != null && cPair !== 0 && Math.abs(cPair - gMax.n) <= 0.01) {
          bs.assetTotal = cPair;
          bs.leTotal = gMax.n;
          bs.pairRow = gMax.rowNo;
        }
      }
      if (bs.C20 == null) bs.C20 = byName(/资产总计|资产合计/);
      if (bs.C34 == null) bs.C34 = byName(/负债总计|负债合计/);
      if (bs.C35 == null) bs.C35 = byName(/所有者权益合计|权益合计/);
      if (bs.C36 == null) bs.C36 = byName(/负债和所有者权益|负债及所有者权益/);
      // 数据驱动的收入/成本判定要用：存货、应收账款、预收账款的期末余额（优先 C 列）
      const rowC = (re) => {
        const cells = bsArr.filter(x => re.test(String(x.rowName || x.name || x.title || x.text || '').trim()));
        const c = cells.find(x => /^C/.test(String(x.location || ''))) || cells[0];
        return c ? num2(c.value) : null;
      };
      bs.inv = rowC(/^存货/);
      bs.ar = rowC(/^应收账款/);
      bs.adv = rowC(/^(预收账款|预收款项)/);
    }
    const prName = sheets.find(s => /利润表/.test(s) && !/季/.test(s)) || sheets.find(s => /利润表/.test(s)) || null;
    const prArr = prName && Array.isArray(cr[prName]) ? cr[prName] : null;
    const pr = { sheet: prName, rev: null, cost: null, anyVal: 0, sampleKey: '' };
    const countVal = (arr) => (arr || []).filter(c => { const n = num2(c.value); return n != null && n !== 0; }).length;
    if (prArr && prArr.length && countVal(prArr) === 0) {
      // 月报 sheet 全 0（季报重算后月报快照被清）——回退季报 sheet
      const qName = sheets.find(s => /利润表季报/.test(s));
      if (qName && Array.isArray(cr[qName]) && countVal(cr[qName]) > 0) { pr.sheet = qName + '（月报快照全0回退）'; prArr.splice(0, prArr.length, ...cr[qName]); }
    }
    if (prArr && prArr.length) {
      pr.sampleKey = Object.keys(prArr[0] || {}).join(',').slice(0, 80);
      const rowVal = (re) => {
        const cells = prArr.filter(x => re.test(String(x.rowName || x.name || x.title || x.text || '')));
        for (const c of cells) { const n = num2(c.value); if (n != null) return n; }
        return null;
      };
      pr.rev = rowVal(/营业收入/);
      pr.cost = rowVal(/营业成本/);
      for (const c of prArr) { const n = num2(c.value); if (n) pr.anyVal += Math.abs(n); }
    }
    return { code: r && r.code, sheets: sheets, bs: bs, pr: pr };
  }, { boxId: box.boxId, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid, token }).catch(e => ({ err: String(e).slice(0, 80) }));
  out.detail.report = data;
  if (!data || data.err) { out.fails.push('REPORT_DATA_FAIL 读不到报表数据 ' + JSON.stringify(data).slice(0, 120)); return out; }
  const bs = data.bs || {};
  const asset = bs.assetTotal != null ? bs.assetTotal : bs.C20;
  const le = bs.leTotal != null ? bs.leTotal : bs.C36;
  if (asset == null) {
    out.fails.push('REPORT_EMPTY 资产负债表读不到资产总计（sheet 未渲染/取数为空）——报表数字读不到不许申报，先修渲染');
  } else {
    const liab = bs.C34, eq = bs.C35, cash = bs.C6;
    if (le != null && Math.abs(asset - le) > 0.01) out.fails.push('BS_UNBALANCE 资产 ' + asset + ' ≠ 负债+权益 ' + le);
    else if (liab != null && eq != null && Math.abs(liab + eq - asset) > 0.01) out.warns.push('BS_SEG 负债' + liab + '+权益' + eq + '≠资产' + asset + '（行位口径差异，人工复核）');
    if (cash != null && cash < 0) {
      const yeTol = cfg.bankYeTol != null ? cfg.bankYeTol : 1;
      const yeMatches = cfg.bankYe != null && Math.abs(cash - cfg.bankYe) <= yeTol;
      if (yeMatches) {
        out.warns.push('BANK_NEGATIVE_PER_ATTACHMENT 货币资金 ' + cash + ' < 0，但与附件对账单期末余额 ' + cfg.bankYe + ' 一致（tol ' + yeTol + '）：流水净支出额超期初是附件业务事实，负数=忠实导入而非做账缺陷（判据复盘 _reviews/2026-12-08-CJF024-ymq-cashneg-bankye.md），降级放行');
      } else {
        out.fails.push('CASH_NEGATIVE 货币资金 ' + cash + ' < 0（对账单余额列被丢/资金负数，CJF013 sw 崩实证）——先修银行/现金账；确属附件期末余额本身为负时申报 cfg 传 bankYe=附件期末余额（差值≤tol 才降级）');
      }
    }
    if (cfg.bankYe != null && cash != null && Math.abs(cash - cfg.bankYe) > (cfg.bankYeTol != null ? cfg.bankYeTol : 1)) {
      out.warns.push('CASH_VS_BANKEYE 货币资金 ' + cash + ' vs 附件期末余额 ' + cfg.bankYe + '（差 ' + (cash - cfg.bankYe).toFixed(2) + '；含期初现金或应收未收属正常，人工复核）');
    }
    const pr = data.pr || {};
    if (!pr.sheet) out.fails.push('NO_PROFIT_SHEET 利润表 sheet 不存在');
    else {
      if (!pr.anyVal && cfg.profitOverride) out.warns.push('PROFIT_OVERRIDE 利润表快照全 0；已用 profitOverride 放行：' + cfg.profitOverride + '（写入证据，验收标红。快照渲染层读空≠账面无利润，须以资产负债表未分配利润行交叉验证账面利润）');
      else if (!pr.anyVal) out.fails.push('PROFIT_EMPTY 利润表全 0（损益未结转？先跑结转）');
      const rev = pr.rev, cost = pr.cost;
      const hasInv = bs.inv != null && bs.inv > 0;
      const hasAr = (bs.ar != null && bs.ar > 0) || (bs.adv != null && bs.adv > 0);
      // 收入：有应收/预收却无营业收入 = 销项凭证未生成或收入落了预收（CJF013 实证）；纯薪酬单无收入属正常（2.7/2.8 满分实证）
      if (rev == null) out.warns.push('REV_ROW_NOT_FOUND 利润表未定位「营业收入」行（cell 字段样本: ' + pr.sampleKey + '），人工确认');
      else if (!(rev > 0)) {
        if (!hasAr) out.warns.push('REVENUE_ZERO 营业收入 ' + rev + ' ≤ 0 且无应收/预收余额（纯薪酬型单正常，2.7/2.8 满分实证）');
        else if (cfg.revOverride) out.warns.push('REVENUE_OVERRIDE 有应收/预收余额但营业收入 ' + rev + '（应收 ' + bs.ar + ' / 预收 ' + bs.adv + '）；已用 revOverride 放行：' + cfg.revOverride + '（写入证据，验收标红）');
        else out.fails.push('REVENUE_ZERO_WITH_RECEIVABLE 营业收入 ' + rev + ' ≤ 0，但应收账款 ' + bs.ar + ' / 预收 ' + bs.adv + ' 有余额：销项凭证未生成或收入落了预收（CJF013 扣分实证），先修；确认模板真无收入才用 revOverride:"<书面理由>"');
      }
      // 成本：有存货、有收入、却无营业成本 = 销售成本未结转（CJC043/CJF013/ZJC012 扣分主因）；无存货的单不检查
      if (bs.inv == null) out.warns.push('INVENTORY_ROW_NOT_FOUND 资产负债表未定位「存货」行，成本结转无法自动判定，人工确认');
      if (cost == null) out.warns.push('COST_ROW_NOT_FOUND 利润表未定位「营业成本」行（cell 字段样本: ' + pr.sampleKey + '），人工确认成本结转是否已做');
      else if (!(cost > 0)) {
        if (!(rev > 0 && hasInv)) out.warns.push('COST_ZERO_NO_INVENTORY 营业成本 ' + cost + ' ≤ 0，但无存货或无收入，不检查成本结转');
        else if (cfg.costOverride) out.warns.push('COST_OVERRIDE 有存货 ' + bs.inv + ' 且营业收入 ' + rev + '，但营业成本 ' + cost + ' ≤ 0；已用 costOverride 放行：' + cfg.costOverride + '（写入证据，验收标红）');
        else out.fails.push('COST_ZERO 有存货 ' + bs.inv + ' 且营业收入 ' + rev + '，但营业成本 ' + cost + ' ≤ 0：销售成本未结转（CJC043/CJF013/ZJC012 扣分主因），先按附件真实数据做销售成本结转；确认模板真无成本才用 costOverride:"<书面理由>"');
      }
    }
  }

  // --- H. 企所税口径提醒（不阻断，供与上轮信号/政策口径比对）---
  if (out.detail.tax && out.detail.tax.some(t => t.sbszId === '3200020003')) {
    out.warns.push('QYSJ_PRESENT 存在企所税A类季报表：申报前把其税款/利润额与上轮申报信号或政策口径比对（ZJC012 5% vs 25% 教训），确认口径再申报');
  }
  out.ok = out.fails.length === 0;
  return out;
};

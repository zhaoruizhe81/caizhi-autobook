// CZWL 页面内硬门：经 playwright-cli `browser.initScript` 注入每个 frame，
// 在任何页面脚本之前包装 fetch / XHR，拦截「申报 / 交卷 / 推游标」三类写请求。
// 无有效许可（permit）一律不发请求；放行与拦截都写审计日志。
// 幂等：重复注入直接返回。内部异常一律放行并记 ERROR（绝不弄坏平台页面）。
(() => {
  if (window.__czwlGate) return;
  const V = '1';
  const K = { log: '__czwl_gate_log', permit: '__czwl_permit', lock: '__czwl_lock' };
  // 只精确匹配「会改变评分/进度」的请求；tax/declare/ 下的查询/配置类接口不在此列
  const RULES = [
    { act: 'declare', re: /\/edu\/tax\/declare(\?|#|$)/ },
    { act: 'declare', re: /\/tax\/declare\/batch(\?|#|$)/ },
    { act: 'declare', re: /\/tax\/declare\/retryByGsId(\?|#|$)/ },
    { act: 'submit', re: /\/usertask\/complete\/task/ },
    { act: 'cursor', re: /\/cxzstudenttaskrecord\/update\/case\/task\/next/ },
  ];
  const match = (url) => {
    const u = String(url || '');
    for (const r of RULES) if (r.re.test(u)) return r;
    return null;
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    ok() { try { localStorage.setItem(K.log + '_p', '1'); localStorage.removeItem(K.log + '_p'); return true; } catch (e) { return false; } },
  };
  const log = (e) => {
    try {
      const arr = JSON.parse(store.get(K.log) || '[]');
      arr.push(Object.assign({ t: new Date().toISOString() }, e));
      while (arr.length > 300) arr.shift();
      store.set(K.log, JSON.stringify(arr));
    } catch (err) { /* 日志失败不影响判定 */ }
  };
  const HINT = {
    declare: '先跑 declareGate()（内置 predeclare 全过才会发许可）',
    submit: '先跑 gateSubmit()（需要本单申报证据 + 复核通过）',
    cursor: '步骤 OUT.result 必须先为 DONE/COMPLETED 再 cursorNext()；跳步必须 cursorNext({force:true, reason:"书面理由"})',
  };
  // 返回 null = 放行；否则返回拦截原因
  const gate = (act, url, body) => {
    let p = null, why = null;
    try {
      const lk = store.get(K.lock);
      if (lk) {
        let sc = ''; try { sc = JSON.parse(lk).score; } catch (e) { /* ignore */ }
        why = 'LOCKED(上一单 ' + sc + ' 分，未复盘解锁)';
      } else if (!store.ok()) {
        why = 'STORAGE_UNAVAILABLE';
      } else {
        p = JSON.parse(store.get(K.permit) || 'null');
        if (!p) why = 'NO_PERMIT';
        else if (p.scope !== act) why = 'SCOPE_MISMATCH(许可是 ' + p.scope + ')';
        else if (!(Date.now() < p.exp)) why = 'PERMIT_EXPIRED';
        else if (!(p.uses > 0)) why = 'PERMIT_USED_UP';
        else why = checkBody(act, p, body);
      }
    } catch (e) { log({ act, url: String(url).slice(0, 120), ok: true, why: 'ERROR:' + String(e).slice(0, 80) }); return null; }
    if (why) {
      log({ act, url: String(url).slice(0, 120), ok: false, why, permit: p ? { scope: p.scope, task: p.task, reason: p.reason, at: p.at } : null });
      try { console.error('[CZWL_GATE] 已拦截 ' + act + '：' + why + '。' + (HINT[act] || '')); } catch (e) { /* ignore */ }
      return why;
    }
    p.uses -= 1;
    store.set(K.permit, JSON.stringify(p));
    log({ act, url: String(url).slice(0, 120), ok: true, why: 'ALLOW', permit: { scope: p.scope, task: p.task, qyid: p.qyid, kjqj: p.kjqj, sbsz: p.sbsz, reason: p.reason, at: p.at, left: p.uses } });
    return null;
  };
  // 请求体必须与许可指向同一账套/同一期/同一批税表
  const checkBody = (act, p, body) => {
    let b = body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
    if (!b || typeof b !== 'object') return act === 'submit' ? null : 'BODY_UNPARSED';
    if (act === 'declare') {
      if (String(b.qyId) !== String(p.qyid)) return 'QYID_MISMATCH';
      if (Number(b.kjqj) !== Number(p.kjqj)) return 'KJQJ_MISMATCH';
      if (Number(b.kjnd) !== Number(p.kjnd)) return 'KJND_MISMATCH';
      const ids = Array.isArray(b.sbszIds) ? b.sbszIds : (b.sbszId != null ? [b.sbszId] : null);
      if (!ids || !ids.length) return 'SBSZ_MISSING';
      if (!ids.every((s) => (p.sbsz || []).map(String).includes(String(s)))) return 'SBSZ_NOT_IN_PERMIT';
      return null;
    }
    if (act === 'cursor') {
      const t = b.classTaskId != null ? b.classTaskId : b.userTaskId;
      if (String(t) !== String(p.task)) return 'TASK_MISMATCH';
      return null;
    }
    if (b.userTaskId != null && String(b.userTaskId) !== String(p.task)) return 'TASK_MISMATCH';
    return null;
  };

  const wrapFetch = () => {
    const f = window.fetch;
    if (typeof f !== 'function') return;
    window.fetch = function (input, init) {
      try {
        let url, body;
        if (input && typeof input === 'object' && typeof input.url === 'string') { url = input.url; body = init && init.body != null ? init.body : null; }
        else { url = String(input); body = init ? init.body : undefined; }
        const r = match(url);
        if (r) {
          const why = gate(r.act, url, body);
          if (why) return Promise.reject(new Error('CZWL_GATE: ' + r.act + ' 被拦截：' + why));
        }
      } catch (e) { /* 判定异常不阻拦普通请求 */ }
      return f.apply(this, arguments);
    };
  };
  const wrapXHR = () => {
    const P = XMLHttpRequest.prototype, o = P.open, s = P.send;
    P.open = function (m, u) { try { this.__czwlRule = match(u); this.__czwlUrl = String(u); } catch (e) { /* ignore */ } return o.apply(this, arguments); };
    P.send = function (b) {
      try {
        if (this.__czwlRule) {
          const why = gate(this.__czwlRule.act, this.__czwlUrl, b);
          if (why) {
            const self = this, err = new Error('CZWL_GATE: ' + this.__czwlRule.act + ' 被拦截：' + why);
            setTimeout(() => { try { if (typeof self.onerror === 'function') self.onerror(err); self.dispatchEvent(new Event('error')); } catch (e) { /* ignore */ } }, 0);
            return;
          }
        }
      } catch (e) { /* ignore */ }
      return s.apply(this, arguments);
    };
  };
  wrapFetch(); wrapXHR();
  window.__czwlGate = { v: V, at: Date.now(), top: window.top === window, href: location.href.slice(0, 80) };
})();

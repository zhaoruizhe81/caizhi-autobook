async page => {
  // GJF029-p4 / 15-银行批量补充（ZJG016/15 改：工资行参数化浮层段）
  // 附件 3 规则：收入→收销售款/应收账款（15 笔）；支出→付采购款/应付账款（6 笔货款）；支出+工资→支付工资/应付职工薪酬_职工工资（1 笔）。
  const CONFIG = {
    stepNo: 14, name: '2213-银行批量补充', menuId: '114001014',
    incType: '收销售款', incParent: '应收账款',
    expType: '付采购款', expParent: '应付账款',
    expRows: ['河北敬业精密制管', '成都夏鑫钢铁', '成都津舜钢管', '成都兴福鑫贸易', '成都信德利物资', '天津市友发德众钢管'],
    salaryRows: [{ kw: '工资', search: '支付工资', pick: '职工工资' }],
    expectUnAfter: 0,
    /*__CZWL_CONFIG__*/
  };
  /*__CZWL_LIB__*/
  OUT.stepNo = CONFIG.stepNo; OUT.name = CONFIG.name; OUT.detail = {};
  const cur = await cursorGet();
  if ((cur.done || cur.sort > CONFIG.stepNo) && !CONFIG.doOnly) { OUT.result = 'SKIPPED'; OUT.detail = { at: cur.sort || 'done' }; return OUT; }
  if (cur.sort < CONFIG.stepNo) throw new Error('BLOCKED at sort=' + cur.sort);
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  await closeNote(exe);
  const qy = await qyData();
  if (Number(qy.kjqj) !== Number(CONFIG.targetPeriod)) throw new Error('PERIOD_MISMATCH ' + JSON.stringify(qy));
  const leds = () => exe.frames().filter(isLedFrame);
  const pathOf = f => { try { return new URL(f.url()).pathname; } catch (e) { return ''; } };
  const shellF = () => leds().find(f => pathOf(f) === '/ledger/static/fund/bank2.html') || null;
  const bankF = () => leds().filter(f => pathOf(f) === '/static/fund/bank2.html').pop() || null;
  if (!bankF() || !shellF()) {
    await menuGo({ submenu: '资金', itemId: CONFIG.menuId, waitRe: /bank2/, ms: 25000 }).catch(() => {});
    for (let i = 0; i < 15 && !(bankF() && shellF()); i++) await sleep(1000);
  }
  if (!bankF() || !shellF()) throw new Error('NO_BANK_PAGE');
  await sleep(1500);
  const sf = shellF();

  const wizState = () => sf.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && nz(((x.querySelector('.ant-modal-title') || {}).innerText)) === '批量补充')[0];
    if (!w) return null;
    const trs = [...w.querySelectorAll('tbody tr')];
    return { head: (w.innerText || '').replace(/\s+/g, ' ').slice(0, 60), rows: trs.length, un: trs.filter(tr => /未补充/.test(tr.innerText)).length, checked: [...w.querySelectorAll('tbody tr input[type=checkbox]')].filter(c => c.checked).length };
  });
  const openWiz = async () => {
    let st = await wizState();
    if (st) return st;
    await bankF().evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const els = [...document.querySelectorAll('a, button, span, div')].filter(e => e.offsetParent !== null && nz(e.innerText) === '批量补充');
      if (els.length) els[els.length - 1].click();
    });
    for (let i = 0; i < 12 && !st; i++) { await sleep(1000); st = await wizState(); }
    if (!st) throw new Error('NO_WIZARD');
    return st;
  };
  const clickWizText = (text, inWizard) => sf.evaluate((a) => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    let ws = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && nz(x.innerText));
    if (a.inWizard) ws = ws.filter(x => nz(((x.querySelector('.ant-modal-title') || {}).innerText)) === '批量补充');
    const w = ws[ws.length - 1];
    if (!w) return 'NO_W';
    const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === a.text && x.offsetWidth > 0);
    if (!b) return 'NO_BTN:' + a.text;
    const r = b.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 5, clientY: r.y + 5 }));
    return 'OK';
  }, { text, inWizard });
  const switchSide = (side) => sf.evaluate((sd) => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && nz(((x.querySelector('.ant-modal-title') || {}).innerText)) === '批量补充')[0];
    if (!w) return 'NO_W';
    const radio = [...w.querySelectorAll('label.ant-radio-button-wrapper')].find(x => nz(x.innerText) === sd);
    if (radio) { radio.click(); return 'RADIO'; }
    const t = [...w.querySelectorAll('.ant-tabs-tab, [role=tab], span')].find(x => nz(x.innerText) === sd);
    if (!t) return 'NO_TAB:' + sd;
    t.click();
    return 'TAB';
  }, side);

  // ===== 收入轮（全选）=====
  const st0 = await openWiz();
  OUT.detail.init = st0;
  await switchSide('收入');
  await sleep(1500);
  const sInc = await wizState();
  OUT.detail.rounds = [{ side: '收入', before: sInc && sInc.un }];
  if (sInc && sInc.un > 0) {
    // 收入轮先勾全部未补充行（0 行勾选时「批量创建往来」弹层不开）
    await sf.evaluate(() => {
      const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && /批量补充/.test(((x.querySelector('.ant-modal-title') || {}).innerText || '')))[0];
      if (!w) return;
      [...w.querySelectorAll('tbody tr')].forEach(tr => {
        if (!/未补充/.test(tr.innerText)) return;
        const cb = tr.querySelector('input[type=checkbox]');
        if (cb && !cb.checked) cb.click();
      });
    });
    await sleep(900);
    const r = await clickWizText('批量创建往来', true);
    if (r !== 'OK') throw new Error('NO_BATCH_CREATE_BTN_INC');
    const bcModal = sf.locator('.ant-modal-wrap:visible').filter({ has: sf.locator('.ant-modal-title', { hasText: '批量创建' }) }).last();
    await bcModal.waitFor({ timeout: 15000 });
    await sleep(1500);
    const eb = bcModal.locator('.edit-bc').first();
    try { await eb.click({ timeout: 5000 }); } catch (e) { await eb.evaluate(el => el.click()).catch(() => {}); }
    await sleep(1800);
    const inp = sf.locator('.brd-drp-overlay input.ant-select-selection-search-input').last();
    if (!(await inp.count())) throw new Error('NO_BC_SEARCH_INC');
    await inp.click({ timeout: 4000 }).catch(() => {});
    await inp.fill(CONFIG.incType);
    await sleep(1600);
    const pick = async (text, exact) => {
      const res = await sf.evaluate((a) => {
        const dds = [...document.querySelectorAll('.ant-select-dropdown')].filter(d => getComputedStyle(d).display !== 'none');
        const d = dds[dds.length - 1];
        const opts = d ? [...d.querySelectorAll('.ant-select-item-option')] : [];
        const o = a.exact ? opts.find(x => (x.innerText || '').trim() === a.text) : opts.find(x => (x.innerText || '').trim().includes(a.text));
        if (!o) return { ok: false, cands: opts.map(x => (x.innerText || '').trim()).slice(0, 15) };
        o.click();
        return { ok: true, text: (o.innerText || '').trim() };
      }, { text, exact: !!exact });
      if (!res.ok) throw new Error('OPT_NOT_FOUND ' + text + ' | ' + (res.cands || []).join(' / '));
      return res.text;
    };
    const one = await pick(CONFIG.incType, false);
    await sleep(2200);
    const two = await pick(CONFIG.incParent, true);
    await sleep(1500);
    await sf.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const ws = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText));
      const w = ws[ws.length - 1];
      if (!w) return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (b) b.click();
    });
    await sleep(5000);
    const afterInc = await wizState();
    OUT.detail.rounds.push({ side: '收入', one, two, after: afterInc && afterInc.un });
  }

  // ===== 支出轮（expRows 指定 6 笔货款，工资行不勾）=====
  await switchSide('支出');
  await sleep(1500);
  const sExp = await wizState();
  OUT.detail.rounds.push({ side: '支出', before: sExp && sExp.un });
  if (sExp && sExp.un > 0) {
    // 先去勾表头全选（避免把工资行带进采购轮）
    await sf.evaluate(() => {
      const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && /批量补充/.test(((x.querySelector('.ant-modal-title') || {}).innerText || '')))[0];
      const h = w && w.querySelector('thead input[type=checkbox]');
      if (h && h.checked) h.click();
    });
    await sleep(900);
    for (const nm of (CONFIG.expRows || [])) {
      const c = await sf.evaluate((nm2) => {
        const w = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none' && /批量补充/.test(((x.querySelector('.ant-modal-title') || {}).innerText || '')))[0];
        if (!w) return 'NO_WIZ';
        const tr = [...w.querySelectorAll('tbody tr')].find(x => (x.innerText || '').includes(nm2));
        if (!tr) return 'NO_ROW';
        const cb = tr.querySelector('input[type=checkbox]');
        if (!cb) return 'NO_CB';
        if (!cb.checked) cb.click();
        return 'CHECKED';
      }, nm);
      OUT.detail['chk_' + nm.slice(0, 6)] = c;
      if (c !== 'CHECKED') throw new Error('ROW_CHECK_FAIL ' + nm + ' ' + c);
      await sleep(400);
    }
    const r = await clickWizText('批量创建往来', true);
    if (r !== 'OK') throw new Error('NO_BATCH_CREATE_BTN_EXP');
    const bcModal = sf.locator('.ant-modal-wrap:visible').filter({ has: sf.locator('.ant-modal-title', { hasText: '批量创建' }) }).last();
    await bcModal.waitFor({ timeout: 15000 });
    await sleep(1500);
    const eb = bcModal.locator('.edit-bc').first();
    try { await eb.click({ timeout: 5000 }); } catch (e) { await eb.evaluate(el => el.click()).catch(() => {}); }
    await sleep(1800);
    const inp = sf.locator('.brd-drp-overlay input.ant-select-selection-search-input').last();
    if (!(await inp.count())) throw new Error('NO_BC_SEARCH_EXP');
    await inp.click({ timeout: 4000 }).catch(() => {});
    await inp.fill(CONFIG.expType);
    await sleep(1600);
    const pickExp = async (text, exact) => {
      const res = await sf.evaluate((a) => {
        const dds = [...document.querySelectorAll('.ant-select-dropdown')].filter(d => getComputedStyle(d).display !== 'none');
        const d = dds[dds.length - 1];
        const opts = d ? [...d.querySelectorAll('.ant-select-item-option')] : [];
        const o = a.exact ? opts.find(x => (x.innerText || '').trim() === a.text) : opts.find(x => (x.innerText || '').trim().includes(a.text));
        if (!o) return { ok: false, cands: opts.map(x => (x.innerText || '').trim()).slice(0, 15) };
        o.click();
        return { ok: true, text: (o.innerText || '').trim() };
      }, { text, exact: !!exact });
      if (!res.ok) throw new Error('OPT_NOT_FOUND_EXP ' + text + ' | ' + (res.cands || []).join(' / '));
      return res.text;
    };
    const one = await pickExp(CONFIG.expType, false);
    await sleep(2200);
    const two = await pickExp(CONFIG.expParent, true);
    await sleep(1500);
    await sf.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const ws = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && nz(w.innerText));
      const w = ws[ws.length - 1];
      if (!w) return;
      const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
      if (b) b.click();
    });
    await sleep(5000);
    const afterExp = await wizState();
    OUT.detail.rounds.push({ side: '支出', one, two, after: afterExp && afterExp.un });
  }

  // ===== 工资行（浮层参数化：搜「支付工资」→ 选「应付职工薪酬_职工工资」）=====
  const bf = bankF();
  for (const s of CONFIG.salaryRows) {
    for (let i = 0; i < 4; i++) {
      const has = await bf.evaluate((k) => {
        const nz = s2 => (s2 || '').replace(/[\s\u3000]+/g, '');
        const trs = [...document.querySelectorAll('tbody tr')].filter(x => (x.innerText || '').includes(k) && (x.innerText || '').includes('未补充'));
        return trs.length;
      }, s.kw);
      if (!has) break;
      const r = await bf.evaluate((k) => {
        const nz = s2 => (s2 || '').replace(/[\s\u3000]+/g, '');
        const tr = [...document.querySelectorAll('tbody tr')].find(x => (x.innerText || '').includes(k) && (x.innerText || '').includes('未补充'));
        if (!tr) return 'NO_ROW';
        const ph = tr.querySelector('.brdccd-placeholder') || tr.querySelector('.edit-bc');
        if (!ph) return 'NO_PH';
        const r2 = ph.getBoundingClientRect();
        for (const ty of ['mouseover', 'mouseenter', 'mousedown', 'mouseup', 'click'])
          ph.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, composed: true, clientX: r2.x + r2.width / 2, clientY: r2.y + r2.height / 2 }));
        return 'OPENED';
      }, s.kw);
      OUT.detail['sal_' + i] = r;
      if (r !== 'OPENED') throw new Error('SAL_OPEN_FAIL ' + s.kw + ' ' + r);
      await sleep(1600);
      const p = await bf.evaluate((kw2) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        const inps = [...document.querySelectorAll('.ant-dropdown:not(.ant-dropdown-hidden) input.ant-select-selection-search-input, .brd-ov-overlay input.ant-select-selection-search-input')];
        const inp = inps[inps.length - 1];
        if (!inp) return 'NO_SEARCH';
        setter.call(inp, kw2);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        return 'TYPED';
      }, s.search);
      await sleep(1600);
      if (p !== 'TYPED') throw new Error('SAL_SEARCH_FAIL ' + p);
      const sel = await bf.evaluate((kw3) => {
        const nz = s2 => (s2 || '').replace(/[\s\u3000]+/g, '');
        const opts = [...document.querySelectorAll('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option')];
        const o = opts.find(x => nz(x.innerText).includes(kw3));
        if (!o) return 'NO_OPT:' + opts.map(x => nz(x.innerText)).slice(0, 10).join('/');
        o.click();
        return 'PICKED';
      }, s.pick);
      OUT.detail['sal_pick_' + i] = sel;
      if (sel !== 'PICKED') throw new Error('SAL_PICK_FAIL ' + sel);
      await sleep(1800);
    }
  }

  // ===== 复核 + 完成 =====
  await switchSide('全部');
  await sleep(1500);
  const stAll = await wizState();
  OUT.detail.final = stAll;
  if (!stAll || stAll.un !== CONFIG.expectUnAfter) throw new Error('UN_AFTER_MISMATCH got ' + (stAll && stAll.un) + ' want ' + CONFIG.expectUnAfter + ' ' + JSON.stringify(stAll));
  const fin = await clickWizText('完成', true);
  OUT.detail.finish = fin;
  await sleep(3000);
  for (let i = 0; i < 3; i++) {
    const hit = await sf.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      let n = 0;
      [...document.querySelectorAll('.ant-modal-wrap')].forEach(w => {
        if (getComputedStyle(w).display === 'none') return;
        if (/批量补充/.test(((w.querySelector('.ant-modal-title') || {}).innerText || ''))) return;
        const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
        if (b) { b.click(); n++; }
      });
      return n;
    });
    if (!hit) break;
    await sleep(2000);
  }
  OUT.detail.wizClosed = !(await wizState());
  if (!OUT.detail.wizClosed) {
    await clickWizText('取消', true);
    await sleep(1500);
    OUT.detail.wizClosed = !(await wizState());
  }
  if (!OUT.detail.wizClosed) throw new Error('WIZARD_NOT_CLOSED');
  OUT.result = 'DONE';
  if (!CONFIG.doOnly) { const nx = await cursorNext(); OUT.detail.next = nx && nx.code; }
  return OUT;
}

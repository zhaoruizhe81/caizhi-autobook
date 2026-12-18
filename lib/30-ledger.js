// ==== 30-ledger.js ====
// 实训页（toExercise）内的 yzf 代账 frame 导航
// toExercise 主 frame 的 URL 查询串里明文带着账套域名，按子串匹配会把它也算进去：
// 它没有 YZF，在上面 evaluate 会把主 frame 的 JS 线程占死。所以一律排除主 frame。
const isLedFrame = (f) => {
  const e = exeTab();
  return !!e && f !== e.mainFrame() && /fintaxjyb\.yunzhangfang\.com/.test(f.url());
};

const ledFrame = () => {
  const fs = exeTab().frames().filter(isLedFrame);
  return fs.length ? fs[fs.length - 1] : null;
};

const waitLedger = async (ms) => {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 30000)) {
    const f = ledFrame();
    if (f) return f;
    await sleep(700);
  }
  throw new Error('LEDGER_FRAME_TIMEOUT');
};

// 账套参数：沿 parent 链找 YZF.GlobalData.QyData
const qyData = async () => {
  const f = ledFrame();
  if (!f) throw new Error('NO_LEDGER_FRAME');
  return f.evaluate(() => {
    let w = window;
    while (w) {
      try {
        if (w.YZF && w.YZF.GlobalData && w.YZF.GlobalData.QyData) {
          const q = w.YZF.GlobalData.QyData;
          return { qyid: String(q.qyid || ''), ztdm: String(q.ztdm || ''), kjnd: String(q.kjnd || ''), kjqj: String(q.kjqj || '') };
        }
      } catch (e) {}
      if (w === w.parent) break;
      w = w.parent;
    }
    return null;
  });
};

// 找含左侧菜单的 frame（li.ant-menu-item >= 5 个）
const menuFrame = async (ms) => {
  const e = exeTab();
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 20000)) {
    for (const f of e.frames()) {
      try {
        const n = await f.locator('li.ant-menu-item').count();
        if (n >= 5) return f;
      } catch (err) {}
    }
    await sleep(600);
  }
  throw new Error('MENU_FRAME_NOT_FOUND');
};

// 菜单导航：展开 submenu（精确文本）→ 点 itemId → 等出现 waitRe 匹配的新 frame
const menuGo = async ({ submenu, itemId, waitRe, ms }) => {
  const e = exeTab();
  const before = e.frames().map(f => f.url()).join('|');
  let mf = await menuFrame();
  const hasSub = (t) => mf.evaluate(t2 => {
    const nor = s => (s || '').replace(/\s+/g, '');
    const items = [...document.querySelectorAll('li.ant-menu-submenu')];
    return items.some(x => nor((x.querySelector('.ant-menu-submenu-title') || {}).textContent) === t2);
  }, t).catch(() => false);
  if (submenu && !(await hasSub(submenu))) {
    // 当前页菜单不全（如企业信息/银行页）：点「首页」tab 回主页再找
    for (const f of e.frames()) {
      const tab = f.locator('.ant-tabs-tab:visible').filter({ hasText: /^\s*首页\s*$/ }).first();
      if (await tab.count().catch(() => 0)) { try { await tab.click(); await sleep(2500); break; } catch (err) {} }
    }
    mf = await menuFrame();
  }
  if (submenu) {
    await mf.evaluate(t => {
      const nor = s => (s || '').replace(/\s+/g, '');
      document.querySelectorAll('[data-czwl]').forEach(x => x.removeAttribute('data-czwl'));
      const items = [...document.querySelectorAll('li.ant-menu-submenu')];
      const it = items.find(x => nor((x.querySelector('.ant-menu-submenu-title') || {}).textContent) === t);
      if (!it) throw new Error('submenu not found: ' + t);
      it.setAttribute('data-czwl', '1');
    }, submenu);
    const open = await mf.locator('li.ant-menu-submenu[data-czwl]').evaluate(el => el.classList.contains('ant-menu-submenu-open')).catch(() => false);
    if (!open) await mf.locator('li.ant-menu-submenu[data-czwl] .ant-menu-submenu-title').first().click();
    await sleep(800);
  }
  await mf.evaluate(id => {
    const el = document.getElementById(id);
    if (!el) throw new Error('menu item missing: ' + id);
    el.click();
  }, itemId);
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 25000)) {
    await sleep(800);
    const fs = e.frames();
    if (waitRe && fs.some(f => waitRe.test(f.url()))) return true;
    if (!waitRe && fs.map(f => f.url()).join('|') !== before) return true;
  }
  throw new Error('MENU_NAV_TIMEOUT ' + (waitRe || ''));
};

// 清理可见弹窗（点匹配按钮，如 取消/关闭/知道了）
const closeModals = async (frame, btnRe) => {
  const re = btnRe || /取\s*消|关\s*闭|知道了|我知道了/;
  for (const sel of ['.ant-modal-wrap:visible', '.el-dialog__wrapper:visible', '.el-message-box__wrapper:visible']) {
    const m = frame.locator(sel);
    const n = await m.count();
    for (let i = n - 1; i >= 0; i--) {
      const box = m.nth(i);
      const btn = box.locator('button:visible, a:visible').filter({ hasText: re }).last();
      if (await btn.count()) { try { await btn.click(); await sleep(500); } catch (e) {} }
    }
  }
};

// 关闭「随手记」便签弹窗（新账套各页首次进入都会弹，盖按钮）
const closeNote = async (exe) => {
  try {
    for (const fr of exe.frames()) {
      const m = fr.locator('.ant-modal-wrap:visible .ant-modal').filter({ hasText: /随手记/ }).first();
      if (await m.count()) {
        const x = m.locator('.ant-modal-close:visible').first();
        if (await x.count()) { await x.click(); await sleep(800); return true; }
      }
    }
  } catch (e) { /* ignore */ }
  return false;
};

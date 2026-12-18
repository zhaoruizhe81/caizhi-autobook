// 2.1 流水线地基：真实鼠标点击 + 断言
// 规则（见 AGENTS.md「判分硬规则」）：
//   1) 能用接口不用点击；必须点 UI 时用真实鼠标事件，不用 DOM click()
//   2) 每一步必须 pre -> run -> post 三段，post 断言失败直接 throw
//   3) 禁止 DONE_PARTIAL，禁止为了推进游标而跳过断言

const ACT = {
  // 真实鼠标点击（selector 命中多个时取最后一个可见的）
  async mouse(page, frame, selector, timeout) {
    const loc = frame.locator(selector).last();
    await loc.waitFor({ state: 'visible', timeout: timeout || 20000 });
    const box = await loc.boundingBox();
    if (!box) throw new Error('NO_BOX:' + selector);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    return true;
  },

  // 按可见文本真实鼠标点击（antd 两字按钮中间带空格，内部会 normalize）
  async mouseText(page, frame, text, timeout) {
    const loc = frame.locator('text=' + text).last();
    await loc.waitFor({ state: 'visible', timeout: timeout || 20000 });
    const box = await loc.boundingBox();
    if (!box) throw new Error('NO_BOX_TEXT:' + text);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    return true;
  },

  // 账期守卫：任何取数/申报/报表/凭证动作前必须调用
  async assertPeriod(frame, want, label) {
    const qy = await frame.evaluate(() => (window.YZF && window.YZF.GlobalData && window.YZF.GlobalData.QyData) || null);
    if (!qy) throw new Error('NO_QYDATA:' + (label || ''));
    const got = String(Number(qy.kjqj));
    const target = String(Number(want));
    if (got !== target) throw new Error('ASSERT_PERIOD ' + (label || '') + ': got ' + got + ' want ' + target);
    return true;
  },

  // 等某个 frame 出现（轮询 evaluate，避免 URL 误判）
  async waitFrame(exe, re, tries, gap) {
    const n = tries || 20;
    const ms = gap || 1000;
    for (let i = 0; i < n; i++) {
      for (const f of exe.frames()) {
        try {
          const h = await f.evaluate(() => location.hostname + location.pathname);
          if (re.test(h)) return f;
        } catch (e) {}
      }
      await new Promise(r => setTimeout(r, ms));
    }
    return null;
  },
};

const AZ = {
  eq(got, want, label) {
    if (String(got) !== String(want)) throw new Error('ASSERT_EQ ' + label + ': got ' + got + ' want ' + want);
    return true;
  },
  gt(got, want, label) {
    if (!(Number(got) > Number(want))) throw new Error('ASSERT_GT ' + label + ': got ' + got + ' want > ' + want);
    return true;
  },
  rows(got, want, label) {
    if (Number(got) !== Number(want)) throw new Error('ASSERT_ROWS ' + label + ': got ' + got + ' want ' + want);
    return true;
  },
  text(hay, needle, label) {
    if (!String(hay || '').includes(needle)) throw new Error('ASSERT_TEXT ' + label + ': missing "' + needle + '"');
    return true;
  },
  // 报表自检：资产合计 = 负债 + 所有者权益
  balance(assets, liab, equity, label) {
    const a = Number(assets), b = Number(liab) + Number(equity);
    if (!isFinite(a) || !isFinite(b)) throw new Error('ASSERT_BALANCE ' + label + ': NaN');
    if (Math.abs(a - b) > 0.01) throw new Error('ASSERT_BALANCE ' + label + ': ' + a + ' != ' + b);
    return true;
  },
};

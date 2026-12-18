// ==== 40-ui.js ====
// 通用 UI 操作（antd / element-ui / easyui / layui）

// 在可见弹窗（按标题筛）内点匹配文本的按钮
const modalButton = async (frame, titleRe, btnRe) => {
  const wraps = ['.ant-modal-wrap:visible', '.el-dialog__wrapper:visible', '.el-message-box__wrapper:visible', '.layui-layer:visible'];
  for (const w of wraps) {
    const m = frame.locator(w).filter({ hasText: titleRe }).last();
    if (await m.count()) {
      const btn = m.locator('button:visible, a:visible, span:visible').filter({ hasText: btnRe }).last();
      if (await btn.count()) {
        await btn.click();
        await sleep(600);
        return true;
      }
    }
  }
  return false;
};

// antd Select：mousedown 开下拉 → 点选项
const antSelectPick = async (frame, trigSel, optText) => {
  await frame.locator(trigSel).first().dispatchEvent('mousedown');
  await sleep(700);
  const dd = frame.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').last();
  await dd.locator('.ant-select-item').filter({ hasText: optText }).first().click();
  await sleep(400);
};

// easyui combobox 直接赋值
const comboboxSet = async (frame, sel, v) => {
  await frame.evaluate(({ sel, v }) => {
    window.jQuery(sel).combobox('setValue', v);
  }, { sel, v });
  await sleep(400);
};

// 点页面里任意可见的文本按钮（button/a，兜底 span）
const clickText = async (frame, re) => {
  const loc = frame.locator('button:visible, a:visible').filter({ hasText: re }).last();
  if (await loc.count()) { await loc.click(); await sleep(500); return true; }
  const sp = frame.locator('span:visible, div:visible').filter({ hasText: re }).last();
  if (await sp.count()) { try { await sp.click(); await sleep(500); return true; } catch (e) {} }
  return false;
};

// datagrid 取全行：$('table,div').each 找 $(el).data('datagrid') 实例
const gridRows = async (frame) => frame.evaluate(() => {
  const j = window.jQuery;
  const out = [];
  j('table,div').each(function () {
    const d = j(this).data('datagrid');
    if (d && typeof d.getRows === 'function') {
      const rows = d.getRows();
      if (rows && rows.length) out.push(...rows);
    }
  });
  return out;
});

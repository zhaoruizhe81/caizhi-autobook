async page => {
  // GJF029-p4 / 21b：点生产区「开始核算」→ dump 配置弹窗/向导
  const CONFIG = { stepNo: 19, name: '2431-生产开始核算', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const ca = leds().find(x => /\/vt\/stock\/costAccounting\?/.test(x.url()));
  if (!ca) throw new Error('NO_COST_ACC');
  const pageText = () => ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
  // 生产区第一个「开始核算」按钮
  const r = await ca.evaluate(() => {
    const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
    const btns = [...document.querySelectorAll('button, a, .ant-btn')].filter(vis).filter(b => (b.innerText || '').replace(/\s/g, '') === '开始核算');
    if (!btns.length) return 'NO_BTN';
    const b = btns[0];
    const rc = b.getBoundingClientRect();
    return { x: rc.x + rc.width / 2, y: rc.y + rc.height / 2 };
  });
  if (typeof r === 'string') throw new Error(r);
  OUT.detail.btn = r;
  await page.mouse.click(r.x, r.y);
  await sleep(4000);
  // dump 所有 frame 里的弹窗/新 frame
  OUT.detail.frames = leds().map(f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } });
  for (const f of leds()) {
    const t = await f.evaluate(() => {
      const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
      const wraps = [...document.querySelectorAll('.ant-modal-wrap, .layui-layer')].filter(x => getComputedStyle(x).display !== 'none' && nz(x.innerText));
      return wraps.map(w => ({ title: nz(((w.querySelector('.ant-modal-title') || {}).innerText) || '').slice(0, 40), text: nz(w.innerText).slice(0, 600) }));
    }).catch(() => []);
    if (t && t.length) OUT.detail['modal_' + (f.url() || '').slice(-40)] = t;
  }
  // 方法设置弹窗（openXscbhsSetting 类似）结构
  const scc = leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (scc) {
    OUT.detail.sccText = (await scc.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 800)));
    OUT.detail.sccBtns = await scc.evaluate(() => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).display !== 'none'; };
      return [...document.querySelectorAll('button, a, .ant-btn, .l-btn-text')].filter(vis).map(b => (b.innerText || '').replace(/\s/g, '')).filter(Boolean).slice(0, 30);
    });
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

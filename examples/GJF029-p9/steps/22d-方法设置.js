async page => {
  // GJF029-p4 / 22d：方法设置弹窗选「月末一次加权平均法」→ 确定
  const CONFIG = { stepNo: 20, name: '2432-方法设置月末加权', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = await exeTab();
  const leds = () => exe.frames().filter(isLedFrame);
  const rel = f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } };
  const content = () => leds().find(f => rel(f) === '/vt/stock/xscbhs');
  if (!content()) throw new Error('NO_CONTENT');
  const f = content();
  // 点 radio「月末一次加权平均法」
  OUT.detail.pick = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    // radio 在弹窗里：找含该文本的 label/span 再点其 input 或本身
    const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && /销售核算方法/.test(w.innerText || ''));
    const w = wraps[0];
    if (!w) return 'NO_MODAL';
    const lab = [...w.querySelectorAll('label, .ant-radio-wrapper, span, div')].find(x => nz(x.innerText) === '月末一次加权平均法' && x.getBoundingClientRect().width > 0);
    if (!lab) return 'NO_LABEL';
    const inp = lab.querySelector('input[type=radio]') || (lab.previousElementSibling && lab.previousElementSibling.querySelector && lab.previousElementSibling.querySelector('input[type=radio]'));
    const r = lab.getBoundingClientRect();
    for (const ty of ['mousedown', 'mouseup', 'click']) lab.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window, clientX: r.x + 8, clientY: r.y + 8 }));
    if (inp) { inp.checked = true; inp.dispatchEvent(new Event('change', { bubbles: true })); }
    return 'OK';
  });
  await sleep(2000);
  // 确定
  OUT.detail.confirm = await f.evaluate(() => {
    const nz = s => (s || '').replace(/\s/g, '');
    const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(w => getComputedStyle(w).display !== 'none' && /销售核算方法/.test(w.innerText || ''));
    const w = wraps[0];
    if (!w) return 'NO_MODAL';
    const b = [...w.querySelectorAll('button')].find(x => nz(x.innerText) === '确定');
    if (!b) return 'NO_BTN';
    b.click();
    return 'OK';
  });
  await sleep(5000);
  OUT.detail.after = await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 800));
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2200);
}

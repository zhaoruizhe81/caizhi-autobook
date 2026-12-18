// 生产核算方法弹窗 v2：DOM 选第 1 个 radio（传统生产）→ 确定 → 读向导第 1 步。
async page => {
  const CONFIG = { stepNo: 0, name: 'prod-method-ct2', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const content = () => leds().find(f => { try { return new URL(f.url()).pathname === '/vt/stock/sccbhsCtsc'; } catch (e) { return false; } });
  if (!content()) throw new Error('NO_CONTENT');
  const st = await content().evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const radios = [...document.querySelectorAll('.ant-modal input.ant-radio-input')].filter(vis);
    if (!radios.length) return { st: 'NO_RADIO' };
    const first = radios[0];
    const wrap = first.closest('label, .ant-radio-wrapper');
    const nm = ((wrap || {}).innerText || '').replace(/\s/g, '');
    (wrap || first).click();
    return { st: 'CLICKED', nm };
  });
  await sleep(1000);
  const chk = await content().evaluate(() => [...document.querySelectorAll('.ant-modal input.ant-radio-input')].map(r => r.checked));
  const okRes = await content().evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none';
    const modal = [...document.querySelectorAll('.ant-modal')].filter(vis).find(m => /生产核算方法/.test(m.innerText || ''));
    if (!modal) return 'NO_MODAL';
    const b = [...modal.querySelectorAll('button')].filter(vis).find(x => (x.textContent || '').replace(/\s/g, '') === '确定');
    if (!b) return 'NO_OK';
    b.click();
    return 'OK_CLICKED';
  });
  await sleep(4000);
  const after = await content().evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700));
  OUT.detail.st = st;
  OUT.detail.chk = chk;
  OUT.detail.ok = okRes;
  OUT.detail.after = after;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

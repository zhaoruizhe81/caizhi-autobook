// dump 个税新策确认表结构：列名、行、select/radio 选项。
async page => {
  const CONFIG = { stepNo: 0, name: 'gst-confirm-dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const f = leds().find(x => { try { return new URL(x.url()).pathname === '/static/salary/salary_lastest.html'; } catch (e) { return false; } });
  if (!f) throw new Error('NO_SALARY_LASTEST');
  const d = await f.evaluate(() => {
    const nz = s => (s || '').replace(/[\s\u3000]+/g, '');
    const sel = [...document.querySelectorAll('select')].map(s => ({
      val: s.value,
      opts: [...s.options].map(o => ({ v: o.value, t: nz(o.innerText).slice(0, 20) })),
      name: s.name || '',
      w: (s.closest('td, th, .ant-form-item') || {}).innerText ? nz((s.closest('td, th') || {}).innerText).slice(0, 30) : '',
    }));
    const radios = [...document.querySelectorAll('input[type=radio]')].slice(0, 20).map(r => ({ v: r.value, checked: r.checked, label: nz((r.closest('label') || {}).innerText).slice(0, 20) }));
    const headers = [...document.querySelectorAll('th')].map(h => nz(h.innerText).slice(0, 20)).filter(Boolean);
    const btns = [...document.querySelectorAll('button, a')].filter(b => b.getBoundingClientRect().width > 2 && getComputedStyle(b).display !== 'none').map(b => nz(b.innerText).slice(0, 15)).filter(Boolean).slice(0, 30);
    return { sel, radios, headers, btns, text: nz(document.body.innerText).slice(0, 1500) };
  });
  OUT.detail = d;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

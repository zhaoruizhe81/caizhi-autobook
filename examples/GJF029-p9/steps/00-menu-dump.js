// dump 存货组菜单全部子项（id + 文本），找「出入库单」。
async page => {
  const CONFIG = { stepNo: 0, name: 'menu-dump', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const out = [];
  for (const f of leds()) {
    const r = await f.evaluate(() => {
      const items = [...document.querySelectorAll('li.ant-menu-submenu li, li[role=menuitem], .ant-menu-item')];
      return items.map(li => ({ id: li.id || '', t: (li.innerText || '').replace(/\s+/g, '').slice(0, 20) })).filter(x => x.t);
    }).catch(() => []);
    if (r.length) out.push({ path: (() => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } })(), items: r });
  }
  OUT.detail = out[0] || {};
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

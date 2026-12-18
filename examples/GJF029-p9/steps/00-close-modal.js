// 清场探针：关闭实训页账套 frame 内所有可见 ant-modal 对话框（点确定/知道了/关闭），供导航前置。
async page => {
  const CONFIG = { stepNo: 0, name: 'close-modals', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const closed = [];
  for (let round = 0; round < 4; round++) {
    let hit = false;
    for (const f of exe.frames()) {
      const r = await f.evaluate(() => {
        const out = [];
        const wraps = [...document.querySelectorAll('.ant-modal-wrap')].filter(x => getComputedStyle(x).display !== 'none');
        for (const w of wraps) {
          const title = ((w.querySelector('.ant-modal-title') || {}).innerText || '').trim();
          const btns = [...w.querySelectorAll('.ant-modal-footer button, .ant-modal-confirm-btns button')]
            .filter(b => getComputedStyle(b).display !== 'none');
          const prefer = btns.find(b => /确定|知道了|知 道了|关 闭|关闭|是/.test((b.innerText || ''))) || btns[btns.length - 1];
          if (prefer) { const t = (prefer.innerText || '').trim(); prefer.click(); out.push(title + '|' + t); }
        }
        return out;
      }).catch(() => []);
      if (r.length) { closed.push(...r); hit = true; }
    }
    if (!hit) break;
    await sleep(1200);
  }
  OUT.detail.closed = closed;
  OUT.result = 'DONE';
  return JSON.stringify(OUT);
}

async page => {
  const CONFIG = { stepNo: 0, name: '00-探针：顶栏已用时+游标实读', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = await exeTab();
  if (!exe) throw new Error('NO_EXE_TAB');
  await exe.bringToFront();
  await exe.waitForLoadState('domcontentloaded', { timeout: 20000 }).catch(() => {});
  OUT.bar = await exe.evaluate(() => {
    const t = document.body.innerText || '';
    const i = t.indexOf('已用时');
    return i >= 0 ? t.slice(i, i + 14).replace(/\s+/g, ' ') : null;
  });
  const cur = await cursorGet();
  OUT.cursor = { sort: cur.sort, name: cur.name, done: !!cur.done, remaining: cur.remaining };
  OUT.result = 'DONE';
  return OUT;
}

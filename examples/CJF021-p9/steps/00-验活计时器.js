// CJF013-p5 / 00 路线B验活：顶栏「已用时」双读（间隔30s，活性实证）+ qyData 实锚 qyid/ztdm。
// 只读，不推游标（noCursor）。计时器活性 = 第二读比第一读多约30s。
async page => {
  const CONFIG = { stepNo: 0, name: '路线B验活+qyData', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const OUTX = {};
  const exe = await exeTab();
  await exe.evaluate(() => document.querySelectorAll('.Robot').forEach(e => { e.style.display = 'none'; })).catch(() => {});
  const readBar = () => exe.evaluate(() => {
    const t = document.body.innerText || '';
    const i = t.indexOf('已用时');
    return i >= 0 ? t.slice(i, i + 16).replace(/\s+/g, ' ') : null;
  });
  OUTX.bar1 = await readBar();
  OUTX.handlerType = await exe.evaluate(() => typeof window.onbeforeunload);
  await page.waitForTimeout(30000);
  OUTX.bar2 = await readBar();
  const qy = await qyData();
  OUTX.qyid = qy.qyid;
  OUTX.ztdm = qy.ztdm;
  OUTX.kjnd = qy.kjnd;
  OUTX.kjqj = qy.kjqj;
  OUT.result = 'DONE';
  return JSON.stringify(OUTX);
}

// 临时探针：读实训页顶栏「已用时」（只读 noCursor）
async page => {
  const CONFIG = { stepNo: 0, name: '读已用时', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const OUTX = {};
  const exe = await exeTab();
  const read = () => exe.evaluate(() => {
    const t = document.body.innerText || '';
    const i = t.indexOf('已用时');
    return i >= 0 ? t.slice(i, i + 16).replace(/\s+/g, ' ') : null;
  });
  OUTX.bar1 = await read();
  await page.waitForTimeout(5000);
  OUTX.bar2 = await read();
  OUT.result = 'DONE';
  OUT.detail = OUTX;
  return OUT;
}

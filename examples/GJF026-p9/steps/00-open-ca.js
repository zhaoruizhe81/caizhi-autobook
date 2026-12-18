// 开 costAccounting 帧（menuGo 存货组 114001021），只开帧不做 UI 操作（方法卡 UI 死锁区）。
async page => {
  const CONFIG = { stepNo: 0, name: 'open-ca-frame', doOnly: true, noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const leds = () => exe.frames().filter(isLedFrame);
  let ca = leds().find(x => /costAccounting\?/.test(x.url()));
  if (!ca) {
    await menuGo({ submenu: '存货', itemId: '114001021', waitRe: /costAccounting/, ms: 25000 }).catch(() => {});
    for (let i = 0; i < 20 && !ca; i++) { await sleep(2000); ca = leds().find(x => /costAccounting\?/.test(x.url())); }
  }
  if (!ca) throw new Error('NO_CA_FRAME');
  await sleep(2500);
  OUT.detail = {
    text: (await ca.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 300))),
  };
  OUT.result = 'DONE';
  return OUT;
}

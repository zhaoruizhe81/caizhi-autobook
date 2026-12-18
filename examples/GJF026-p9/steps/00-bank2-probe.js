async page => {
  // 只读探针：bank2 页实读（笔数/收支/账户余额含负号）
  const CONFIG = { noCursor: true, doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  const leds = () => exe.frames().filter(isLedFrame);
  const bf = () => leds().filter(f => /\/static\/fund\/bank2\.html/.test(f.url())).pop() || null;
  let txt = '';
  for (let i = 0; i < 6 && !txt; i++) {
    const f = bf();
    if (f) { try { txt = await f.evaluate(() => document.body.innerText); } catch (e) {} }
    if (!txt) await sleep(1500);
  }
  if (!txt) throw new Error('NO_BANK2_FRAME');
  const t = txt.replace(/\s+/g, ' ');
  const grab = re => { const m = t.match(re); return m ? m[1] : null; };
  OUT.detail = {
    bsl: grab(/本期笔数[^\d]*(\d+)/),
    sr: grab(/收入合计[^\d]*([\d,]+\.\d+)/),
    zc: grab(/支出合计[^\d]*([\d,]+\.\d+)/),
    ye: grab(/账户余额\s*(-?[\d,]+\.\d+)/),
    yb: grab(/([\d,]+\.\d+)\s*元/),
  };
  OUT.result = (OUT.detail.bsl && OUT.detail.ye) ? 'DONE' : 'PARTIAL';
  return OUT;
}

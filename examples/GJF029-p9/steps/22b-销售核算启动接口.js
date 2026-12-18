async page => {
  // GJF029-p4 / 22b：saveHsff 接口直发（月末一次加权平均法 kChhsffid=1）→ 直开销售向导
  const CONFIG = { stepNo: 20, name: '2432-销售核算启动-接口', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  await exe.bringToFront();
  const leds = () => exe.frames().filter(isLedFrame);
  const ca = leds().find(x => /costAccounting\?/.test(x.url()));
  if (!ca) throw new Error('NO_CA');
  const qy = await qyData();
  const body = {
    salesFlag: 0,
    kKjnd: qy.kjnd,
    kKjqj: qy.kjqj,
    kZtdm: qy.ztdm,
    kChhsffid: '1',
    kCbjzffid: '3',
    kChjjffid: '3',
  };
  const call = (path, b) => ca.evaluate(async ({ path, b, qyid }) => {
    if (!(window.CryptoJS && window.CryptoJS.AES)) {
      const src = await fetch('/js/crypto-js.min.js').then(r => r.text());
      (new Function(src))();
    }
    const sig = window.CryptoJS.AES.encrypt(qyid, window.CryptoJS.enc.Utf8.parse('5YRSSCBW02708102'), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const r = await fetch('/api/fintax/application/dz' + path, {
      method: 'POST', credentials: 'include',
      headers: { 'content-type': 'application/json', 'Accop-Control': sig, cq: qyid, 'YZF-Requested-With': 'ajax' },
      body: JSON.stringify(b),
    });
    return await r.json().catch(() => ({}));
  }, { path, b: body, qyid: qy.qyid });
  const base = '/api/stock/cost/qy/' + qy.qyid + '/zt/' + qy.ztdm;
  const qs = 'yzfSYSPer=83&loading&';
  const r1 = await call(base + '/hsdjPzInfo?' + qs + 'salesFlag=0&kKjnd=' + qy.kjnd + '&kKjqj=' + qy.kjqj + '&kZtdm=' + qy.ztdm + '&kChhsffid=1&kCbjzffid=3&kChjjffid=3&', body);
  OUT.detail.hsdjPzInfo = { code: r1.code, msg: (r1.message || '').slice(0, 60), chkResult: r1.result && r1.result.chkResult };
  const r2 = await call(base + '/chhsInfo?loading', body);
  OUT.detail.chhsInfo = { code: r2.code, msg: (r2.message || '').slice(0, 80), result: JSON.stringify(r2.result || null).slice(0, 200) };
  if (String(r2.code) !== '0') throw new Error('CHHS_INFO_FAIL ' + JSON.stringify(r2).slice(0, 200));
  // 直开向导（正规通道 GlobalEvent openNgPage）
  const opened = await ca.evaluate(() => {
    try {
      let w = window;
      for (let i = 0; i < 6 && !(w.YZF && w.YZF.GlobalEvent); i++) w = w.parent;
      if (!(w.YZF && w.YZF.GlobalEvent)) return 'NO_GE';
      w.YZF.GlobalEvent.trigger('openNgPage', { _title: '销售成本核算', _url: '/vt/stock/xscbhs' });
      w.YZF.GlobalEvent.trigger('openXscbhsSetting');
      return 'OK';
    } catch (e) { return 'ERR:' + e.message; }
  });
  OUT.detail.opened = opened;
  await sleep(9000);
  let wf = null;
  for (let i = 0; i < 10 && !wf; i++) {
    await sleep(2500);
    wf = leds().find(x => /xscbhs/.test(x.url()));
  }
  if (!wf) { OUT.detail.framesNow = leds().map(f => { try { return new URL(f.url()).pathname; } catch (e) { return '?'; } }); OUT.result = 'NO_WIZ'; return OUT; }
  await sleep(3000);
  OUT.detail.wizText = (await wf.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 700)).catch(() => ''));
  OUT.detail.wizBtns = await wf.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 5).map(b => (b.innerText || '').trim()).slice(0, 15));
  OUT.result = 'DONE';
  return OUT;
}

async page => {
  // GJF029-p4 / 24a-凭证清单核查：ZC 1/1 与手工购置凭证是否重复
  const CONFIG = { stepNo: 0, name: '凭证清单核查', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  await exe.bringToFront();
  await waitLedger(25000);
  const leds = () => exe.frames().filter(isLedFrame);
  await menuGo({ itemId: '114001028', waitRe: /pzList|pingzheng/, ms: 25000 }).catch(() => {});
  await sleep(3500);
  const pf = leds().filter(x => /pingzheng\/html\/pzList\.html/.test(x.url())).pop() || leds().find(x => /pzList/.test(x.url()));
  if (!pf) throw new Error('NO_PZLIST_FRAME');
  let rows = null;
  for (let i = 0; i < 5 && (!rows || !rows.length); i++) {
    rows = await pf.evaluate(() => {
      try {
        const dg = window.jQuery && window.jQuery('#dg');
        if (!dg || !dg.length) return null;
        const d = dg.datagrid('getData');
        return (d.rows || []).map(r => ({ id: r.kPzid, lsh: r.kLsh, zy: (r.pzmxList || [])[0] ? r.pzmxList[0].kZy : '', je: r.kZje, src: r.kLy || r.pzly || '' }));
      } catch (e) { return null; }
    });
    if (!rows || !rows.length) { await pf.evaluate(() => { const dg = window.jQuery('#dg'); if (dg && dg.length) dg.datagrid('reload'); }).catch(() => {}); await sleep(4000); }
  }
  if (!rows) throw new Error('DG_NOT_READABLE');
  OUT.detail.n = rows.length;
  OUT.detail.rows = rows;
  OUT.detail.gou = rows.filter(r => (r.zy || '').includes('购工作台') || (r.zy || '').includes('工作台') || Number(r.je) === 16950);
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 3000);
}

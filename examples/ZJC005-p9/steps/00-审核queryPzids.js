// queryPzids → 逐张 audit（接口通道；已审的报错无害，未审的补审成功）。
async page => {
  const CONFIG = { name: 'audit-all-queryPzids', doOnly: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  const qy = await qyData();
  const pf = ledFrame();
  await dzEnsureCrypto(pf);
  const ids = await pf.evaluate(async (p) => {
    const v = await fetch('/api/fintax/application/dz/voucher/base/queryPzids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'YZF-Requested-With': 'ajax' },
      credentials: 'include',
      body: JSON.stringify({ ztdm: p.ztdm, kjnd: '2023', kjqj: '03', kjndStart: '2023', kjqjStart: '3', kjndEnd: '2023', kjqjEnd: '3', page: 1, rows: 50000, yhzhId: null }),
    }).then(x => x.json());
    return Array.isArray(v.result) ? v.result.map(String) : [];
  }, { ztdm: qy.ztdm });
  OUT.detail.pzidN = ids.length;
  if (!ids.length) throw new Error('NO_PZIDS');
  const done = [];
  for (const id of ids) {
    const a = await dzCall('/voucher/advance/audit', { id, status: 2 }).catch(e => ({ err: String(e).slice(0, 60) }));
    done.push({ id: id.slice(-6), code: a.code, msg: String(a.message || '').slice(0, 40) });
  }
  OUT.detail.audited = done;
  OUT.detail.okN = done.filter(x => String(x.code) === '0').length;
  OUT.detail.failN = done.filter(x => String(x.code) !== '0' && !x.err).length;
  OUT.result = 'DONE';
  return OUT;
}

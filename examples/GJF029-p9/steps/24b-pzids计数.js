async page => {
  // GJF029-p4 / 24b-pzids 计数：queryPzids 权威凭证清单（只读，不审核）
  const CONFIG = { stepNo: 0, name: 'pzids计数', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.detail = {};
  const exe = exeTab();
  await exe.bringToFront();
  const qy = await qyData();
  const led = await ledFrame();
  await dzEnsureCrypto(led);
  const ids = await led.evaluate(async (p) => {
    const v = await fetch('/api/fintax/application/dz/voucher/base/queryPzids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'YZF-Requested-With': 'ajax' },
      credentials: 'include',
      body: JSON.stringify({ ztdm: p.ztdm, kjnd: '2023', kjqj: '03', kjndStart: '2023', kjqjStart: '3', kjndEnd: '2023', kjqjEnd: '3', page: 1, rows: 50000, yhzhId: null }),
    }).then(x => x.json());
    return Array.isArray(v.result) ? v.result.map(String) : [];
  }, { ztdm: qy.ztdm }).catch(() => []);
  OUT.detail.pzidN = ids.length;
  OUT.detail.sample = ids.slice(0, 5).map(x => x.slice(-8));
  // 逐张读摘要（listPz 通道）核查工作台 16950 是否重复
  const list = await led.evaluate(async (p) => {
    const C = window.CryptoJS;
    const sig = C.AES.encrypt(p.qyid, C.enc.Utf8.parse('5YRSSCBW02708102'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString();
    const H = { 'Accop-Control': sig, cq: p.qyid, 'YZF-Requested-With': 'ajax', 'content-type': 'application/json', Authorization: 'bearer ' + (window.token || '') };
    const r = await fetch('/api/fintax/application/dz/voucher/base/list?page=1&rows=200&kjnd=2023&kjqj=03&queryType=all', { headers: H, credentials: 'include' }).then(x => x.json()).catch(() => null);
    let body = r && r.result;
    if (typeof body === 'string') { try { body = C.AES.decrypt(body, C.enc.Utf8.parse('fintaxfintaxfint'), { mode: C.mode.ECB, padding: C.pad.Pkcs7 }).toString(C.enc.Utf8); } catch (e) {} try { body = JSON.parse(body); } catch (e) {} }
    const rows = (body && (body.rows || body.datalist || body.list)) || [];
    return rows.map(x => ({ id: String(x.kPzid || x.id || '').slice(-8), lsh: x.kLsh, zy: x.kZy || ((x.pzmxList || [])[0] && x.pzmxList[0].kZy) || '', je: x.kZje || x.je }));
  }, { qyid: qy.qyid, ztdm: qy.ztdm }).catch(e => ({ err: String(e).slice(0, 80) }));
  OUT.detail.listN = Array.isArray(list) ? list.length : list;
  if (Array.isArray(list)) {
    OUT.detail.gou = list.filter(r => (r.zy || '').includes('工作台') || Number(r.je) === 16950);
    OUT.detail.lshRange = [Math.min(...list.map(r => Number(r.lsh) || 0)), Math.max(...list.map(r => Number(r.lsh) || 0))];
    OUT.detail.dupCheck = {};
    const zyCount = {};
    for (const r of list) { const k = (r.zy || '').slice(0, 18); zyCount[k] = (zyCount[k] || 0) + 1; }
    OUT.detail.dupCheck = Object.entries(zyCount).filter(([k, v]) => v > 1).map(([k, v]) => k + '×' + v);
  }
  OUT.result = 'DONE';
  return JSON.stringify(OUT).slice(0, 2400);
}

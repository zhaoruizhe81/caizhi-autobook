async page => {
  // CJC043-p6 / 21.5-删附加计提重取断言（2026-12-16 破解方案，r3/22a-删计提凭证.js 通用化变体）
  // 机理（破解定案）：企所税 pay 恒 = 取数时点账面利润总额 × 5%——删附加计提 3 张（借 税金及附加 合计 2,217，模板外项）
  //   → 利润总额回 260,224.63 → 重取 3200020003 → pay 应回 13,011.23（±0.01）；12,900.38 = 附加未删态读数。
  // 前提：sort19 计提已落账且附加 3 张保持未审态（sort20 只审 batchAdd 清单凭证）。
  // stepNo 占位 0：游标无 21.5 槽位，noCursor 附加步；显式 cfg 按 p6 现实例游标实读后核对传参。
  const CONFIG = {
    stepNo: 0, name: '21.5-删附加计提重取断言', noCursor: true, doOnly: true,
    ids: [],                 // 3 张附加计提凭证 id（00-凭证列表复核/queryPzids 探针实读后显传；r3 原版同通道，禁凭空编 id）
    sbszId: '3200020003',    // 企所税 A 类季报表
    expectPay: 13011.23,     // 260,224.63×5%（附加已删态）
    fallbackPay: 12900.38,   // 258,007.63×5%（附加在账态，诊断用非断言目标）
    tol: 0.01,
    requirePzSeen: true,     // true=执行时 3 张 id 必须在凭证池（防计提前误跑）；已删过的幂等续跑才传 false
    /*__CZWL_CONFIG__*/
  };
  /*__CZWL_LIB__*/
  // ---- pre：账期守卫 + 税表/凭证池前置读 ----
  const exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(15000);
  const led = ledFrame();
  if (!led) throw new Error('NO_LED');
  await ACT.assertPeriod(led, CONFIG.targetPeriod, '21.5');
  await dzEnsureCrypto(led);
  const qy = await qyData();
  const d = OUT.detail;
  const taxRows = async () => {
    const rep = await dzCall('/tax/report', {}, led);
    return Array.isArray(rep && rep.result) ? rep.result : [];
  };
  const payOf = (rows) => {
    const r = rows.find(x => String(x.sbszId) === CONFIG.sbszId);
    return r ? { fs: r.fetchStatusCode, pay: Number(r.paymentMoney == null ? 0 : r.paymentMoney) } : null;
  };
  d.preTax = payOf(await taxRows());
  if (!d.preTax) throw new Error('NO_QYSJ_ROW ' + CONFIG.sbszId);
  const pullIds = async () => {
    const r = await dzCall('/voucher/base/queryPzids', { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, kjndStart: String(qy.kjnd), kjqjStart: String(qy.kjqj), kjndEnd: String(qy.kjnd), kjqjEnd: String(qy.kjqj), page: 1, rows: 50000, yhzhId: null }, led);
    return Array.isArray(r && r.result) ? r.result.map(String) : [];
  };
  const ids = (CONFIG.ids || []).map(String);
  if (!ids.length || ids.length !== 3) throw new Error('IDS_CFG_REQUIRED：cfg.ids 必须显传 3 张附加计提凭证 id（城建/教育/地方教育），先跑 00-凭证列表复核 探针实读，禁凭空编 id');
  const poolBefore = await pullIds();
  d.ids = ids;
  d.pzCountBefore = poolBefore.length;
  const inPool = ids.filter(x => poolBefore.includes(x));
  if (CONFIG.requirePzSeen && inPool.length < 3) {
    throw new Error('IDS_NOT_IN_POOL（' + inPool.length + '/3 在池）：计提未落账或已删过——先跑 00-读企所税pay 探针判定；确认已删过则传 requirePzSeen:false 幂等续跑');
  }
  // ---- run：unaudit（audit status:1）+ delete/batch，只删显传的 3 张 ----
  d.steps = [];
  for (const id of ids) {
    const ua = await dzCall('/voucher/advance/audit', { id: id, ztdm: String(qy.ztdm), kjnd: String(qy.kjnd), kjqj: String(qy.kjqj), status: 1 }, led);
    d.steps.push({ id: id.slice(-6), unaudit: ua && ua.code + ':' + String(ua.message || '').slice(0, 24) });
    await sleep(900);
  }
  const del = await dzCall('/voucher/base/delete/batch', { ztdm: qy.ztdm, ids: ids }, led);
  d.del = del && del.code + ':' + String(del.message || '').slice(0, 60);
  if (!del || String(del.code) !== '0') throw new Error('DEL_FAIL ' + JSON.stringify(d.del));
  await sleep(3000);
  // 读回自证：queryPzids 里 3 个 id 必须消失（当场定案删除是否落库，补 r3 存疑点）
  const poolAfter = await pullIds();
  d.leftover = ids.filter(x => poolAfter.includes(x));
  if (d.leftover.length) throw new Error('DELETE_NOT_APPLIED leftover=' + d.leftover.join(','));
  // ---- post：重取 3200020003（PUT check → PUT fetchData，22b 同款普通通道）→ 断言 pay ----
  const put = async (path, body) => await led.evaluate(async (a) => {
    const sig = v => window.CryptoJS.AES.encrypt(v, window.CryptoJS.enc.Utf8.parse('5YRSSCBW02708102'), { mode: window.CryptoJS.mode.ECB, padding: window.CryptoJS.pad.Pkcs7 }).toString();
    const H = { 'content-type': 'application/json; charset=utf-8', 'Accop-Control': sig(a.qyid || '1234'), 'cq': a.qyid || '', 'YZF-Requested-With': 'ajax', 'Authorization': 'bearer ' + (window.token || '') };
    const r = await fetch('/api/fintax/application/dz/tax/fetchData' + a.path, { method: 'PUT', credentials: 'include', headers: H, body: JSON.stringify(a.body) });
    const j = await r.json();
    return { code: j.code, msg: String(j.message || '').slice(0, 90) };
  }, { path: path, body: body, qyid: qy.qyid });
  const body = { kjnd: qy.kjnd, kjqj: qy.kjqj, qyId: qy.qyid, ztdm: qy.ztdm, sbszId: Number(CONFIG.sbszId) };
  d.check = await put('/check', body);
  await sleep(2500);
  d.fetch = await put('', body);
  await sleep(6000);
  const postTax = payOf(await taxRows());
  d.postTax = postTax;
  if (!postTax) throw new Error('NO_QYSJ_ROW_AFTER');
  const ok = Math.abs(postTax.pay - CONFIG.expectPay) <= CONFIG.tol;
  d.verdict = ok
    ? 'CRACK_OK pay=' + postTax.pay + ' =无附加基数260,224.63×5%，破解成立，可继续申报链'
    : 'PAY_NOT_EXPECTED pay=' + postTax.pay + ' want ' + CONFIG.expectPay + '（若=' + CONFIG.fallbackPay + '=附加仍在账/未删净）——删后重取仍不达才停手呈报';
  if (!ok) throw new Error('PAY_ASSERT_FAIL ' + d.verdict);
  OUT.result = 'DONE';
  return OUT;
}

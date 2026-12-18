async page => {
  // GJF029-p4 / 11d-saveUserConfigureZtkm 建 stubborn 科目（saveZtkm 通道三轮假成功）+ datagrid 启用
  const CONFIG = { stepNo: 0, name: 'saveUserConfigureZtkm建 stubborn 科目', noCursor: true,
    km: [
      { parent: '5602', name: '刻章费' },
      { parent: '5602', name: '通讯费' },
      { parent: '5602', name: '快递费' },
      { parent: '2202', name: 'C园艺公司' },
    ],
    /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  OUT.stepNo = 0;
  let exe = exeTab();
  if (!exe) throw new Error('NO_EXE');
  await exe.bringToFront();
  await waitLedger(30000);
  const leds = () => exe.frames().filter(isLedFrame);
  await menuGo({ itemId: '114001042', waitRe: /subject\/settings/ });
  let ef = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 20000 && !ef) {
    for (const f of leds()) {
      if (await f.evaluate(() => !!(window.Api && window.Api.ztkmMangerController)).catch(() => false)) { ef = f; break; }
    }
    if (!ef) await sleep(800);
  }
  if (!ef) throw new Error('EASYUI_FRAME_NOT_FOUND');
  const qy = await qyData();
  const pull = () => ef.evaluate(async (a) => {
    const r = await window.Api.ztkmMangerController.getAllZtkm_POST({ ztdm: a.ztdm, kjnd: a.kjnd, kjqj: a.kjqj, qyid: a.qyid, sjly: 3, yzfSYSPer: 56 });
    return (r.result && r.result.ztkmList) || [];
  }, { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, qyid: qy.qyid });
  let kmList = await pull();
  const added = [];
  for (const item of CONFIG.km) {
    const exists = kmList.find(k => (k.kKmmc || '').trim() === item.name);
    if (exists) { added.push(item.name + ':EXISTS ' + String(exists.kKmbm)); continue; }
    const parent = kmList.find(k => String(k.kKmbm) === item.parent);
    const parentCode = parent ? String(parent.kKmbm) : item.parent;
    const sr = await ef.evaluate(async (a) => {
      try {
        const r = await window.Api.ztkmMangerController.saveUserConfigureZtkm_POST({
          ztdm: a.ztdm, kjnd: a.kjnd, sjkmnm: a.parentCode, kjqj: a.kjqj,
          data: [{ kmfx: a.kmfx, kmmc: a.kmmc, kmzt: 0, slhsdw: '', bzidList: [], ztkmYwgnList: [] }],
          sjly: 3, isCwcsh: '0', isSaveZtkm: true,
        });
        return { code: r.code, message: r.message };
      } catch (e) { return { code: 'EXC', message: e.message }; }
    }, { ztdm: qy.ztdm, kjnd: qy.kjnd, kjqj: qy.kjqj, parentCode, kmfx: parent ? parent.kKmfx : 1, kmmc: item.name });
    added.push(item.name + ':' + sr.code + ' ' + (sr.message || ''));
    kmList = await pull();
    const hit = kmList.find(k => (k.kKmmc || '').trim() === item.name);
    if (!hit) throw new Error('NOT_IN_POOL_AFTER_SAVE ' + item.name + ' ' + JSON.stringify(sr));
  }
  OUT.detail.added = added;
  // 启用段：会计科目页内层 easyui frame
  kmList = await pull();
  const targetNames = CONFIG.km.map(x => x.name);
  const need = kmList.filter(k => targetNames.includes((k.kKmmc || '').trim()) && String(k.kKmzt) !== '1').map(k => String(k.kKmbm));
  OUT.detail.enableTargets = need;
  if (need.length) {
    let sf = null;
    for (const f of leds()) {
      if (await f.evaluate(() => !!(window.Subject && window.jQuery && window.jQuery('#datagrid').data('datagrid'))).catch(() => false)) { sf = f; break; }
    }
    if (!sf) throw new Error('NO_SUBJECT_GRID_FRAME');
    OUT.detail.enable = await sf.evaluate(async (bms) => {
      const sleep2 = ms => new Promise(r => setTimeout(r, ms));
      const out = { done: [] };
      const $g = window.jQuery('#datagrid');
      if (!$g.data('datagrid')) return { err: 'NO_DATAGRID' };
      const inp = document.querySelector('input[placeholder="请输入科目编码或名称"]');
      if (inp) inp.value = '';
      await new Promise(r => { $g.datagrid({ onLoadSuccess: () => r() }); $g.datagrid('reload', { kmmcOrkmbm: '', kmzt: '' }); setTimeout(r, 8000); });
      await sleep2(800);
      for (const bm of bms) {
        const row = $g.datagrid('getRows').find(x => String(x.kKmbm) === bm);
        if (!row) { out.done.push(bm + ':NO_ROW'); continue; }
        const idx = $g.datagrid('getRowIndex', row);
        $g.datagrid('selectRow', idx);
        // 06 工作通道签名：Subject.change(kmnm, 0, id, rowIdx)
        try { window.Subject.change(row.kmnm, 0, row.id, idx); out.done.push(bm + ':' + String($g.datagrid('getRows')[idx].kKmzt)); } catch (e) { out.done.push(bm + ':ERR ' + e.message); }
        await sleep2(900);
      }
      await sleep2(1500);
      return out;
    }, need);
  }
  // 复核
  const after = await pull();
  OUT.detail.final = CONFIG.km.map(x => {
    const k = after.find(z => (z.kKmmc || '').trim() === x.name);
    return k ? (String(k.kKmbm) + ' zt' + k.kKmzt) : (x.name + ':MISSING');
  });
  const bad = OUT.detail.final.filter(s => s.includes('MISSING') || !s.includes('zt1'));
  OUT.result = bad.length ? 'INCOMPLETE' : 'DONE';
  return JSON.stringify(OUT);
}

// 只读探针：account/list 独立复核查分 + allTime 实测（唯一正式口径；燕山班显式传 schoolId/classId）
async page => {
  const CONFIG = { stepNo: 0, name: 'probe-score', noCursor: true,
    schoolId: '<SCHOOL_ID>', classId: '<CLASS_ID_135>', userId: '<USER_ID_A>', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const acc = accTab() || page.context().pages().find(p => /student\.caizhiweilai\.com/.test(p.url()));
  if (!acc) throw new Error('NO_ACCOUNT_PAGE');
  const r = await acc.evaluate(async (body) => {
    const r = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'accessToken': localStorage.accessToken || '' },
      body: JSON.stringify(body),
    }).then(x => x.json());
    return r;
  }, { size: 200, page: 1, name: '', userId: CONFIG.userId, schoolId: CONFIG.schoolId, classId: CONFIG.classId });
  const rows = (r && r.result && r.result.data) || [];
  OUT.rows = rows.map(x => ({ caseName: x.caseName, cw: x.cwScore, sw: x.swScore, total: x.cwSwScore, allTime: x.allTime, allTimeStr: x.allTimeStr }));
  OUT.caichen = OUT.rows.find(x => /嘉上/.test(x.caseName || '')) || null;
  OUT.result = 'PROBE';
  return OUT;
}

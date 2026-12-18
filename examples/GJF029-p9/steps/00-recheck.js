// 只读探针 v2：student/account/list（JSON body + accessToken，照 lib/88-submit 姿势）查悦风行。
async page => {
  const CONFIG = { stepNo: 0, name: 'score-recheck2', noCursor: true, /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const acc = await accTab();
  if (!acc) throw new Error('NO_ACC_TAB');
  const r = await acc.evaluate(async (a) => {
    const tk = localStorage.accessToken || '';
    if (!tk) return { err: 'NO_TOKEN' };
    let uid = localStorage.userId || '';
    if (!uid) {
      const me = await fetch('/api/uc/user/get/byaccesstoken', { credentials: 'include' }).then(x => x.json()).catch(() => null);
      uid = String((me && me.result && (me.result.id || me.result.userId)) || '');
    }
    const resp = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: tk },
      body: JSON.stringify({ size: 200, page: 1, name: '', userId: uid || a.userId, schoolId: a.schoolId, classId: a.classId }),
    });
    return await resp.json();
  }, { userId: '<USER_ID_E>', schoolId: '<SCHOOL_ID>', classId: '<CLASS_ID_246>' });
  const rows = ((r.result || {}).data) || r.data || [];
  const hit = rows.find(x => (x.caseName || '').includes('悦风'));
  OUT.detail.row = hit ? { caseName: hit.caseName, cw: hit.cwScore, sw: hit.swScore, allTime: hit.allTime, allTimeStr: hit.allTimeStr, taskStatus: hit.taskStatus } : null;
  OUT.detail.n = rows.length;
  OUT.result = hit ? 'DONE' : 'NO_ROW';
  return JSON.stringify(OUT);
}

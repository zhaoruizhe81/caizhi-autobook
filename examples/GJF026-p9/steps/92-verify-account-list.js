// account/list 独立复核（return 版）：ZJI027 行的 cwScore/swScore + allTime（StudentC号 1+5 班三参）。
async page => {
  const stu = page.context().pages().find(p => p.url().includes('student.caizhiweilai.com'));
  if (!stu) throw new Error('NO_STU_TAB');
  const r = await stu.evaluate(async () => {
    const token = localStorage.getItem('accessToken');
    const res = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: token || '' },
      body: JSON.stringify({ size: 200, page: 1, name: '', userId: '<USER_ID_E>', schoolId: '<SCHOOL_ID>', classId: '<CLASS_ID_246>' }),
    });
    return await res.json();
  });
  const rows = (r && r.result && r.result.data) || [];
  const hit = rows.find(x => /益永/.test(x.caseName || ''));
  return JSON.stringify({
    code: r && r.code,
    hit: hit ? { caseName: hit.caseName, cw: hit.cwScore, sw: hit.swScore, allTime: hit.allTime, allTimeStr: hit.allTimeStr } : null,
  }, null, 1);
}

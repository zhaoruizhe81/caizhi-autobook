// CJF024-p8 / 00 只读探针：account/list 读 CJF021 行（StudentB号燕山 135 班三参显式）。
async page => {
  const stu = page.context().pages().filter(p => p.url().includes('student.caizhiweilai.com')).pop() || page;
  const row = await stu.evaluate(async () => {
    const tk = localStorage.accessToken || '';
    const r = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: tk },
      body: JSON.stringify({ size: 200, page: 1, name: '', userId: '<USER_ID_D>', schoolId: '<SCHOOL_ID>', classId: '<CLASS_ID_135>' }),
    }).then(x => x.json());
    const rows = (r.result || {}).data || [];
    return rows.find(x => /CJF024/.test(x.caseName || '')) || null;
  });
  return JSON.stringify({ caseName: row && row.caseName, cw: row && row.cwScore, sw: row && row.swScore, total: row && row.cwSwScore, allTime: row && row.allTime, allTimeStr: row && row.allTimeStr });
}

async page => {
  // CJC043-p6 / 00-alltime-check：account/list 读 CJC043 行的 allTime/allTimeStr（路线 B 终判据）
  const stu = page.context().pages().filter(p => p.url().includes('student.caizhiweilai.com')).pop() || page;
  return await stu.evaluate(async () => {
    const tk = localStorage.accessToken || '';
    const r = await fetch('/api/class/rel/user/classes/student/account/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: tk },
      body: JSON.stringify({ size: 200, page: 1, userId: localStorage.userId || '<USER_ID_A>', schoolId: '<SCHOOL_ID>', classId: '<CLASS_ID_135>' }),
    }).then(x => x.json());
    const res = r.result;
    const rows = Array.isArray(res) ? res : (res && (res.data || res.rows || res.list)) || [];
    const hit = rows.find(x => /CJC043/.test(x.caseName || x.taskName || x.name || ''));
    if (!hit) return { n: rows.length, hit: null };
    const pick = {};
    for (const k of Object.keys(hit)) {
      if (/time|score/i.test(k)) pick[k] = hit[k];
    }
    return { caseName: hit.caseName, pick };
  });
}

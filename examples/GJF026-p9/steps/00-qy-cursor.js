// 只读探针：实训页五件套（qyid/ztdm/kjqj）+ 游标实读（sort/name/remaining/relId）+ 步骤表全量。
async page => {
  const ctx = page.context();
  const exe = ctx.pages().find(p => p.url().includes('toExercise'));
  if (!exe) throw new Error('NO_EXE_TAB');
  const isLed = f => f !== exe.mainFrame() && /fintaxjyb\.yunzhangfang\.com/.test(f.url());
  const qy = await (async () => {
    const fs = exe.frames().filter(isLed);
    for (const f of fs) {
      const v = await f.evaluate(() => {
        let w = window;
        while (w) {
          try {
            if (w.YZF && w.YZF.GlobalData && w.YZF.GlobalData.QyData) {
              const q = w.YZF.GlobalData.QyData;
              return { qyid: String(q.qyid || ''), ztdm: String(q.ztdm || ''), kjnd: String(q.kjnd || ''), kjqj: String(q.kjqj || '') };
            }
          } catch (e) {}
          if (w === w.parent) break;
          w = w.parent;
        }
        return null;
      });
      if (v) return v;
    }
    return null;
  })();
  const cur = await exe.evaluate(async () => {
    const r = await fetch('/api/course/cxzstudenttaskrecord/get/case/task/list', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', accessToken: localStorage.accessToken || '' },
      body: JSON.stringify({
        classId: '<CLASS_ID_246>',
        classTaskId: '1XX****XXXX45558272',
        cxzId: '1096451277431480320',
        caseId: '1095679209681166336',
        userId: '<USER_ID_E>',
      }),
    });
    return await r.json();
  });
  const rows = Object.values((cur && cur.result) || {}).map(x => ({
    sort: x.sort, name: x.name, state: x.state, relId: x.id,
  }));
  return JSON.stringify({ qy, cursorCode: cur.code, rows }, null, 1);
}

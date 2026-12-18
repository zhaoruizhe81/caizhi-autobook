// 已交卷实训页重开：account-page 点任务行「进入」按钮 → 等实训页打开 → 双读计时器验活。
async page => {
  const acc = page.context().pages().find(p => p.url().includes('student.caizhiweilai.com'));
  if (!acc) throw new Error('NO_ACC_PAGE');
  await acc.bringToFront();
  const btn = acc.locator('button:visible', { hasText: /^\s*进\s*入\s*$/ }).first();
  if (!(await btn.count())) throw new Error('NO_ENTER_BTN');
  const pP = page.context().waitForEvent('page', { timeout: 30000 }).catch(() => null);
  await btn.click({ timeout: 15000 });
  const exe = await pP;
  if (!exe) throw new Error('NO_NEW_PAGE');
  await exe.waitForTimeout(9000);
  const read = async () => exe.evaluate(() => {
    const t = document.body.innerText || '';
    const i = t.indexOf('已用时');
    return i >= 0 ? t.slice(i, i + 20).replace(/\s+/g, ' ') : 'NO_TIMER';
  });
  const t1 = await read();
  await exe.waitForTimeout(30000);
  const t2 = await read();
  return JSON.stringify({ url: exe.url().slice(0, 60), t1, t2 });
}

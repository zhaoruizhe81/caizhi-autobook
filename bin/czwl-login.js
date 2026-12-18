// 公共脚本：登录财智云平台（手机号 + 密码 + 滑块拼图自动破解）
// 用法: playwright-cli run-code --filename=scripts/czwl-login.js   （换账号改 CONFIG，或由 czwl-run.sh 注入）
// 幂等: 当前会话就是 CONFIG.phone 这个号 → 直接返回；是别的号/未登录 → 退出后重新登录
async page => {
  const CONFIG = {
    phone: '',                   // 由 scripts/czwl-login.sh 从 account.json 注入；留空防止直接跑原文件登错号
    password: '',                // 同上
    force: false,                // true = 即使已是本号也重新登录
    studentBase: 'http://student.caizhiweilai.com',
    ucBase: 'https://uc.caizhiweilai.com',
    maxSliderTries: 8,           // 滑块最多尝试次数
    /*__CZWL_CONFIG__*/
  };
  const ctx = page.context();
  const out = { result: null, name: '', tries: 0, url: '' };

  // 只保留一个标签页，后续都在这个标签页里操作
  for (const p of ctx.pages()) { if (p !== page) await p.close().catch(() => {}); }

  const isMe = async () => String(await currentPhone()) === String(CONFIG.phone);
  // 当前会话是谁：学生端用 localStorage.accessToken 调 uc 的用户接口拿手机号
  async function currentPhone() {
    if (!page.url().startsWith(CONFIG.studentBase)) return null;
    return page.evaluate(async () => {
      const tok = localStorage.getItem('accessToken');
      if (!tok) return null;
      try {
        const r = await fetch('/api/uc/user/get/byaccesstoken', { headers: { accessToken: tok } });
        const j = await r.json();
        return (j.result && j.result.phone) || null;
      } catch (e) { return null; }
    }).catch(() => null);
  }
  const displayName = async () => ((await page.evaluate(() => document.body.innerText).catch(() => '')).match(/学生端\s*(\S+)/) || [])[1] || '';

  await page.goto(CONFIG.studentBase + '/home', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(3500);
  if (!CONFIG.force && (await isMe())) {
    out.result = 'ALREADY_LOGGED_IN';
    out.name = await displayName();
    out.url = page.url();
    return out;
  }

  // 退出当前账号。学生端 token 在 localStorage：先禁写再清，防止页面内存态把 token 写回去
  await page.evaluate(() => {
    Storage.prototype.setItem = function () {};
    Storage.prototype.removeItem = function () {};
    localStorage.clear();
    sessionStorage.clear();
  }).catch(() => {});
  await ctx.clearCookies();
  // uc 单点登录的 token 在它自己源的 localStorage，借一个静态图片文档进去清
  for (const u of ['/static/img/logo.a7fea2d2.png', '/favicon.ico']) {
    const p = await ctx.newPage();
    const ok = await p.goto(CONFIG.ucBase + u, { waitUntil: 'domcontentloaded', timeout: 20000 }).then(r => r && r.ok()).catch(() => false);
    if (ok) await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => {});
    await p.close().catch(() => {});
    if (ok) break;
  }
  await page.goto(CONFIG.studentBase + '/home', { waitUntil: 'domcontentloaded', timeout: 30000 });

  // 未登录会被单点跳到 uc 登录页；没跳就手动去
  const phoneBox = page.getByRole('textbox', { name: '手机号' });
  try {
    await phoneBox.waitFor({ timeout: 15000 });
  } catch (e) {
    if (await isMe()) {
      out.result = 'OK';
      out.name = await displayName();
      out.url = page.url();
      return out;
    }
    const rurl = await page.evaluate(s => btoa(s), CONFIG.studentBase + '/home');
    await page.goto(`${CONFIG.ucBase}/login?redirectUrl=${rurl}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await phoneBox.waitFor({ timeout: 15000 });
  }

  const fill = async () => {
    await phoneBox.fill(CONFIG.phone);
    await page.getByRole('textbox', { name: '密码' }).fill(CONFIG.password);
    await page.getByRole('button', { name: '登录' }).click();
  };
  const loggedIn = async () => {
    if (!page.url().startsWith(CONFIG.studentBase)) return false;
    return page.evaluate(() => !!localStorage.getItem('accessToken') && !document.body.innerText.includes('登录｜注册')).catch(() => false);
  };

  // 滑块：对比「原图 canvas」与「带缺口 canvas」的像素差定位缺口 x，再用 CDP 拟人轨迹拖过去
  const solveSlider = async () => {
    const gap = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('canvas')];
      const bg = cs.find(c => !c.className);                    // 带缺口背景
      const full = cs.find(c => c.className === 'auth-canvas3'); // 原图
      if (!bg || !full) return null;
      const w = bg.width, h = bg.height;
      const a = full.getContext('2d').getImageData(0, 0, w, h).data;
      const b = bg.getContext('2d').getImageData(0, 0, w, h).data;
      // 每列差异像素数；拼图块约 64px 宽、60px 高，稀疏的噪声列直接忽略
      const cols = new Array(w).fill(0);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]) > 30) cols[x]++;
        }
      }
      for (let x = 0; x + 8 < w; x++) {
        let s = 0;
        for (let k = 0; k < 8; k++) s += cols[x + k];
        if (cols[x] >= 6 && s >= 60) return { x };
      }
      return null;
    });
    if (!gap) return false;
    const box = await page.evaluate(() => {
      const r = document.querySelector('.range-box').getBoundingClientRect();
      return { left: r.left, top: r.top, height: r.height };
    });
    const sx = box.left + 24, sy = box.top + box.height / 2, dist = gap.x; // 拼图块初始 left=0，拖到缺口左缘
    const cdp = await ctx.newCDPSession(page);
    const ease = t => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: sx, y: sy });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', clickCount: 1 });
    let last = sx;
    for (let i = 1; i <= 40; i++) {
      last = sx + dist * ease(i / 40) + (Math.random() - 0.5) * 1.2;
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: last, y: sy + (Math.random() - 0.5) * 1.5, button: 'left' });
      await page.waitForTimeout(12 + Math.random() * 18);
    }
    await page.waitForTimeout(120);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: last, y: sy, button: 'left', clickCount: 1 });
    await page.waitForTimeout(2500);
    return true;
  };

  await fill();
  let lastState = '';
  for (let i = 1; i <= CONFIG.maxSliderTries; i++) {
    if (await loggedIn()) break;
    await page.waitForTimeout(1500);
    out.tries = i;
    const st = await page.evaluate(() => ({
      onLogin: /\/\/uc\.caizhiweilai\.com/.test(location.href),
      slider: !!document.querySelector('.range-box') && document.querySelectorAll('canvas').length >= 3,
      txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 120),
    }));
    lastState = st.txt;
    if (await loggedIn()) break;
    if (!st.onLogin) continue;                         // 已离开登录页（单点回跳换票中）→ 等它完成
    if (/验证通过/.test(st.txt)) {                     // 验证通过但登录按钮卡 disabled（滑块面板还在）→ 刷新重走
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2000);
      await fill();
      continue;
    }
    if (st.slider) { await solveSlider(); continue; }  // 失败时服务端会重置拼图，下一轮重解
    await fill();                                      // 停在表单（上次没提交成功）→ 重新提交
  }

  // 单点回跳换票需要几秒，轮询到会话手机号对上为止
  for (let i = 0; i < 10 && !(await isMe()); i++) await page.waitForTimeout(2000);
  if (!(await isMe())) throw new Error('LOGIN_FAILED: ' + lastState);
  out.result = 'OK';
  out.name = await displayName();
  out.url = page.url();
  return out;
}

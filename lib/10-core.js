// ==== 10-core.js ====
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => (s || '').replace(/[\s\u3000]+/g, '');
const tabs = () => page.context().pages();
const lastTab = re => { const a = tabs().filter(p => re.test(p.url())); return a.length ? a[a.length - 1] : null; };
const accTab = () => { const a = tabs().filter(p => /student\.caizhiweilai\.com\/account-page\?/.test(p.url()) && (!CONFIG.userTaskId || p.url().includes('userTaskId=' + CONFIG.userTaskId))); return a.length ? a[a.length - 1] : null; };
const exeTab = () => { const a = tabs().filter(p => /student\.caizhiweilai\.com\/toExercise/.test(p.url()) && (!CONFIG.userTaskId || p.url().includes('userTaskId=' + CONFIG.userTaskId))); return a.length ? a[a.length - 1] : null; };
const OUT = { stepNo: CONFIG.stepNo, name: CONFIG.name || '', result: '', detail: {}, gate: {} };

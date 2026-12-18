// ==== 50-attach.js ====
// 附件运行时下载（Node 侧 fetch 无 CORS）→ setInputFiles buffer
const MIME = {
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf'
};

const fetchBuffer = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('DL_FAIL ' + r.status + ' ' + url);
  return Buffer.from(await r.arrayBuffer());
};

const fileBuf = async (url, name) => {
  const ext = (name || url.split('?')[0].split('.').pop() || 'bin').split('.').pop().toLowerCase();
  return { name: name || ('attach.' + ext), mime: MIME[ext] || 'application/octet-stream', buf: await fetchBuffer(url) };
};

const uploadTo = (loc, f) => loc.setInputFiles({ name: f.name, mimeType: f.mime, buffer: f.buf });

// 当前步骤附件：stepRes(relId) → [{resName, downloadUrl, ...}]
const stepFiles = async (relId) => {
  const r = await stepRes(relId);
  const arr = (r && r.result) || [];
  return arr.filter(x => x.downloadUrl).map(x => ({ name: x.resName || 'attach', url: x.downloadUrl }));
};

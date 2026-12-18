async page => {
  const CONFIG = { stepNo: 1, name: 'zz-cursor-next', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const cur = await cursorGet();
  OUT.cursor = { sort: cur.sort, name: cur.name, relId: cur.relId, remaining: cur.remaining };
  if (cur.done) { OUT.result = 'DONE'; return OUT; }
  if (Number(cur.sort) !== Number(CONFIG.stepNo)) {
    OUT.result = 'MISMATCH';
    throw new Error('CURSOR_MISMATCH sort=' + cur.sort + '(' + cur.name + ') expect ' + CONFIG.stepNo);
  }
  OUT.result = 'DONE';
  await cursorNext();
  const after = await cursorGet();
  OUT.detail = { after: after.done ? 'done' : after.sort + ':' + after.name, relId: after.relId || null };
  return OUT;
}

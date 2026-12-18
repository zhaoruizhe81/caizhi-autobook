async page => {
  // 21n-force：2511 期初固资断言误伤补推（推车卡实锚在账，-p4~-p8 同款）
  const CONFIG = { stepNo: 21, name: '2511-force-next', /*__CZWL_CONFIG__*/ };
  /*__CZWL_LIB__*/
  const cur = await cursorGet();
  OUT.cursor = { sort: cur.sort, name: cur.name };
  OUT.result = 'DONE';
  await cursorNext({ force: true, reason: '2511 导入期初固资：GJC009/20 报 ASSET_ROW_NOT_FOUND 为断言误伤——列表行实锚推车卡在账（器具工具家具 2019-02-11 原值 10000 / 60 月 / 累折 2166.67 / 净值 7833.33 / 折旧科目行 560211 位次残差），与 -p4/-p5/-p6/-p7/-p8 五底稿逐字同款（GJF029-p7 task.json forces 同理由），卡已建成无需重导，补推游标' });
  const after = await cursorGet();
  OUT.detail = { after: after.done ? 'done' : after.sort + ':' + after.name };
  return OUT;
}

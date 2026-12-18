# GJF029-p9 · 悦风科技有限公司（StudentE号，246 班，高级模块第六单收官/本号第 24 做单）

**已交卷，成绩：`cw 72 / sw 84 / 总分 78`；`allTime = 1840`（30分40秒）**（2026-12-18，gateSubmit COMPLETED + `gate.py status` SCORED + account/list 独立复核三重零分差，≥60 红线达标无锁）。

**78 = 追平 -p7（StudentB）案例新高**：cw 72 = 计提真落库形态（城建税 8.59 计提张真落库 → 结转额 98,275.64 → G34 -205,893.39），sw 84 = 高级族小规模 3 月模板级口径第十三例闭环。-p8（StudentD 76/cw68）是计提未落库形态；-p4/-p5/-p6 基线 76。

照 `GJF029-p7/`（首选底稿）+ `GJF029-p8/`（脚本源）执行零 RECON——caseId `1095682744573468672` 课程级相同、附件全量复用，2026-12-18 全新注册当日做。BS 锚点逐字一致：**C36=G36=11,181,697.92 diff=0 / C35=24,783.33 / C6=659,748.93 / G34=-205,893.39**。

## 实例常量

| 项 | 值 |
|---|---|
| userTaskId / classTaskId | `1XX****XXXX65215744`（2026-12-18 全新注册） |
| qyid / ztdm | `1XX****XXXX06497792` / `1XX****XXXX41080834`（00-qy-cursor 实锚，kjqj=12 起步） |
| cxzId / caseId | `1096451XX****XXXX92` / `1095682744573468672`（课程级，与 -p4~-p8 同） |
| taskId / accountSetTaskId | `1XX****XXXX79916567` / `1101XX****XXXX71424`（燕山高级） |
| 薪酬表 | 正常工资 xctjid `1XX****XXXX86958592`（targetPay=无，00-xctjid 实锚；外籍金智贤 gst-jxz=否，WJGZ 0/0 零缺口） |
| 罐头存货 | chid `1XX****XXXX88343040`（水果罐头/库存商品/1405，22h 现建） |
| 银行户 | 农业东麒路029→100201（科目匹配建）+ 工商银行029→100202（s12） |
| 购置凭证 | 借 1601 / 贷 **220270** 华腾商贸 16,950（lsh=1 哨兵 pzId 1XX****XXXX66377473「购工作台」；220270 与 -p7/-p8 同段位） |
| sbsz（5 表） | `3200010012 3200010016 3200010014 3200020003 3200020007` |
| bankYe | 479,391.82（工行029 期初 0 + 净流水 771,008.12−291,616.30；第八次实证） |
| 开任务 | `czwl-open.sh '{"taskText":"高级账套实操：GJF029-悦风科技有限","moduleText":"高级案例"}'`（全串一次中；246 班行名不带「公司」） |
| 账期 | 2023-3（进页 12 → 切期 03；截图经 shots-run 自动回切 03） |

## 本单新坑（复用同型先查这里）

1. **计提 7 项弹窗成功 ≠ 7 张凭证，但「有 1 张城建税真落库」就是 p7 形态**：00-pz-full 实锚 30 张 = 29 基础 + 1 张（540301+J8.59 / 222103+D8.59），其余 6 项（防伪税控/教育/地方教育/减免/印花/企所税）金额为 0 不生成凭证。判据细化 = 抓 `540301+J` 且 `222103+D=8.59`。**本单真落库 → 结转额 98,275.64 → cw 72**；p8 是 0 张（cw 68）。25b 后 00-pz-full 验证是硬纪律。
2. **季报 fs21 双腐化时点前移**：s26 oneKeyFetch 一轮全 2（含 3200020007，依赖表坑未复现=实例抽签）→ 财报取数（2.2/13）把 3200020003/3200020007 打回 21。修法必须 `00-fin-check` 依赖序（3200010016→3200020003→3200020007）三连取；**29c 单跑季报重取会报「未取数成功，请先取数」**（依赖未满足），勿单独用。
3. **gen-xx-tpl/gen-dzd-tpl 内嵌上一单 ut**：迁移底稿时 sed 清单必须含上一单 userTaskId（本单 p8 ut 首跑漏换，模板生成后 cfg 校验才发现）。迁移纪律 = `rg -l <旧ut>` 补进 sed 清单。
4. **个税新策弹窗时点实例级随机**：本单在 s18 存货科目设置拦（NO_STOCK_FRAME，00-close-modal 清「个税新策减除费用扣除确认」），-p7/-p8 在 s19 生产链 21b 拦。s18/s19 两处都要备 00-close-modal + gst 链。
5. **00-prod-fresh 第 2 轮后读 bodyTail 决定跳 22g**：reload 后向导已在成本核算视图且 bodyTail 带成本总合计（463.06×68=31,488.38）——跳 22g 直接 00-sales-gen2，一发 14 张全 463.06441176 与底稿同号（GJC028-p9 坑⑤同款复用）。
6. **00-commit fetchLog=[] 不代表未落库**：onbeforeunload 已触发（「即将离开页面」），判据以 account/list allTime 为准（1840 落库成功）。
7. **gateDeclare 自带推游标 30→31**：申报步后 zz 30 报 CURSOR_MISMATCH sort=31 无害跳过——申报步后实读游标再补推。

## 双链实录（两轮收敛，与 -p7/-p8 同构）

1. 生产链：21b（个税初始化拦 → gst-go/confirm/batch2 pw trusted click 8 境内/apply 6万=是/jxz 金智贤=否）→ prod-wiz → prod-method（传统生产）→ wiz-next（14 张票）→ 21f 绑水果 14/14 → 21b2 → 21h4（pw click）→ 21h7 领料 50×629.7676=31,488.38 → 21k（完工=水果 68×463.06 异常结构）→ 22h 建罐头 → 22i 重绑 14/14 → **00-prod-fresh 一轮收敛**。
2. 销售链：22b saveHsff 两连 → 22d 月末加权 → 22e NO_BTN → 22f reload → 22g 成本单价 0（saveHsff 联动删生产单据，00-stock-report total=0 实锚）→ **00-prod-fresh 第 2 轮** → 22f reload（成本 463.06 恢复）→ 跳 22g → 00-sales-gen2 生成 14 张正价出库。
3. 终态：出入库单 **16 张逐字精确**（CK领料 1 + RK入库 1 + CK销售 14，CK2023030700003~CK2023032000016 与底稿同号），领料=完工=销售=31,488.38 三数闭环。

## 承接坑兑现（派单 47+ 条索引抽样）

- **通用 12 条**：①基础五步不自推（1/2/5/9/13/15/21/26/29 补推；26 被 gateDeclare 自带推覆盖）✓ ②getGzXcList key=fintaxfintaxfint（00-xctjid 实锚）✓ ③abbr/银行名/targetName 附件现读（工商银行029/农业东麒路029/华腾商贸有限公司/金智贤）✓ ④pgrep -f cliDaemon 判活（全程零浏览器重启）✓ ⑤subjects 22 条附件核对 ✓ ⑥holdOperaTime（onbeforeunload「即将离开页面」，allTime=1840 落库）✓ ⑦stepNo 实读显传 ✓ ⑧vat 全称 ✓ ⑨PATH 每带 ✓ ⑩先业务步后补推 ✓ ⑫交卷→立即 commit→读allTime→截图（顺序零颠倒）✓
- **沉淀坑**：⑬复用探针 rg 旧 uid/姓名清零（7 文件 sed 五件套+姓名+目录名 CLEAN）✓ ⑭taskText 全串一次中 ✓ ⑰2.2/13 不自推 ✓ ⑱清浮层只点按钮（00-close-modal CLICKED:确定）✓ ㉒shots-run 派生三处改净 ✓ ㉓00-读allTime 246 班三参 ✓ ㉔ingest stringify 不落盘常态 ✓ ㉝cfg 嵌套 cursor 齐全 ✓ ㊱复用脚本真名 ls 对照 ✓ ㊺建票全套显传（数电死局零建票，21b 手工 220270 顺延自动算号）✓ ㊼审核判据 queryPzids 31/31 ✓ ㊾cfg 批量生成含 s90（燕山三参显传）✓ ㊱b 计提弹窗≠凭证张数走 00-pz-full 全景（新坑①细化判据）✓ ㊼b 25b 后 5403 借方行验证 ✓
- **GJF029 专属定案**：罐头重绑链逐字复现（22h→22i→prod-fresh 一轮）✓ / saveHsff 接口直发 kChhsffid=1 月末加权 ✓ / YHDJ 22/22 绿（第 19 绿）✓ / trusted click 唯一通道 ✓ / 个税新策 8 境内=是+外籍=否 ✓ / 外籍表 NO_SAL_FRAME 跳过（WJGZ 0/0）✓ / 04 科目匹配 row 去前缀 ✓ / 2512 force + 21b 华腾哨兵 ✓ / 对账单 22 笔 479,391.82 精确 ✓ / 00-del-ck 未误用（查单据全程 00-stock-report）✓
- **绝不打开本号任何已交卷实例实训页**（25 个 ut 清单零触碰）；绝不打开StudentC/StudentB/StudentD实例 ✓

## 通道实录

- **batchAdd 全通道绿**：XX14/FY8/**YH22**/GZ1/**ZC1**/**JXC16**，failTotal=0（与 -p7 逐通道逐数一致；StudentE号 YHDJ 第 19 绿）。
- **计提→结转**：s25 模板 14 科目 empty=0 销项注入×2 → 25b 批量生成 7 项弹窗成功 → **00-pz-full 实锚城建税 1 张真落库（p7 形态）** → 00-scjzpz check=false → sc code=0 直达（零拦截零 force，比 -p7 少一次 201080009 修复）→ 凭证 30→31（3103+J98,275.64 含 540301+D8.59）。
- **申报**：首跑 GATE_PREDECLARE_FAIL（季报 fs21 双腐化）→ 00-fin-check 依赖序三连取 → 重跑 predeclare ok=true fails=[] 零 override（6 warns 全行位口径类，与 -p7/-p8 逐字同列表）→ 5 表逐张「申报成功」全 ds=2。
- **审核**：queryPzids 31/31 全审 failN=0。

## 路线 B（时长实录）

开任务 → 业务链直跑零挂机（双链两轮收敛 + 计提验证 + 季报腐化修复）→ 申报 DECLARED → 风险检测 → 结转下期 03→04 零 force → gateSubmit **COMPLETED 78 = cw72/sw84** → 立即 00-commit 落库 → 00-读allTime **allTime=1840（30分40秒）** 一致 → shots-run 三张截图（03 期回切，姓名坐标 1478,21 三张全检出 + 逐张回看可见）。1840 超 20 分钟区间，按纪律直交不回退如实记录。

## gate 状态

`python3 scripts/gate.py status`：LOCK 无；`1XX****XXXX65215744 SCORED score=78 cw=72 sw=84`（rg 精确命中）。declareGate 一跑过（首跑季报 fs21 FAIL 已修）；override 清单：无；force ×2（sort21 断言误伤 / sort22 数电死局，书面理由入 task.json forces 与 gate 证据）。`python3 scripts/check-docs.py` OK 684 paths。

## 交付物

- `task.json`（实例常量 + cursor + 33 行执行表 + channel + score 78=cw72/sw84/allTime 1840 + forces + newPitfalls 7 条）
- 本 README、`cfg-base.json`、`steps/`（自 -p8 全量复制 113 个 + 本单新增 21n-force/22n-force，7 文件 sed 迁移 CLEAN；cfg 全套在 `/tmp/cz/gjf029p9/` 61 个，s17 xctjid 现读回填）
- `attach/`：自 -p8 复用（caseId 同源）
- `shots/`：01-closing（结账页已结账 03 期视图）/ 02-tax（**5 表全「申报完成」declared=5**）/ 03-report（BS 2023-03 至 2023-04）——StudentE右上角逐张回看可见

## 如果复用这一单

1. 开任务 taskText 全串 `高级账套实操：GJF029-悦风科技有限`，moduleText `高级案例`（246 班行名不带「公司」）。
2. cfg 从 `/tmp/cz/gjf029p9/` 或 `cfg-base.json` 批量换五件套（ut/classTaskId 新实例值 + classId/userId 班级值；cxzId/caseId 案例级不变）。**sed 清单必须含上一单 ut（新坑③）**。每步显式 stepNo=实读 sort。
3. s25 后 **25b → 00-pz-full 验证 540301+J 与 222103+D=8.59**（新坑①，cw 72/68 开关）；缺则申报前手动补计提凭证。
4. 财报取数后季报腐化走 **00-fin-check 依赖序**（新坑②），勿单独 29c。
5. 交卷链固定序：2.2/90 gateSubmit → 00-commit → 00-读allTime → shots-run。先落库后截图，勿倒置。

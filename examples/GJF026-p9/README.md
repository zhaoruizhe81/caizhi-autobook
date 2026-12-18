# GJF026-p9 · 益永科技有限公司（高级账套实操，StudentE号，246 班，高级第四单/本号第 22 单）

**已交卷，成绩冻结：`cw 75 / sw 94 / 总分 84.5`**（2026-12-17，gateSubmit COMPLETED + account/list 独立复核 + gate.py status 三重零分差，≥60 红线达标无锁）。
照 `GJF026-p7/`（StudentB 84.5）底稿执行零 RECON——caseId `1095679209681166336` 课程级相同、附件 18 个全量复用，2026-12-17 全新注册当日做，全链一次通过零业务返工。
**与 -p4（84.5）/-p6（84.5）/-p7（84.5）逐分精确复现 = 案例最高四实例闭环**；sw94 = **高级族模板级口径复现**。BS 四锚点逐字一致：**C36=G36=1,405,661.82 diff=0 / C6 货币资金 146,895.79 / C20 流动资产合计 1,401,141.82 / C35 固定资产 4,520**；存货 **207,974.30**=214,980−7,005.70（派单书双锚点全中）。StudentE号 22 单收官，高级队列 4/6。

## 实例常量

| 项 | 值 |
|---|---|
| userTaskId / classTaskId | `1XX****XXXX45558272`（2026-12-17 全新注册） |
| qyid / ztdm | `1XX****XXXX94988288` / `1XX****XXXX33804034`（00-qy-cursor 探针实锚） |
| cxzId / caseId | `1096451277431480320` / `1095679209681166336`（课程级，与 -p4~p7 同） |
| taskId / accountSetTaskId | `1XX****XXXX79916555` / `1101XX****XXXX20224`（燕山高级模块 idx=8） |
| 薪酬表 | 正常工资 xctjid `1XX****XXXX47646977`（挂账 zffs=2，getGzXcList 实读；首跑 xctjid='0' 探列表） |
| 银行户 | 建设银行026（100201 期初）+ 工商银行026 → 100202（id 1XX****XXXX38410496） |
| sbsz（5 表） | `3200010012 3200010016 3200010014 3200020003 3200020007` |
| bankYe | -93,995.47（=对账单账户余额，工行026 期初 0 + 净流水，第七次实证） |
| allTime | `785`（13分5秒，如实记录非验收项；权威=XHR 响应 useTime=785 code=0） |
| 开任务 | `czwl-open.sh '{"taskText":"高级账套实操：GJF026-益永科技有限","moduleText":"高级案例"}'`（尾锚 `GJF026-` 必死 NOT_FOUND，全串一次中） |
| 账期 | 2023-3（进页 12 → 切期 03；fresh 重开后 periodOnly 再切） |

## 本单新坑（复用同型先查这里）

1. **费用批量补充 wantCt 三轮落池（saveZtkm 滞后拖长到第 3 轮）**：ZJF025-p4/11 的 saveZtkm 落池滞后在本实例拖满 3 轮（第 1 轮通讯费+交通费双缺、第 2 轮交通费独缺、第 3 轮全落池过）——比 -p7 的「2 轮假失败第 3 轮过」再多一轮。判据不变：ZTKM_NOT_IN_POOL 列出缺哪几个就等哪几个，**逐轮重跑同 cfg 即可，不换脚本不换通道**；wantCt 必须 cfg 显传本单附件 remark 集（通讯费/交通费/广告宣传费，默认值含「燃油费」是 ZJF025 残留）。
2. **本实例票号与 -p7 完全一致**（93869464~69 薄荷酱 6 张 + 93869470/71/79/73/74 奶精 5 张，来自附件销项数据固定票号），18e2 硬编码票号零改造直接命中——**复用 18e2 前仍要先跑 18e 的 rows 实读核对本实例票号集合**，票号一致才可跳过改参；不一致就把 NJ_FP 换成本实例奶精票号。

## 承接坑兑现（派单书索引）

- ①基础五步不自推逐个补推（1/2/5/8/11/12/13/14/17/22/24/25 补推，21/27 自推，其余自动；MISMATCH 实读即证据）✓ ③abbr/银行名/targetName 附件现读（工商银行026/天津市创铮钢铁/A广告公司）✓ ④pgrep -f cliDaemon 判活（全程零重启）✓ ⑤subjects 附件核对（22 行 c 表实读）✓ ⑥holdOperaTime XHR（useTime=785 code 0 实锚）✓ ⑦stepNo 实读显传 ✓ ⑧vat 全称 ✓ ⑨PATH=:$PATH 每带 ✓ ⑩先业务步后补推 ✓ ⑪顶栏计时挂钟降级（13分5秒如实）✓ ⑫交卷后立即 commit-usetime 再截图（GJF026-p7 坑④教训照办，顺序零颠倒）✓
- 前单沉淀：⑬复用探针 rg 旧目录名/旧 uid/旧姓名清零（00-读allTime/00-qy-cursor/08a/shots-run 四处 sed 换 246 班值，residual=CLEAN）✓ ⑭taskText 尾锚必死直接全串（首跑一次中）✓ ⑯浏览器零重启 ✓ ⑰2.2/13 不自带推游标（zz-next 补）✓ ⑱清浮层只点按钮 ✓ ⑳.xls 用 miniconda python（xlrd；费用/银行补充详情附件实读）✓ ㉒shots-run 姓名两处 sed + tag/dir 第三处（edit 工具补刀，residual=CLEAN）✓ ㉓00-读allTime 三参 sed 换 246 班值 ✓ ㉔ingest stringify 不落盘常态（诊断全在 OUT.detail/stdout）✓ ㉗切期铁序（4.2/03 → 04 科目匹配先跑，00-切期未用）✓ ㉙财报取数尾部 cursorNext（2.2/13 不自推，zz 补推）✓
- GJF011-p9 六新坑：16b 外籍（本案例无外籍步）n/a；checkHasQmJzJl 两域（25b 一次通）✓；cfg-base 路径整行重写（新建非 sed）✓；zz stepNo 实读（21/27 两处 MISMATCH 即证据）✓；00-close-gst-modal 只点按钮（本单 CLICKED:取消 放行）✓；allTime=XHR 响应（785 双源一致）✓
- GJF026-p7 五新坑：①cfg 键覆盖（11d2 用默认 km 名单零残留）✓；②00-open-ca 正规通道一发开帧 ✓；③18b reload 顺带核算成本 → 18k 跳过直 18l（NOT_DONE=静默成功）✓；④先落库后截图 ✓；⑤壳标题「移动加权平均法」假象，以方法弹窗标题为准 ✓
- GJF026-p8 四新坑：①11d 启用段 INCOMPLETE 不重跑直跑 06 收口 ✓；②20z reason 硬编码——本单 20z 本就是空调版文案（GJF026-p7 原创）零冲突 ✓；③18k/18l 漏迁（本单 steps 从 -p7 全量拷贝零漏迁）✓；④c 表 22 行编码映射定案表直接复用 ✓
- 时长纪律：业务链直跑零挂机约 26 分钟（超 20 分钟区间直交不回退）；allTime=785 如实记录非验收项。
- **绝不打开本号任何已交卷实例实训页**（22 个 ut 清单零触碰）✓；绝不打开StudentC/StudentB/StudentD实例 ✓

## 通道实录

- **batchAdd 全通道绿**：XX11/FY3/**YH23**/GZ1/**JXC2**，failTotal=0（与 -p6/-p7 逐字同形态；StudentE号 YHDJ 绿灯）。
- **销售成本核算（接口链 ~14 分钟）**：00-close-gst-modal（取消放行）→ 00-open-ca 开帧 → 17g saveHsff 两连（chkResult=true + result=1）→ 17h GlobalEvent → 17i 方法弹窗按比例 85%（标题「按比例结转成本：85%」）→ 18a 下一步到出库步 → 18e 自动预绑 11/11（pm 空=全绑薄荷酱形态）→ 18e2 奶精 5 张（93869470/71/79/73/74）重绑 code=0×5 → 18b doNgFun reload+核算成本一发 **7,005.70**（=8,242×85%，薄荷酱 2,399.55 + 奶精 4,606.15，期初 70/65,000）→ 18l NOT_DONE=静默成功（00-xscbhs-state 探针 xsHszt=9 权威判据收口）。
- **购置凭证零残留**：20e 数电死局 → 20z force（书面理由入 gate 证据）→ 20b 立即手工补记（220203 天津市创铮钢铁 + 借 1601/贷 220203 4,520，lsh=1 哨兵「购空调」命中，pzId 1XX****XXXX49570817）；BS C35=4,520 全额在账。
- **「新增-无发票」建卡**：空调/器具类（短关键词）/4520/36 月/残值 5%/560205 折旧费，「资产新增成功」卡数 1。
- **申报**：predeclare ok=true fails=[]（5 warns 全行位口径假阴性 + QYSJ_PRESENT）→ 5 表逐张 fs=2→ds=2「申报完成」全过（增值税 255.91 / 非居民 0 / 综合所得 0 / 企所税 A 类 0.00 弥补亏损 / 财务报表），**零 override**；gate 落账 DECLARED→SCORED 84.5 无锁。
- **queryPzids 10/10 全审**全 code 0 failN=0。

## 路线 B（时长实录）

开任务 22:56 → 业务链直跑零挂机约 26 分钟（超 20 分钟区间直交不回退）→ 申报 23:22（评分事件 DECLARED）→ 结转下期 03→04 零 force → 交卷 23:23 **COMPLETED 84.5 = cw75/sw94**（gate SCORED）→ **立即 commit-usetime useTime=785（13分5秒）code=0（先落库后截图，顺序零颠倒）** → shots-run fresh 重开三张截图（03 期视图，姓名三张逐张回看可见）→ account/list **cw75/sw94/84.5/allTime=785**（与 gate 零分差；allTime 非验收项如实记录）。

## 交付物

- `task.json`（实例常量 + 28+1 步执行表 + channel + routeB + score 84.5=cw75/sw94/allTime 785 回填）
- 本 README、`cfg-base.json`、`steps/`（00-qy-cursor / 00-km-pool-probe / 00-open-ca / 00-bank2-probe / 00-xscbhs-state / 00-读allTime / 00-close-gst-modal / 08a-gen-xx-tpl / 18l-生成出入库单 / 20z-force（空调版）/ 92-verify-account-list（益永版）/ reopen-verify-timer / shots-run（StudentE版），其余全复用他单底稿，全过 G-SRC）
- `attach/`：18 个案例级附件自 -p7 复用（同 caseId 同源）+ 13-对账单-通用模板.xlsx/b64.txt + xx-平台模板.xlsx（本单 08a 再生成）
- `shots/`：01-closing（结账页已结账）/ 02-tax（5 表申报完成 declared=5 + 增值税 255.91 + 企所税 0.00 弥补亏损）/ 03-report（资产负债表 2023-03-31：货币资金 146,895.79 + 存货 207,974.30 + 预收 705,050.18/预付 794,525.65）——StudentE逐张回看可见

## gate 状态

`python3 scripts/gate.py status`：LOCK 无；`1XX****XXXX45558272 SCORED score=84.5 cw=75 sw=94`（rg 精确命中）。declareGate 一跑过（predeclare ok=true fails=[]，5 warns 全行位假阴性+QYSJ_PRESENT）；override 清单：无；force ×1（sort18 数电死局，书面理由入 gate 证据，脚本 steps/20z-force.js）。`python3 scripts/check-docs.py` 见收尾验收。

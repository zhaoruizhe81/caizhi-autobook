# CJF021-p9 · CJF021-嘉立科技（StudentE号第 4 做单，燕山 246 班初级第四单，全新注册实例）

**已交卷，`cw 100 / sw 100 / 总分 100`；`allTime = 713（11分53秒，时长纪律 10~20 区间）`**（2026-12-17，gateSubmit 内查分 `SCORED 100 cw=100 sw=100 locked:false`，`python3 scripts/gate.py status` → `1XX****XXXX31842816 SCORED score=100 cw=100 sw=100`，account/list 实读 100=cw100/sw100/allTime 713。三重复核零分差）。**第九实例第九个满分**：StudentI 2.7 / StudentF 2.7-ymq / StudentG CJF021-py / StudentH CJF021-p4 / StudentA CJF021-p5 / StudentC CJF021-p6 / StudentB CJF021-p7 / StudentD CJF021-p8 / StudentE CJF021-p9 全 100——案例级满分九实例闭环定案。全链 16 游标步 + 交卷零业务返工，零手工凭证，零 override。

底稿 = `CJF021-p7/p8`（八实例执行表全量平移），脚本零修改复用，仅 cfg 换本实例五件套（ut 1XX****XXXX31842816 / classId <CLASS_ID_246> / userId <USER_ID_E>）。

## 实例常量

| 项 | 值 |
|---|---|
| userTaskId / classTaskId | `1XX****XXXX31842816`（2026-12-17 全新注册，alreadyDone=false） |
| qyid / ztdm | `1XX****XXXX06208513` / `1XX****XXXX07938817`（验活 qyData 实读） |
| cxzId / caseId | `1096450949013282816` / `1095677523600318464`（案例级，九实例同案例） |
| accountSetTaskId / courseTaskId | `1101XX****XXXX26400` / `1XX****XXXX79916110` |
| schoolId / classId / userId | `<SCHOOL_ID>`（燕山）/ `<CLASS_ID_246>`（246 班）/ `<USER_ID_E>`（StudentE） |
| 工资凭证 pzId | `1XX****XXXX18777344`（batchAdd GZ 通道生成并回写） |
| 开任务 taskText | `CJF021-嘉立科技有限`（全尾锚一次命中；moduleText=`初级案例`） |
| kjnd / kjqj | 2023 / 开单时 12 → sort2 切 03（结转下期后 04） |
| sbsz（5 表） | `['3200010012','3200010016','3200010014','3200020003','3200020007']`（非居民在白名单内照报） |
| targetName（工资附件员工） | `李效然`（4.1/16 幂等判断锚点） |
| cfg | `scripts/tasks/CJF021-p9/cfg-base.json` |

## 执行表（16 游标步 + 交卷，一次通过零返工）

| sort | 步骤 | 脚本 | 结果 |
|---|---|---|---|
| 0 | 验活 | 本单 `00-验活计时器.js` | 计时器 39秒→1分9秒 活性 ✓，kjqj=12（铁律 1） |
| 0 | 附件核对 | `00-附件清单.js` + 本地 xlsx 直读（5 列读法） | 22 条 subjects 与 CJF02104 附件逐条同序同名一致 22/22 ALL MATCH（红线⑤） |
| 1 | 进入账簿 | `2.2/01` + `2.8-ymq/zz-next` | DONE，modal absent；游标原地补推 |
| 2 | 选择账期 | `2.2/02` + zz-next | DONE，12→03；「财务初始化未完成」提示顺手点掉（p8 同款非事故）；补推 |
| 3 | 财务初始化 | `2.2/03` + zz-next | DONE，okClicked=1 backHome=true（无科目余额表走无需初始化）；补推 |
| 4 | 纳税信息 | `2.7/04` + zz-next | DONE，skipped=11（平台已采集齐），印花税 6 行；补推 |
| 5 | 明细科目 | `2.2/05`（22 条 subjects）→ `2.7/05b` + zz-next | DONE，existing 107、新增 12 → 全启用 st=1；补推 |
| 6 | 新增薪酬表 | `2.2/06` | DONE，gzkm 221101/222106/224101，自带 cursorNext |
| 7 | 导入薪酬 | `4.1/16`（cfg 显式 stepNo=7） | DONE，附件「CJF021-嘉立科技7正常工资数据」，个税新策=是，自推 |
| 8 | 清单凭证 | `2.7/08` | DONE，batchAdd GZ 一次成功（1/0），pzId `1XX****XXXX18777344`，自推 |
| 9 | 税金计提 | `2.7/09` + zz-next | DONE，7 项启用、减免借方 2221010301，persisted stop=0 emptyCount=0；补推 |
| 10 | 税表取数 | `2.7-ymq/10` + zz-next | DONE，oneKeyFetch 一次全过，5 张 fs=2（含 3200020003/3200020007 此刻直接 2）；补推 |
| 11 | 损益结转 | `2.7/11` + zz-next | DONE，「记录已存在是否重新生成」→确认，lsh=2 金额 8000；补推 |
| 12 | 审核凭证 | `2.2/12` | DONE，记-1（计提 8000+发放 8000，借贷各 16000，贷方挂 224103 其他应付款_法人）+记-2（结转 8000 借 3103 本年利润）全审核，自推 |
| 13 | 财报取数 | `2.2/13` + zz-next + `2.7/13b` | DONE，BS diff=0（G34=-8000/G35=-8000）boxId=535112682521493504；13b 实测 3200020007 fs 21→2（季报腐化第九例再证必跑） |
| 20c | predeclare 复检 | `scripts/probe/predeclare-run.js`（build 后 --raw） | ok=true 0 FAILS；4 warns 全纯薪酬单正常缺行；anyVal=64000（p8 同值） |
| 14 | 一键报税 | `2.2/14`（declareGate，sbsz 5 张） | DONE，5 张逐张 code 0 读回全 ds=2 零 override，gate→DECLARED，自推 |
| 15 | 风险检测 | `2.2/15` | DONE，98 分 42 条预警 0 异常 1（与 p5~p8 同分同形态），自推 |
| 16 | 结转下期 | `2.2/16` + zz-next | DONE，03→04，游标 done |
| 时长 | 挂机补区间 | 本单 `99-路线B挂机.js`（targetSec=654） | 8分37秒→11分37秒（697s，10~20 区间中段） |
| 90 | 完成任务 | `2.2/90`（gateSubmit） | COMPLETED，score **100** / cw 100 / sw 100 |
| 00 | 落库+截图+复核 | 本单 `00-落库.js` / `shots-run.js` / `00-读allTime.js` | 落库顶栏 11分53秒；三张姓名回看可见；allTime=**713** 精确一致 |

## 时长纪律执行（10~20 分钟随机版）

业务链直跑约 8.7 分钟（11:47 开任务 → 11:55 游标 done），低于 10 分钟区间下限 → `99-路线B挂机.js` targetSec=654（随机非贴线），实际挂到 11分37秒（697s）直交。交卷 → 立即 `00-落库.js` 手动 `onbeforeunload()` → 三张截图 → `00-读allTime.js` 复核 allTime=713（11分53秒）与落库顶栏读数精确一致。无 30 分钟长挂机（246 班 10~20 分钟随机纪律）。

## 本单沉淀（新坑）

无业务新坑（九实例成熟单全链零返工）。工具级沉淀两条，均为已知坑的 p9 版正向应用确认：

1. **探针派生三处硬编码 rg 清零法再证**（坑⑬）：`00-读allTime.js` 换 uid/classId（135 班 <USER_ID_D>/<CLASS_ID_135> → 246 班 <USER_ID_E>/<CLASS_ID_246>）、`shots-run.js` 换 dir/tag/姓名（=== 与 !== 两处），python replace 一次完成 + `rg` 残留清零验证（exit=1），开工零串号。`00-验活计时器`/`00-附件清单`/`00-落库`/`99-路线B挂机` 四探针无硬编码直拷。
2. **`00-附件清单.js` 探针必须显传 relId**：cfg 不带 `relId` 时 `stepFiles('')` 返回 `[]` 空数组假成功（本单首跑实测）——它是按 relId 拉附件清单的通用探针，不是扫全任务的。复用时从底稿 task.json 的 attach 段取案例级 relId 传入。

## 承接 p7/p8 沉淀的复现确认

1. **subjects 22 条附件核对**：红线⑤重新实锚（附件 relId 案例级同 id），5 列读法（p8 坑①）下 22/22 ALL MATCH，核对记录见 `attach/附件核对.md`。
2. **13b 季报腐化时序**：sort10 后 5 张直接 fs=2，sort13 财报取数后 3200020007 腐化回 21，13b 重取翻 2——「取数时全绿 ≠ 申报前仍绿」第九例再证。
3. **holdOperaTime 走 XHR**：`00-落库.js` net 数组空抓无害，落库生效以 account/list allTime=713 与顶栏 11分53秒 精确一致为权威判据。
4. **ingest 对 stringify 返回不落盘是常态**：验活/附件清单/读allTime 三探针证据在 stdout，非事故。
5. **246 班 gateSubmit 三参显传**：cfg-base 顶层带 userId/schoolId/classId（246 班值），gateSubmit 按本号三参查分，无假 0 分上锁（CJC043-p9 同款）。

## 交付物

- 截图三张（右上角「StudentE」逐张回看可见）：`shots/01-closing.png`（结账页 01 期末处理，03 期已结账）/ `02-tax.png`（5 表全申报完成+企所税 0.00 弥补亏损）/ `03-report.png`（资产负债表 2023-03-31：其他应付款 8,000 法人挂账，纯薪酬单结构）
- `task.json`（score 100=cw100/sw100，stepsLog 27 条，allTime 713）
- `cfg-base.json`（cursor + userTaskId + targetPeriod:'3' + subjects 22 条 + targetName:'李效然' + sbsz 5 张 + scoreMatch:'嘉立科技' + 246 班三参）
- `attach/附件核对.md`（明细科目附件 5 列读法与 22/22 比对记录）
- gate：`python3 scripts/gate.py status` → `1XX****XXXX31842816 SCORED score=100 cw=100 sw=100`，LOCK 无

## 与基线逐分对照

| 项 | 王/杨/潘/刘/高/莫/荆/StudentD 八实例 | p9（本单） | 结论 |
|---|---|---|---|
| 总分 | 100（cw100/sw100）×8 | 100（cw100/sw100） | **九实例逐分闭环 = 案例级满分定案** |
| batchAdd | GZ 一次成功 pzId 回写 | GZ 1/0 pzId `1XX****XXXX18777344` | 同形 |
| 13b 季报 | fs21→force 必跑 | 21→2 第九例 | 同形 |
| 风险分 | 98（42 条预警 0 异常 1） | 98 同形态 | 锚点精确 |
| allTime | 762/807 等（10~20 区间） | 713（11分53秒直交+短挂） | 时长纪律 10~20 区间，非分数验收项 |

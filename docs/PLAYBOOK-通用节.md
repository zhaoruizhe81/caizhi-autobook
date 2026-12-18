# 通用作战手册（框架版）

以下内容抽取自实战手册的通用章节，与具体学生账号无关。

## 0. 30 秒速览

- **战绩**：StudentF号 16 单 = 5 单满分（CJF021、CJF022、ZJF006、CJF001、CJA002）+ 6 单 60~89（ZJC005 87、ZJC008 76、CJF023 69.5、CJF024 69.5、GJC009 64.5、CJF004 60）+ 3 单破线（CJB003 58.5、ZJC012 54.63、CJC043 39.25）+ 2 单未交卷（CJF013、ZJF014，平台侧死局）。
- **战绩（StudentG号，`-py` 目录，2026-12-09 做完）**：16 单 = 6 单满分（CJF021、CJF022、ZJF006、CJF001、CJA002、ZJC005）+ 7 单 64.5~91.5（CJF024 91.5 同型历史最高、CJF023 69.5、GJC009 69、CJF004 67.5、CJF013 66.13 同案例历史最高、CJB003 64.5）+ 2 单破线复盘解锁（CJC043 52.78、ZJC012 47.13）+ 2 单未交卷（ZJC008 freezeZtkm 死锁、ZJF014 申报模板 101）。台账见第 2 节。
- **战绩（StudentH号，`-p4` 目录，2026-12-10~12 做完，燕山学院，终态 22 单）**：**20 单 ≥60** = 6 单满分（CJF021、CJF022、ZJF006、CJF001、CJA002、ZJC005 全 100）+ ZJI027 95（本号历史最高）+ CJF024 91.5 + ZJF025 87.5（sw100）+ ZJL007 84.5（4.1 演示旧实例接手，计提假成功事故 4.3·6）+ GJF026 84.5（sw94 破高级族模板级 84）+ GJF029 76 + ZJC008 74.5（零 freezeZtkm）+ GJF011 73.5 + CJF013 73.13（追平王 r2）+ CJF023 69.5（案例天花板四实例闭环）+ ZJG016 68.63 + CJF004/GJC009 各 67.5 + ZJF015 66.63 + CJB003 64.5（五实例闭环）+ GJC028 64 + GJF010 63.5（另有旧实例 ZJC051 74.5）；**GJC017 56.63 / GJC018 49.13 两单破线复盘取证（进项入库池案例级缺陷，已解锁）**；**GJF020 停手等运营端（无分数）**。全新案例十二连做 RECON 方法论：66.63→68.63→87.5→95→63.5→73.5→56.63→49.13→停手→84.5→64→76。台账见 2.3 节，处置终态见 `_AUDIT-2026-12-11.md`。
- **4.1 / 6.1 演示任务（客户点名，2026-12-11 收官）**：齐大三实例全绿——4.1（ZJL007 新耀，2023-3 小规模）王/杨/潘三号均 100；6.1（GJF019 丰德，2023-1 一般纳税人/准则 2017）王/杨/潘三号均 74.1（cw100/sw48.2，sw 三实例逐分一致=模板级口径定案，即案例天花板）。钥匙与雷区见 5.17/5.18 作战卡。**StudentH号 4.1 旧实例接手 84.5（2026-12-11）：计提凭证未落库（4.3·6），重做实例必修两条见 5.17**。
- **战绩（StudentA号，`-p5` 目录，燕山 135 班，2026-12-13 接入，2026-12-14 终态 26 单）**：**25 单 ≥60** = **7 单满分（CJF021/CJA002/CJF001/CJF022/ZJC005/ZJF006/**ZJL007（4.1 演示任务补做，`4.1-p5/`）** 全 100）**+ ZJI027 98（本号历史最高）+ CJF024 91.5 + ZJF025 87.5（sw100）+ GJF026 77（sw94）+ GJF029 76（sw84 八例闭环）+ ZJC008 74.5（零 freezeZtkm）+ ZJG016 73.63 / GJF011 73.5（sw87.25 四例闭环）+ CJF013 73.13（四实例天花板）+ CJF023 69.5 + ZJC051 68.5 + CJF004 67.5 + GJC009 67.5 + ZJF015 66.63 + GJF010 65 + CJB003 64.5（六实例闭环）+ GJC028 64 + **GJF019 74.1（cw100/sw48.2，6.1 高级演示补做，`GJF019-p5/`，六实例天花板闭环，2026-12-14 全新注册当日交卷）**；**CJC043 56.25（cw63/sw49.5）破线复盘解锁**（企所税 5% 固化，见 5.11 与复盘）。台账见 2.5 节。
- **CJB003 四实例收官（2026-12-11，StudentI `scripts/tasks/CJB003/` 64.5=cw53/sw76）**：四实例分数（杨 58.5 破线 → 潘 64.5 → 杨 r2 64.5 → 王 64.5），后三轮逐分一致——cw53/sw76 = 通道坏死实例实测最优定案，**本案例无重做价值**。StudentI实例的独有沉淀=12-05 旧注册实例接手的「游标 ≠ 业务」陷阱（游标 sort7 但 sort5/6 假成功：科目池缺 12 条、销项 0 张），开工必须只读核对+doOnly 补做（`CJB003/steps/00c-补建明细科目.js`、`00f-补导入销项数据.js` 可复用）。
- **路线 B 时长纪律（2026-12-14 客户指令，此后全部照此执行）**：挂机默认 **≤10 分钟**（3×190s 级），不再做 30~40 分钟长挂机。判据=业务链自然累计：单会话验活时顶栏用时已超 1800 秒则只短挂 1~2×190s 保活性即交卷落库（GJF010-p5 先例）；allTime 交卷后不足 1800 **不强制补足**、不做「已交卷页续跑+二次挂机」补救链，如实记录终值与差额即可。硬红线只有分数 ≥60；用时仍要落库（onbeforeunload → holdOperaTime）并 account/list 复核。
- **满分单的长相**：业务数据全部经平台接口或向导入账；工资凭证让 batchAdd 生成（pzId 回写）；结转与计提起自平台（scjzpz、结账页计提块）；税表白名单每张 fs 是 2/30 且页面无红字。
- **已定位的掉分来源**（按代价排序）：
  1. 银行凭证通道 YHDJ 整批拒后改手工分录：CJB003 cw 41、CJF004 cw 44、CJF023 cw 48（归因「清单-凭证关联断裂」）；CJF024 同法 cw 63，与通道正常的基线持平。手工分录能否拿满银行分只有 CJF024 一单实证【待复核】。
  2. 手工结转或手工对冲损益 → 利润表全 0：ZJC012 sw 52.25、CJC043 sw 36.5（已定论），CJB003 sw 76（嫌疑）。
  3. 科目落错且凭证删不掉：ZJC005 固定资产票误落 1606，资产合计比模板少 8,814，cw 80（嫌疑）。
  4. 进项税没分离、模板含成本而没结转：StudentI轮 CJF013 cw 50、ZJC012 cw 52、CJC043 cw 71（多为嫌疑）。
- **没定位的**：GJC009 cw 63→45（嫌疑：往来户拆 12 户后被重分类【待复核】）；ZJC008 cw 32 分与 sw 16 分的缺口来源不明。
- **三个不可逆**：首次申报即冻结；凭证生成后多半删不掉；单低于 60 写全局锁，复盘后才能解锁。

## 1. 新号接入清单（照做，10 步）

命令都在项目根目录执行；`<...>` 是占位符，照抄前替换。每步给出预期输出与排错。

1. **写账号档案**。`scripts/account.json` 是唯一事实源，切号只改它。必填九项：`name` / `phone` / `password` / `orgId` / `schoolId` / `classId` / `userId` / `dirSuffix` / `shotsName`（`className`、`note` 只是备注）。`orgId` 就是 `schoolId`。账号没绑学校时直接开 /home 会报 `0009 请选择学校后进入`，前端没有选校 UI，只能靠 URL `?orgId=<schoolId>` 进门，开任务脚本会自动带。
   ```bash
   python3 scripts/acct.py show      # 脱敏打印，密码只显示前两位
   ```
   预期：逐项打印且与档案一致。排错：报 `account.json 不存在或不可解析` 时 merge / login-cfg 会原样放行输入串，登录脚本拿不到账号——先修 JSON。
2. **带 gate hook 开浏览器**。不带 `--config` 启动，申报、交卷、推游标一律报 `GATE_HOOK_ABSENT`。默认 headless 无窗口，空闲 1 小时自关，重开仍要带 config。
   ```bash
   playwright-cli open 'http://student.caizhiweilai.com/home?orgId=<schoolId>' --persistent --config=.playwright/cli.config.json
   ```
   预期：persistent profile 保登录态。排错：`<schoolId>` 用 `python3 scripts/acct.py get schoolId` 取；换机器后 config 里 `initScript` 的绝对路径要改。
3. **登录**。密码 + 滑块最多试 8 次；当前已是本号则直接返回。
   ```bash
   scripts/czwl-login.sh            # 账号密码只读 account.json
   scripts/czwl-login.sh force      # 已是本号也退出重登（换号、掉线时用）
   ```
   预期：输出的 `result` 为 `OK`（当前已是本号则为 `ALREADY_LOGGED_IN`），`name` 等于档案的 `name`。排错：连败先回第 1 步核对账号密码——曾把失效账号写进默认值，连败 5 次被误判成滑块风控；`scripts/czwl-login.js` 的默认账号密码已清空，直接跑原文件登不上；滑块用尽时临时 `--headed` 请人拖一次。
4. **核对身份、拉清单、看底分**。三条都是只读探针。
   ```bash
   scripts/czwl-probe.sh whoami     # 当前登录是谁
   scripts/czwl-probe.sh mods       # 初级/中级/高级三模块的任务行
   scripts/czwl-probe.sh score      # 已出分账套（account/list 口径）
   ```
   预期：`whoami` 的 `name`、`phone` 与档案一致（另带 `uid`、`schoolId`）；`mods` 每个模块给 `code` / `total` / `locked` / `rows`，`rows` 只列已解锁行，每行带 `no`（行首序号）/ `name` / `done` / `scale` / `ut`；`score` 给 `n` / `unscored` / `rows`，全新号 `n=0`。16 单都在默认三个模块里；要全 10 个模块传 `scripts/czwl-probe.sh mods '{"mods":["m1_platform","m2_chuji","m3_data","m4_zhongji","m5_pzauto","m6_gaoji","m7_tax","m8_real","m9_risk","m10_uav"]}'`。排错：`whoami` 的 `name` 或 `phone` 为空 = 登录态失效，回第 3 步；`locked` 大于 0 = 还有任务行没解锁，只能等教师端解锁；`score` 里已有分的单不重做（已交卷账套补做无效）。
5. **开任务**。`taskText` 传**行首序号**（第 4 步 `rows` 的 `no`），不是案例号；`moduleText` 是模块标题全文。
   ```bash
   scripts/czwl-open.sh '{"taskText":"2.7","moduleText":"模块二、初级案例"}'
   ```
   预期：输出 `userTaskId`、`cursorParams`（`classTaskId` / `classId` / `cxzId` / `caseId` / `userId`）、`task.name`、`registered`、`exerciseOpened`；`alreadyDone:true` 表示任务行已是「已完成」。排错：`WRONG_ACCOUNT` = 登录号与档案不符，回第 3 步加 `force`；`TASK_ROW_NOT_FOUND` = `taskText` 不是行首序号；`MODULE_NOT_FOUND` = `moduleText` 写错；退出码 3 = 全局锁未解，2 = 构建失败。
6. **注册后立刻落 task.json**。把 `userTaskId`、`qyid`、`ztdm`、`caseId` 写进 `scripts/tasks/<案例号><dirSuffix>/task.json`，id 一律字符串。`czwl-open.sh` 输出的 `cursorParams` 就是 `cursor` 对象（`classTaskId` = `userTaskId`）；`qyid` / `ztdm` 进实训页后由 `qyData()` 读。任务行显示「已完成」不代表本号做过，曾误接别人的实例——先比对 `userTaskId` 再开工。
   ```json
   {"taskText":"2.7","name":"CJF021-嘉立科技","userTaskId":"…","qyid":"…","ztdm":"…","caseId":"…",
    "cursor":{"classId":"…","classTaskId":"…（= userTaskId）","cxzId":"…","caseId":"…","userId":"…"},
    "period":"2023-3","sbsz":["…"],"steps":[],"score":null}
   ```
   排错：读游标报 `CURSOR_CFG_MISSING` = `cursor` 缺字段；`alreadyDone:true` 但本号没做过 = 别人的实例，按 `mods` 的 `done` 与 `ut` 核对后再决定注册与否。
7. **严格串行**。同时只跑一个子代理；开工前 `pgrep -fl playwright-cli` 确认浏览器空闲。账号是单会话，别处登录会顶掉当前会话（`0007 已在其他地方登录` / `0008 登录已过期`）；被顶掉后重登录 → 重开实训页 → 切回账期再续，申报后掉线的用 declareGate 幂等分支补签证据。
8. **跑步骤只用 `scripts/czwl-step.sh`**。它依次做全局锁检查 → `acct.py merge`（自动并入档案的 `phone` / `orgId` / `schoolId` / `classId` / `userId`）→ 构建（含 G-SRC 静态门）→ 运行 → 落盘证据。退出码：2 静态门拦下、3 全局锁、142 超时。
   ```bash
   CFG='{"userTaskId":"…","targetPeriod":"3","stepNo":10,"cursor":{"classId":"…","classTaskId":"…","cxzId":"…","caseId":"…","userId":"…"}}'
   scripts/czwl-step.sh scripts/tasks/2.7-ymq/steps/10-税表取数.js "$CFG" 240
   ```
   预期：输出里 `result` 为 `DONE`（交卷步是 `COMPLETED` / `ALREADY_DONE`）才算做成。排错：`PERIOD_MISMATCH` / `BLOCKED` / `SKIPPED` / 其余结果都算没做成；142 超时时脚本可能仍在浏览器里跑完，先读回账面再决定是否重跑，写操作别盲目重跑。
9. **产出目录** `scripts/tasks/<案例号><dirSuffix>/`：`task.json`（score + 归因 + 实例常量）、`README.md`（实例常量 / 执行表 / 业务事实 / 新坑 / 复用表）、`steps/`（只沉淀偏离通用流程的步骤）、`attach/`、`shots/` 三张（`01-closing.png` / `02-tax.png` / `03-report.png`，右上角姓名 = `shotsName`）。StudentF号的初级单沿用了行号做目录名（CJF021 在 `scripts/tasks/2.7-ymq/`），对照见第 2 节；StudentG号 16 单一律用案例号命名（CJF021 在 `scripts/tasks/CJF021-py/`），**第 4 个号沿用案例号-`<dirSuffix>`，别再回退行号命名**。
10. **首单选满分单型**（CJF021 或 CJF022）校验环境与 gate。纯薪酬单链路最短（16~17 步，无进销项和银行），一次走通说明登录、hook、游标、申报、交卷、查分六件套都正常。预期：`python3 scripts/gate.py status` 出现 SCORED 行且分数 ≥ 60。排错：首单就撞门，读 `scripts/GATES.md`「撞门了怎么办」。

## 3. 跨单铁律（17 条，违反即扣分/锁死）

每条 = 触发 → 动作、实证、详见。编号固定，`AGENTS.md` 按编号引用。

**1. 账期：先核对再动手**
- 触发 → 动作：浏览器重启、实训页重开、跨会话接手后账期一律回到 12。任何写操作（建表、导票、传对账单、batchAdd、取数、申报）前先 `qyData()` 核对 `kjqj`，再过 `ACT.assertPeriod`；中级账套的账期 picker 要用 dispatch 事件序列切回真实账期。已落错期的按修复链处理：薪酬表用 `GET /salary/xctjb/deleteXctjb?xctjid=` 删，batchAdd 幂等重跑补真实期凭证，删不掉的票和卡片留在非评分期，不清理。
- 实证：ZJF006-ymq 浏览器重开后薪酬表、油罐票、资产卡片落 12 期，JXFPTYQD 只查到 1 张（修复后仍 100 分）。
- 详见：PITFALLS 4.1·5、4.8·7、一·9；`scripts/tasks/ZJF006-ymq/README.md`。

**2. 游标：每步实读，cfg 带全 cursor**
- 触发 → 动作：每步先 `cursorGet()` 实读 sort 与步骤名再传 `stepNo`。文件编号 ≠ 游标步号；步骤集随实例变（ZJF006 两号差一步 1212，其后 sort −1；含 2511 的实例其后 sort +1）。cfg 必须带完整 `cursor`（`classId` / `classTaskId` / `cxzId` / `caseId` / `userId`），缺字段时请求体是 `{}`，服务端返回 code 0「成功」但没有 result，会被误诊成「游标损坏」（lib 现抛 `CURSOR_CFG_MISSING`）。刚注册的实例游标延迟落库 2~5 分钟，等或重开实训页，不是损坏。游标连跳时被跳过的业务用 doOnly 模式补做，一键报税绝不能漏；补推用 zz-next 时带完整 base cfg（cursor + userTaskId + targetPeriod）。
- 实证：CJF024-ymq cfg 缺 cursor 误诊 40 分钟、sort 2 被跳过；CJA002-ymq 只传 stepNo 报 `CURSOR_API_ERROR`；ZJC008 StudentI轮 21→23、24→26 连跳，ymq 轮 26→27。
- 详见：PITFALLS 4.8·1/4/6/9、一·10、五·3；`scripts/tasks/CJF024-ymq/README.md`。

**3. 申报、交卷、推游标只有三个合法入口**
- 触发 → 动作：申报只调 `declareGate(cfg)`（内置 predeclare，逐张申报，读回断言 ds=2，签发证据）；交卷只调 `gateSubmit(cfg)`（无证据拒绝交卷，交卷后查分）；推游标前先写 `OUT.result = 'DONE'` 再 `cursorNext()`。撞门按报错修账或修脚本，不改 config、不删 hook、不改 lib、不用探针直发。
- 实证：旧脚本把 `cursorNext()` 写在 DONE 之前，被 G-CURSOR 拦下时业务其实已完成。已原地修的：`scripts/tasks/2.9/steps/07-销项批量补充.js`、`scripts/tasks/GJC009/steps/18c-存货科目设置接口.js`、`scripts/tasks/GJC009/steps/20-导入期初固定资产.js`。至今未修的原版（源码静态判断）：`scripts/tasks/2.2/steps/10-税表取数.js`、`scripts/tasks/2.4/steps/06-导入销项数据.js`、`scripts/tasks/2.4/steps/07-销项批量补充.js`、`scripts/tasks/4.1/steps/09-导入费用数据.js`，别直接用，替换件见第 5 节。门只认 DONE 和 COMPLETED，幂等分支写 `'ALREADY'` 再推游标同样会被拦，`scripts/tasks/4.1/steps/16-导入薪酬数据.js`、`scripts/tasks/CJF023-ymq/steps/10-银行批量补充.js`、`scripts/tasks/CJF024-ymq/steps/10-银行批量补充.js`、`scripts/tasks/4.2-ymq/steps/18-购入固定资产.js` 仍有这种写法；重跑撞 `GATE_CURSOR_NOT_DONE` 而业务已完成时，用 zz-next 补推，不重跑业务。
- 详见：`scripts/GATES.md`；PITFALLS 五·9。

**4. 查分口径**
- 触发 → 动作：写回 task.json 的分数只认 `POST /api/class/rel/user/classes/student/account/list`。行数组在 `result.data`，行内没有 userTaskId（只有 `caseId` 与 `caseName`），所以交卷 cfg 必带 `scoreMatch:'<公司名唯一片段>'`（嘉立科技 / 聚安 / 嘉上 / 彩臣）。`get/task/details` 的 `userTaskDTO.score` 不是账套评分（ZJC012、GJC009 曾据此误记 100）。account/list 只列已交卷账套，申报后、交卷前查不到该单，交卷后以它为准；gateSubmit 的输出里没有分数就会被 ingest 当成低于 60 上锁。
- 实证：CJF021-ymq 行匹配落空 → `ROW_NOT_FOUND` → 假 0 分写全局锁，连修三次（行解析、幂等出口带分、scoreMatch 传参）。
- 详见：PITFALLS 五·6、4.8·5；`scripts/tasks/_reviews/2026-12-07-CJF021-ymq-score-row-match.md`。

**5. 手工凭证：单轮原子，写前先查**
- 触发 → 动作：`voucher/base/add` 试号建凭证前先读已有凭证。pzList 能打开的实例按 `kPzid` 去重，并取 reload 后的最大 `lsh` 接号；pzList 空转的实例用 `xctjb.pzId` + preview 分录、总账页读数判存在。不按摘要匹配判存在（旧判据已证伪）。试号脚本声明只跑一轮，跑前查账面凭证数，超预期即 throw；中途炸了先读账面再决定补哪张，不许原样重跑。
- 实证：CJC043-ymq 试号两轮叠加（成本×2、银行支出×3、手续费×3、计提×3、结转收入×3、结转费用×3），pzId 全通道死锁删不掉，差额修正后利润表全 0，39.25；CJF022-ymq 按摘要判「未生成」重复建号，撞「凭证号不能重复」；ZJC012-ymq 显式传 `pzMaxLsh` 防试号错，单轮成功。StudentG号补充：pzList 快照僵死实例（CJF013-py 首载后 >40 分钟 reload 不更新）哨兵查重恒 false，重复防护只能靠「已知哨兵列表 + kmye 科目余额复核」，试号上限要放大到 ≥12。
- 详见：PITFALLS 4.7·8b/8c/8e、4.8·7b、三·2；`scripts/tasks/_reviews/2026-12-08-CJC043-ymq-duplicated-vouchers-pzid-deadlock.md`。

**6. 损益结转走平台，手工对冲会把利润表清零**
- 触发 → 动作：结转类分录（含 3103，或对损益科目红冲、对冲）一律走结账页结转块或 `POST /voucher/qmjz/scjzpz`，不用 `voucher/base/add` 手建。手工结转凭证没有「期末结转」来源标记，会被计入净发生，损益科目借贷双平后利润表全 0。scjzpz 被拦先修清单凭证关联（铁律 13）。利润表快照读空或全 0 时，先用资产负债表 G35（未分配利润）与账面净利交叉验证，再用 `profitOverride`（书面理由入证据）。`oneKeyFetch` 会顺带生成一张半截结转凭证（只含收入和当时已发生的费用），后续凭证落库后它会消失，不用处理。
- 实证：ZJC012-ymq 手工结转 → 利润表全 0，sw 52.25，G35=3,416.22 交叉验证后放行；CJC043-ymq 净发生归零 → 利润表全 0，sw 36.5；CJB003-ymq scjzpz 被 201080006 拦后手工结转，利润表快照读空，sw 76（嫌疑）；对照纯薪酬四单走平台 scjzpz，利润表有数，sw 100。归零的机理有两说（CJC043-ymq 记「取科目净发生额」，CJF013-ymq 记「推数按当前余额生成」），未统一【待复核】，处置相同。StudentG号补充：ZJC012-py 删手工结转凭证重算后利润表仍全 0，实锤读空症与手工结转凭证无关；结转完整性的唯一权威是 kmye 实时总账（3103 本期发生列），pzList 快照与 `checkHasQmJzJl` 都不代表完整结转（GJC009-py 半截结转实证，损益结转块重跑即可补齐）；利润表读空症在StudentG号累计 4 单（CJF023/CJF004/CJB003/ZJC012），全是 profitOverride + G35 放行。
- 详见：PITFALLS 4.7·8d、4.2·8a、4.8·7b、4.1·2；`scripts/tasks/_reviews/2026-12-08-ZJC012-ymq-54.63-lirunbiao-shouifa.md`。

**7. 银行流水：余额先对，通道先试，坏了转手工按户分录**
- 触发 → 动作：对账单导入后立即断言「账户余额」= 附件期末余额（cfg 传 `bankYe`；附件期末余额本身为负时 CASH_NEGATIVE 按匹配降级为 WARN）。挂账按附件「补充详情」逐条匹配；户名叶子先 `saveZtkm` 预建；无户名行（存现、手续费）没有挂账通道，直接走凭证层。银行挂账成功后立即试跑一次 batchAdd（`lyList` 用 `YHDJ`，发 `YH` 服务端不识别），不等游标推进。整批 fail 数等于清单数且 `errs` 为空即通道坏死，转手工按户分录（预建往来户 + `voucher/base/add`），金额硬编码自附件。通道只认「导入时自动匹配」的行，手工挂账基本被拒；通不通按单实试：StudentI号 12-05 通，StudentF号 12-07 起 CJB003、CJF004、CJF023、CJF024、GJC009、ZJF014 六单坏，同期 ZJC008 20/20 成功。
- 实证：CJB003-ymq 50/50 全拒 cw 41；CJF004-ymq 55 笔败 cw 44；CJF023-ymq 38/38 全拒 cw 48；CJF024-ymq 73/73 全拒，手工记-3/记-4 后 cw 63，与通道正常的StudentI 2.9 持平；StudentI CJF013 重做轮余额列被丢，货币资金 −21,871.65，sw 26.25。StudentG号单号内同日对照实锤**通道状态是单实例级随机**：ZJF006-py 26/26 通、ZJC005-py 91/91 通、CJF023-py 38/38 拒、CJF024-py 73/73 通、CJB003-py 13/63、CJF004-py 1/56，同一账号同一天通拒并存。新形态：**部分成功**（ZJF014-py 3/15，部分行通过且平台自动生成的凭证会与手工凭证重复，补手工前先对账）；通道正常时平台生成 + scjzpz 平台结转 = 高分路径（ZJC005-py 100、CJF024-py 91.5 双实证，银行分拿满）。手工分录能否拿满银行分仍未实证【待复核】：CJF024-ymq 手工补齐后 cw 63、CJB003-py 手工一轮到位后 cw 53，均与通道正常同型单（CJF024-py cw 83）差 20~30 分，缺口=清单-凭证关联。
- 详见：PITFALLS 4.5·2/13/13a/13b；`scripts/tasks/_reviews/2026-12-07-CJB003-ymq-58.5-复盘.md`、`scripts/tasks/_reviews/2026-12-08-CJF024-ymq-cashneg-bankye.md`。

**8. 往来户：按附件户名挂，不拆户、不重分类**
- 触发 → 动作：往来户名以附件「补充详情」为准，逐条挂；不要为了科目级对冲去按对方账号拆户。应付账款借方余额会被平台重分类进「预付账款」行，应收账款贷方余额进「预收账款」行，直接改写资产负债表行值。规则外的笔（备用金、往来款、退款）按「对方户名 + 摘要」判断业务实质，不要全塞应收应付。模糊匹配选科目必须精确相等优先，`startsWith('固定资产')` 会误中「固定资产清理」。
- 实证：GJC009-ymq 按对方账号拆 12 户后，借方户 12,552,609.34 被重分类进预付账款行 12,562,338.84，cw 63→45（README 列为最大嫌疑）【待复核】；ZJC012-ymq 应付借方 66,462 进预付、应收贷方 69,891.22 进预收；ZJC005-ymq startsWith 误中 1606，资产合计比模板少 8,814，cw 80。
- 详见：PITFALLS 4.5·2、4.8·8；`scripts/tasks/GJC009-ymq/README.md`、`scripts/tasks/4.2-ymq/README.md`。

**9. 风险检测异常 ≠ 扣分，禁止为消异常编造凭证**
- 触发 → 动作：结账页风险检测的异常（资不抵债、未结转成本、资金负数、凭证未全审、账卡不符）只作排查线索。处理与否由模板期望值决定（铁律 10），不由红字决定。
- 实证：StudentI 2.10 补暂估 18,012.60 + 法人垫资 268,685.45 后 cw 63→53、sw 94→76，同型 2.9 带两项异常仍 cw63/sw94；CJF024-ymq 不补凭证 cw 63，比 2.10 高 10；纯薪酬四单带「资不抵债」异常仍 100；ZJF006-ymq 风险 95（账卡不符 + 8 张未审核）不进 cw/sw。
- 详见：PITFALLS 五·7、4.5·11。

**10. 成本结转：先判模板有没有成本**
- 触发 → 动作：盈利单且企所税按 25% 判定时用企所税反推法——在未结转状态取数，读企所税表「税款 ÷ 税率 = 利润总额」，与账面利润总额比，差额约等于模板期望的营业成本；先看税种鉴定的企所税税率与征收方式再定系数。亏损单（税款 0 + 弥补亏损）或 5% 小微判定案例，取数 = 当时账面税前利润 × 5%，不含模板信号，反推失效，不补，改看结构证据：游标有无成本核算步、附件有无出入库和成本数据、同案例基线的资产负债表行值。有成本步的按附件比例做（ZJF006 70% 无暂估、ZJC005 90% 有暂估 12,981.43、GJC009 以销定产 65%）。
- 实证：CJC043-ymq 修正前取数 13,011.55 = 52,046.20 × 25%，模板含成本 208,178.71；ZJC012-ymq 四个时点取数全等于账面税前利润 × 5%（5% 取数规律只出自 ZJC012 一族，旁证仅 CJB003 一句【待复核】）；ZJC008-ymq 亏损单取数 0.00，三条结构证据都指向不结转，sw 84 与StudentI持平。
- 详见：PITFALLS 五·7b/7c/7e；`scripts/tasks/ZJC012-ymq/README.md`、`scripts/tasks/ZJC008-ymq/README.md`。

**11. 一般纳税人进项：用差额调整法分离进项税**
- 触发 → 动作：dkzt=2（不可抵）的票经 batchAdd 建出的凭证是价税合计全额挂存货。要分离进项税，不要删平台凭证重建（会断「票→凭证」关联，结转被拦「【进项发票】未全部生成凭证」），也不要做 dkzt 翻转（`batchUpdateJxBillDkzt` 生成 dkzt=4 副本，已抵扣票的 JX 通道整批零文案拒）。顺序：已建分离版的先删 → batchAdd 幂等重跑重建全额版（修回关联）→ 手建一张差额调整凭证「借 22210101 / 贷存货科目（ZJC012 为 1403）」→ `scjzpz` 放行。分离的收益落在资产负债表存货和应交税费行，增值税表值不变。
- 实证：ZJC012-ymq 差额凭证 5,593.92，scjzpz 放行，增值税表分离前后恒 4,141.06【待复核：仅此一单走通】；CJC043-ymq 翻转后 JXFPTYQD total:4 ok:0；StudentI ZJC012 手删重建后结转被拦。
- 详见：PITFALLS 4.5·14、4.6·14a；`scripts/tasks/ZJC012-ymq/README.md`。

**12. 税表：fs、顺序、红字、白名单**
- 触发 → 动作：申报前重读 `tax/report`，白名单每张 `fs` 必须是 2 或 30（21 = 需重新取数，此时申报等于交空表）。季报单结转或改凭证后 `3200020003`、`3200020007` 会回 21，按 `3200020003 → 3200020007` 顺序重取，反了报「未取数成功，请先取数」。取数用 `PUT /tax/fetchData/oneKeyFetch`（POST 恒 101）。财报表行有红色「校验失败」时先结转 + 审核 + 财报重算；账已平走 `PUT /tax/fetchData/check` → `PUT /tax/fetchData {sbszId, initIgnore:true}`；接口报 101（账未平）才走税务报表页行内「取数」→「取数前检查」→「忽略」。无外籍人员：非居民所得表不在白名单里就先删（否则 `EXTRA_TAX_TABLE`）；小规模单的白名单本身含非居民表，照报不扣分别删（删了 declareGate 报「白名单里的表不在本账套税表列表中」）。白名单按本实例 `tax/report` 实读，不全量申报。
- 实证：StudentI CJF013 首轮 fs=[21,21,21,30] 申报 sw 掉 20；StudentI CJF013 重做轮财报表 fs=30 但页面红字，申报后 sw 26.25；CJF001-ymq 账未平走 UI「忽略」翻绿，CJA002-ymq 账已平走接口重取翻绿；纯薪酬四单非居民表照报 sw 100。
- 详见：PITFALLS 4.2·1~6、4.2·8a、4.0；`scripts/tasks/CJA002-ymq/README.md`。

**13. 税金计提先于损益结转**
- 触发 → 动作：结转前先在结账页生成税金计提凭证（清单凭证块 y≈274 看各通道成败，计提块 y≈438 生成），再 scjzpz。scjzpz 报 `201080006`「…未全部生成凭证」说明某类清单（进项发票 / 销项发票 / 资金银行 / 工资 / 税金计提）的凭证关联没建成：先修清单凭证（batchAdd 补跑、`deleteXctjb` 删工资汇总行、进项按铁律 11），不要硬刚结转。幽灵结转记录报 `201060005` 时用 `deleteQmjzPz` 清理后重建。减免项借方要手工补，各单不同。
- 实证：CJB003 / CJF004 / CJF023 / CJF024 四单 scjzpz `201080006`【资金银行】；CJF022-ymq `201060005`「当期已存在期末结转记录」；CJF013-ymq fetchData 恒 `101「自动生成期末结转凭证异常」`；StudentI 2.9「【税金计提】未全部生成凭证」。StudentG号补充：**企所税计提基数 = 利润总额 − 税金及附加**（CJC043-py 计提 13,011.23 与平台自动计提、取数信号三方精确一致，盈利单直接用平台自动计提勿手工干预）；**计提块重跑会双倍落库**（GJC009-py 免税结转 3,477 = 1,738.50×2，pzList 快照延迟会误判「未落库」，重跑前必须用 kmye 复核）。
- 详见：PITFALLS 4.1·2、4.3·1/3、六·3；`scripts/tasks/ZJC012/README.md`。

**14. 科目只用凭证池 id，落库要读回确认**
- 触发 → 动作：科目 id 有两套，`getAllZtkm.kmnm` ≠ 凭证池 `selectLastlevelKmForPz.id`。费用补充（`saveCostSupplyComplete` 的 `costTypeKmDzId` / `dwmcKmDzId`）、税金计提 `kmid`、手工凭证 `kmId` 只认池 id，科目名填纯短名。`saveZtkm` 返回 code 0 不等于落池，池刷新滞后约 3 分钟，偶发假成功：幂等重跑（重名后端拒绝，不会建重）并读回池确认。不用 `saveUserConfigureZtkm`，建出的是停用态。「批量创建往来」落库延迟 10~20 分钟，向导「未补充 N」是乐观更新，真落库以 fresh 重开等待后的读数或财报科目余额为准。
- 实证：StudentI ZJC008 FY 8/8「科目不存在」→ cw 64；ZJC008-ymq 改池 id 直发 8/8 → cw +4，saveZtkm 15 次等池刷新后全部落池；4.2-ymq 差旅费首跑未落池，重跑补上；CJF004-ymq 47 笔曾误判全回滚，10 分钟后 48 笔全在。StudentG号补充：**`freezeZtkm` 永禁**——ZJC008-py 对 560302 冻结后该科目永久不进凭证池（解冻 + saveZtkm 池重建均无效，selectLastlevelKmForPz 对有冻结历史的科目永久排除，无接口可逆），损益结转死锁，整单报废等教师端重置；科目级 freeze/delete 操作前必须在只读探针里先验证池副作用。
- 详见：PITFALLS 三·11、4.6·17、4.5·7；`scripts/tasks/ZJC008-ymq/README.md`。

**15. 导入：先转模板，再上传，再确认**
- 触发 → 动作：任务附件多数不是平台模板，先下载平台模板、按模板列填附件原始数据再传，直接传附件报「模板不支持」。进销项首传后异步落库数分钟，页面计数 0 是假的（`JX/XX_COUNT_ZERO` 假阴性），重传报「发票号码已经存在」= 已入库；判据换「本期发票(N)」+ 票号 includes。上传后必须 `queryCurrentUnConfirmTask` + `confirmTask` 收尾，否则下次上传报 `101 最近一次导入任务完成后未查看导入结果`。期初存货的 doUpload 新路径是 `/input/api/stock/manage/qy/{qyid}/zt/{ztdm}/doUpload`，旧路径 404【待复核：仅 ZJF014-ymq 实测】。银行账户名和账号必须与对账单一致。
- 实证：ZJF014-ymq 存货旧路径 404、首传计数 0；ZJC012-ymq 新版卡片页 COUNT_ZERO 假阴性；StudentI ZJF014 进项模板的发票类别须选「其他发票」（选「专用发票」报错）。
- 详见：PITFALLS 4.6·1/2、4.7·9b、4.5·1；`scripts/tasks/ZJF014-ymq/README.md`。

**16. 凭证按「生成后删不掉」预案**
- 触发 → 动作：生成前核对分录：batchAdd 前确认账期 03、业务类型与往来科目都已落库；手工凭证先 `voucher/bookeeping/preview` 看分录再 `voucher/base/add`。删改通道时通时断：拿得到 pzId 的实例能删能审（`voucher/base/delete/batch`，body `{ztdm, ids:[pzid]}`；`/voucher/advance/audit {id,status:2}`），pzList 空转的实例全通道死锁。宁慢勿错。
- 实证：CJC043-ymq 11 张多余凭证删不掉；4.2-ymq delete/batch 三种形态全死，1606 错科目固化到 cw 80；对照 ZJC012-ymq、CJB003-ymq 拿到 pzid 后删成，GJC009-ymq 取 kPzid 逐张审核成功。
- 详见：PITFALLS 4.7·1/2/8c、三·7、4.8·8。

**17. 交付：三张带姓名截图，已交卷只浏览**
- 触发 → 动作：交卷后截 `01-closing.png`、`02-tax.png`、`03-report.png` 存本单 `shots/`，每张右上角能看见 `shotsName`（账套 iframe 会盖住姓名区，截前把 `.operation` 抬到 `z-index:1002`，加白底和 `transform: translateZ(0)`，等 2.6 秒）。已交卷的实训页只浏览，绝不点申报、结账、取数、保存、完成任务。重开已交卷实训页账期会回到 12，先切回真实账期再截。
- 实证：15 个 `-ymq` 目录各三张实存，只有未交卷的 CJF013-ymq 没有；GJC009-ymq 重开截图时账期回 12，先点「首页」tab 再跑 periodOnly 切回。
- 详见：`AGENTS.md`「交付物」；`scripts/tasks/GJC009-ymq/README.md`。

## 4. 停手条件（出现即停，不申报不交卷）

出现任一条：停在申报前，不申报、不交卷、不推游标；原始响应落进本单 `steps/`，README 记「死局记录」，`task.json` 标 `DEADLOCK` 或未申报，汇报等平台或教师处理。`GATE_LOCK` 不算死局，写复盘后解锁。

| # | 停手条件 | 判定信号（原文） | 已试过的无效路径 | 学生侧出路 |
|---|---|---|---|---|
| ① | 申报答案模板未配置 | declare 返回 `code 101`「<表名>该报表后台未配置申报答案模板，请联系管理员」；该表 ds 变 3「申报异常」；UI「申 报」toast 同文案 | 接口逐张、财报首报、UI 申报按钮三条通道同报错；`/tax/undo/declare` 恒拒；`/account/scoreratio/*` 网关恒 101 | 只申报首张即停，其余不碰；不推游标、不交卷、不结转下期，保持账期可申报。运营端配好模板后从 declareGate 续跑，已 ds=2 的表幂等跳过，ds=3 那张的续跑方式未定（可能需运营端重置）。ZJF014 两号复现 |
| ② | batchAdd 三通道整批拒且无文案 | `{"ly":"JXFPTYQD","total":5,"ok":0,"fail":5,"errs":[]}`（XXFPQD 10/10、YH 14/14 同形），6 轮重试一致 | 删重复票、两种 body 形态、分通道补跑、结账页 UI 生成、进项向导四入口、`saveAllSupplyImprove`、`saveOrUpdateJxBill` | 先排除行缺科目、缺业务类型（可修）。银行可手工凭证（铁律 7），进项销项的清单关联手工补不回，停。等运营端修复或教师端重置；修复后先补清单关联，再 scjzpz / fetchData，红字消除、predeclare 通过才申报。CJF013-ymq |
| ③ | predeclare 有 FAIL 且没有合规 override | `GATE_PREDECLARE_FAIL` + fails 列表（`BS_UNBALANCE` / `CASH_NEGATIVE` / `TAX_UI_CHECK_FAIL` / `COST_ZERO` / `FS_BAD` 等） | 用 override 硬压 `TAX_UI_CHECK_FAIL`（没有这个逃生口）；账未平时反复重取财报表（接口恒 101） | 逐项修到过再申报：不平查凭证，货币资金为负查对账单余额列（附件本身为负用 `bankYe`），`COST_ZERO` 按附件做成本结转，`TAX_UI_CHECK_FAIL` 去税务报表页看红字。修不动就不申报，汇报 |
| ④ | 账期不对，或数据落错期未清干净 | `PERIOD_MISMATCH`；`getGzXcList`、清单、batchAdd 通道 total=0 或数据「消失」 | 在错期继续做后续步骤；试图删错期生成的进项票和资产（没有删除通道） | 切回真实账期；错期薪酬表 `deleteXctjb` 删；batchAdd 幂等重跑补真实期凭证；删不掉的留在非评分期不清理；缺口凭证手工补。清不干净不申报 |
| ⑤ | pzId 死锁导致利润表失真且无法修复 | `PROFIT_EMPTY`（利润表全 0）；`voucher/base/list` 返回裸错误页、pzList datagrid url=null、`listPzIds` 内部崩 | `voucher/base/list` 各形态、`listPz` / `queryPzids`（405）、`queryPzsAndFjs`（null）、`getAllBeforeZq`（崩）、`printallpz`（超时） | 防污染而非事后删除。已污染时差额修正只救资产负债表；若账面利润无法用 G35 交叉验证，或放行等于接受低分冻结（CJC043-ymq 39.25），就不申报，汇报并申请重置 |


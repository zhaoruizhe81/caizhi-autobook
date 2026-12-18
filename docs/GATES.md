# GATES —— 文字红线已脚本化的硬门

> 建立于 2026-12-07。起因：CJF013 重做 38.13、ZJC012 重做 47.13，两单都不是蓄意作弊，而是执行者（子代理）遇阻就降级、惯性放行——文字约束被当建议。
> 原则：**不对就不行**。门挡的是「忘了 / 降级 / 惯性放行」；挡不住拥有 shell 的人蓄意改 config、删 hook（见末尾诚实边界）。
> 更新：2026-12-09。StudentF号 16 单实战后补齐 cfg 全集、fail/warn 码、`CURSOR_CFG_MISSING`、101 模板缺失与破线复盘流程。跨单铁律见 `scripts/tasks/_PLAYBOOK.md` 第 3 节。

## 一张表看全

| 门 | 在哪一层 | 拦什么 | 触发后的报错 | 逃生口（必须留书面理由） | 实证来源 | 验证 |
|---|---|---|---|---|---|---|
| **页面 hook** | 浏览器内（`scripts/gate/page-gate.js`，经 `browser.initScript` 注入每个 frame） | 申报（`/edu/tax/declare`、`tax/declare/batch`、`tax/declare/retryByGsId`）、交卷（`usertask/complete/task`）、推游标（`cxzstudenttaskrecord/update/case/task/next`）三类写请求，无有效许可一律发不出去 | `CZWL_GATE: declare 被拦截：NO_PERMIT` 等，共 14 个原因码：`LOCKED`（上一单 <60 未解锁）、`STORAGE_UNAVAILABLE`、`NO_PERMIT`、`SCOPE_MISMATCH`、`PERMIT_EXPIRED`、`PERMIT_USED_UP`、`BODY_UNPARSED`、`QYID_MISMATCH` / `KJQJ_MISMATCH` / `KJND_MISMATCH`、`SBSZ_MISSING` / `SBSZ_NOT_IN_PERMIT`、`TASK_MISMATCH`，第 14 个 `ERROR` 是 hook 自身异常时的放行记录 | 无。许可只能由 `declareGate` / `gateSubmit` / `cursorNext` 签发 | 手写探针 400+ 个可绕过一切 | ✅ 12 用例 + 跨源子 frame |
| **G-SRC** | 构建期（`scripts/build.py` → `scripts/gate.py` 的 `src_check`）。**只检查带 `/*__CZWL_LIB__*/` 占位的步骤源码（内联前）**，不带占位的脚本和 `scripts/lib/` 本身不检查 | 源码含 `DONE_PARTIAL`；手写 `tax/declare`；手写 `usertask/complete/task`；调 `cursorNext(` 却没有 `OUT.result='DONE'`/`'COMPLETED'` 赋值；`force:true` 无 `reason` | 构建失败 exit 2，`[GATE] 源码未通过静态门` + 修复指引 | `cursorNext({ force:true, reason:"…" })`（≥8 字） | 10 个脚本残留 `DONE_PARTIAL`；13 个申报脚本守卫接入率 7.7% | ✅ 5 坏样本 exit 2 / 2 好样本 exit 0 |
| **G-CURSOR** | 运行时（`scripts/lib/20-cursor.js` 的 `cursorGet()` / `cursorNext(opt)`） | `OUT.result` 不是 DONE/COMPLETED 就推游标；浏览器没带 hook 启动；cfg 缺 cursor（`classTaskId/classId/caseId/userId` 任缺——空 body 会得到「成功但无 result」的假象） | `GATE_CURSOR_NOT_DONE`、`GATE_HOOK_ABSENT`、`CURSOR_CFG_MISSING` | `cursorNext({ force:true, reason:"…" })`，理由写进 `OUT.gate.cursorNext` | 降级脚本靠裸 `cursorNext()` 跳步；CJF024-ymq 把缺 cursor 的空响应误诊成「游标损坏」，浪费 40 分钟 | ✅ 4 用例 |
| **G-DECLARE** | 运行时（`scripts/lib/82-declare.js` 的 `declareGate(cfg)`）。cfg = `targetPeriod`、`sbsz`（必填白名单）、`bankYe`、`bankYeTol`（默认 1）、`recalc`、`costOverride`、`revOverride`、`profitOverride` | 申报前的全部前置：账期一致、税表 `fs` 全 2/30、白名单外无多表、税务报表页无「校验失败」、资产负债表平衡、货币资金非负（为负但与附件期末余额 `bankYe` 一致时降为 WARN `BANK_NEGATIVE_PER_ATTACHMENT`）、利润表有数、有应收余额时收入>0、**有存货且有收入时营业成本>0**；`sbsz` 必填且每张都要在本账套税表列表里 | `GATE_PREDECLARE_FAIL` + 全部 fails；申报被拒 `GATE_DECLARE_REJECTED`；读回不全 `GATE_DECLARE_INCOMPLETE`；另有 `GATE_DECLARE_CFG`、`GATE_PERIOD_MISMATCH`、`NO_EXE`、`NO_LEDGER_FRAME`、`CJS_INJECT_FAIL`、`GATE_HOOK_ABSENT` | `costOverride:"<书面理由>"`、`revOverride:"<书面理由>"`、`profitOverride:"<书面理由>"`（降为 WARN，写进证据 `overrides` 供验收标红）；`bankYe`（数据驱动降级，不需要理由） | CJF013：财报表「校验失败」状态下申报 → sw 26.25；对账单丢余额列 → 货币资金 −21,871.65；进项全额挂 → 成本未结转。CJC043 / ZJC012：有存货未结转成本 | ✅ 已实战：StudentF号 14 单交卷全部经 declareGate；5 单用过 `profitOverride`（证据里的 `overrides`），`costOverride` / `revOverride` 至今 0 单使用 |
| **G-SUBMIT** | 运行时（`scripts/lib/88-submit.js` 的 `gateSubmit(cfg)`）。cfg = `sbsz`（必填）、`scoreMatch`（必带，公司名唯一片段）、`schoolId` / `classId`（可选，默认页面 localStorage / `<SCHOOL_ID>` / `1XX****XXXX75624192`） | 没有 `declareGate` 签发的证据就交卷；当前账期既不是申报期也不是其下一期；cfg 白名单不是证据白名单的子集；按申报期重读白名单任一张 `ds≠2`。查分行在 `account/list` 的 `result.data` 且行内无 `userTaskId`：先按 task id 找，找不到按 `scoreMatch` 兜底 | `GATE_NO_DECLARE_EVIDENCE`、`GATE_PERIOD_DRIFT`、`GATE_RECHECK_DS`；另有 `GATE_SUBMIT_CFG`、`NO_ACCOUNT_PAGE`、`GATE_EVIDENCE_CORRUPT`、`GATE_EVIDENCE_MISMATCH`、`GATE_RECHECK_NO_LEDGER`、`GATE_SUBMIT_UNVERIFIED`、`GATE_HOOK_ABSENT`；查分内部 `NO_TOKEN` / `NO_USERID` / `ROW_NOT_FOUND` | 无 | 「交卷 ≠ 出分」；证据缺失的交卷等于白交；CJF021-ymq 因查分行匹配不上被假 0 分上锁 | ✅ 已实战：14 单交卷全部经 gateSubmit，所有出口带分返回 |
| **G-LOCK** | shell + 浏览器（`scripts/gate.py` + 页面 `__czwl_lock`） | 交卷查分 **<60** → 写全局锁，之后 `czwl-step.sh` / `czwl-open.sh` 一律 exit 3，页面内三类写请求全拦 | `[gate] GATE_LOCK 全局锁：<任务> 得分 <分>` / `CZWL_GATE: … LOCKED` | `python3 scripts/gate.py unlock --review <复盘文件> --reason "<一句话>"`（复盘文件必须存在且 ≥200 字节，reason ≥8 字，需要浏览器开着） | 客户红线「必须 60 分以上」 | ✅ 已实战：3 次破线自动上锁 → 写复盘 → 解锁（CJB003 58.5 / ZJC012 54.63 / CJC043 39.25，复盘在 `scripts/tasks/_reviews/`）；另 3 次解锁是 CJF021-ymq 查分 bug 的误锁 |

## 申报的唯一写法

```js
// 申报步骤（scripts/tasks/2.2/steps/14-一键报税.js 是这个形状，已透传全部 cfg；
// scripts/tasks/2.6/steps/21-一键报税.js 不透传 profitOverride 与 bankYeTol）
OUT.detail.declared = await declareGate({
  targetPeriod: CONFIG.targetPeriod, sbsz: CONFIG.sbsz,          // 必填：账期 + 本单白名单
  bankYe: CONFIG.bankYe, bankYeTol: CONFIG.bankYeTol,            // 可选：附件对账单期末余额（附件余额为负时靠它降级）
  recalc: CONFIG.recalc,                                         // 可选：默认 true，进会计报表页点「重新计算」
  costOverride: CONFIG.costOverride, revOverride: CONFIG.revOverride, profitOverride: CONFIG.profitOverride,  // 逃生口：带书面理由
});
OUT.result = 'DONE';        // 必须在 cursorNext() 之前
await cursorNext();
```

```js
// 交卷步骤（scripts/tasks/2.2/steps/90-完成任务.js）
const sub = await gateSubmit({ sbsz: CONFIG.sbsz, scoreMatch: CONFIG.scoreMatch });   // scoreMatch 必带；内部会查分，<60 自动上锁
```

`declareGate` 内部顺序：账期断言 → 读 `tax/report` → 白名单已全部 `ds=2` 则幂等跳过（此时**不跑** `predeclare`、不签发许可，证据里 `pd.ok` 记 null）→ 否则**强制** `predeclare`（没有关闭开关）→ 要求浏览器带 hook → 给每个 frame 签发 120 秒许可 → 逐张 POST declare（任一张非 code 0 即抛 `GATE_DECLARE_REJECTED` 停下）→ 读回断言白名单每张 `ds=2` → 把证据写进每个 origin 的 `localStorage['__czwl_gate_declared_<userTaskId>']`。

`gateSubmit` 内部顺序：读证据（没有就拒）→ cfg 白名单必须是证据白名单的子集 → 页面已是「已完成」则走幂等出口（不重复交卷，但照样查分带分返回，结果 `ALREADY_DONE`）→ 账套在线且就是证据里的账套 → 账期是申报期或其下一期 → 按申报期重读 `tax/report` 每张 `ds=2` → 签发许可、真点「完成任务」并确认弹窗 → 轮询查分 → 分数 <60 或查不到分写全局锁（结果 `COMPLETED`）。

### predeclare 的 fail 码与 warn 码

fail 码 19 个，任一命中即 `GATE_PREDECLARE_FAIL`，不发任何申报请求。读不到就拦的硬停：`NO_EXE`（实训页未开）、`NO_LEDGER_FRAME`、`TAX_REPORT_EMPTY`（税表列表为空，先取数）、`SWBB_FRAME_NOT_FOUND`（税务报表页打不开 = 无法验证校验状态）、`AR_FRAME_NOT_FOUND`、`NO_BOXID`、`REPORT_FRAME_NOT_FOUND`、`REPORT_DATA_FAIL`、`REPORT_EMPTY`（读不到资产总计）、`NO_PROFIT_SHEET`；账与表的检查：`PERIOD_MISMATCH`、`FS_BAD`、`EXTRA_TAX_TABLE`、`TAX_UI_CHECK_FAIL`、`BS_UNBALANCE`、`CASH_NEGATIVE`、`PROFIT_EMPTY`、`REVENUE_ZERO_WITH_RECEIVABLE`、`COST_ZERO`。

warn 码 13 个，只提醒不拦：`SWBB_TEXT_SHORT`、`BS_SEG`、`BANK_NEGATIVE_PER_ATTACHMENT`、`CASH_VS_BANKEYE`、`PROFIT_OVERRIDE`、`REV_ROW_NOT_FOUND`、`REVENUE_ZERO`、`REVENUE_OVERRIDE`、`INVENTORY_ROW_NOT_FOUND`、`COST_ROW_NOT_FOUND`、`COST_ZERO_NO_INVENTORY`、`COST_OVERRIDE`、`QYSJ_PRESENT`。warn 不是「可以无视」：`BANK_NEGATIVE_PER_ATTACHMENT` / `PROFIT_OVERRIDE` / `COST_OVERRIDE` / `REVENUE_OVERRIDE` 四个是逃生口放行，验收时逐条标红；其余是行位口径或人工确认项。

## 撞门了怎么办

| 报错 | 修法 |
|---|---|
| `[GATE] 源码未通过静态门` | 按提示改脚本：删 `DONE_PARTIAL`（降级就是失败，要 `throw`）；申报换 `declareGate`；交卷换 `gateSubmit`；`cursorNext()` 前先 `OUT.result='DONE'` |
| `GATE_CURSOR_NOT_DONE` | 先让读回断言通过并写 `OUT.result='DONE'` 再推进。确属平台缺陷要修游标（如游标连跳后被跳步）才用 `cursorNext({ force:true, reason:"…" })`，理由会进输出，验收时逐条看。被拦时业务通常已经做完：改好脚本后用各目录的 `zz-next.js` 补推（`cursorGet` 确认 → 写 DONE → 再推），不要重跑业务 |
| `CURSOR_CFG_MISSING` | cfg 缺 cursor。补完整 base cfg（`cursor` 的 `classTaskId/classId/cxzId/caseId/userId` + `userTaskId` + `targetPeriod`）再跑；`zz-next` 与只读游标探针同样要带。别把空 body 的「code 0 无 result」当成游标损坏，先等 2~5 分钟或重开实训页再判 |
| `GATE_PREDECLARE_FAIL` | 读 fails 逐项修到过：报表不平先查凭证；`CASH_NEGATIVE` 先查对账单余额列，附件期末余额本身为负就在 cfg 传 `bankYe`；`COST_ZERO` 按附件真实数据做销售成本结转；`TAX_UI_CHECK_FAIL` 去税务报表页处理红色「校验失败」（处理链见 `scripts/PITFALLS.md` 4.2·5）。**修完再申报，申报只有一次**。`TAX_UI_CHECK_FAIL`、`BS_UNBALANCE`、`FS_BAD` 等没有逃生口 |
| `GATE_DECLARE_REJECTED` | 逐张申报被拒，`declareGate` 停在第一张失败的表：不推游标、不交卷。**若文案是 `101`「该报表后台未配置申报答案模板，请联系管理员」→ 停手路线**（ZJF014，两号同死）：不申报、不交卷、不结转下期，保留原始响应与截图，`task.json` 记 status，等运营端配模板后从申报步续跑（已 `ds=2` 的表幂等跳过；停在 `ds=3`「申报异常」的表能否重报未验证，按 `scripts/tasks/ZJF014-ymq/README.md` 的结论需运营端处理）。其他 code 先查账期与税表状态 |
| `GATE_DECLARE_INCOMPLETE` | 申报后白名单内有表不是 `ds=2`。停在申报步，不推游标不交卷；重读 `tax/report` 看哪张失败，查明原因后重跑申报步（已 `ds=2` 的幂等跳过） |
| `GATE_HOOK_ABSENT` | 浏览器没带 config 启动。重开：`playwright-cli open 'http://student.caizhiweilai.com/home?orgId=<schoolId>' --persistent --config=.playwright/cli.config.json`（`<schoolId>` 取 `python3 scripts/acct.py get schoolId`），然后 `scripts/czwl-login.sh` 登录 |
| `GATE_NO_DECLARE_EVIDENCE` / `GATE_EVIDENCE_MISMATCH` | 没有本实例的申报证据，或 cfg 白名单与证据对不上。先跑申报步（`declareGate`）；要交的白名单必须与申报时一致 |
| `GATE_PERIOD_DRIFT` / `GATE_RECHECK_DS` / `GATE_RECHECK_NO_LEDGER` | 当前账期不是申报期或下一期 / 申报态丢了 / 账套页不在线。把账期切回申报期或下一期，回到已开的实训页再交卷；申报态丢了先查原因 |
| `GATE_SUBMIT_UNVERIFIED` | 点了「完成任务」但页面没变「已完成」。查 console 里的 `CZWL_GATE` 拦截日志、弹窗是否确认 |
| 查分 `ROW_NOT_FOUND` | `account/list` 里没匹配到本单的行。交卷 cfg 必须带 `scoreMatch`（公司名唯一片段，如「嘉立科技」）；行在 `result.data`、无 `userTaskId`。输出里没分数就会被 ingest 当成低于 60 上锁 |
| `[gate] GATE_LOCK 全局锁` | 复盘流程：① 停手，不再做下一单（`czwl-step.sh` / `czwl-open.sh` 一律 exit 3）；② 写复盘 `scripts/tasks/_reviews/<日期>-<单>-<主题>.md`（根因 + 守卫怎么补强，≥200 字节）；③ 浏览器开着，`python3 scripts/gate.py unlock --review <复盘文件> --reason "<一句话>"`（reason ≥8 字）；④ `python3 scripts/gate.py status` 确认该实例状态变 `REVIEWED`。解锁只恢复执行，分数不变；没有复盘解不了锁（exit 2） |

## 每条文字红线现在归谁管

| 原文字红线 | 现在的执行者 |
|---|---|
| 禁止 `DONE_PARTIAL` / 降级放行 | G-SRC（构建失败）+ G-CURSOR（运行时 throw） |
| 申报前必须 `fs` 全 2/30 | G-DECLARE（`predeclare` 的 `FS_BAD`） |
| 申报前确认报表平衡、货币资金非负 | G-DECLARE（`BS_UNBALANCE` / `CASH_NEGATIVE`；货币资金为负但与附件期末余额 `bankYe` 一致时降为 WARN `BANK_NEGATIVE_PER_ATTACHMENT`，见 `scripts/tasks/_reviews/2026-12-08-CJF024-ymq-cashneg-bankye.md`） |
| 申报前确认利润表有数 | G-DECLARE（`PROFIT_EMPTY`；月报 sheet 全 0 时先回退季报 sheet，仍为 0 才拦）。逃生口 `profitOverride`，用前须以资产负债表未分配利润（G35）交叉验证 |
| 营业收入 > 0 | G-DECLARE（数据驱动：有应收/预收余额才 FAIL `REVENUE_ZERO_WITH_RECEIVABLE`；纯薪酬单收入为 0 只 WARN `REVENUE_ZERO`；逃生口 `revOverride`） |
| 财报表「校验失败」不能申报 | G-DECLARE（`TAX_UI_CHECK_FAIL`，读税务报表页 UI，接口 `fs=30` 看不到它；无逃生口） |
| 成本必须结转 | G-DECLARE（`COST_ZERO`，数据驱动：有存货且有收入才要求营业成本>0；逃生口 `costOverride`） |
| 申报白名单外不多表 | G-DECLARE（`EXTRA_TAX_TABLE`；白名单 `sbsz` 必填，不在税表列表里的直接 `GATE_DECLARE_CFG`） |
| 一单一验分、低于 60 停手 | G-SUBMIT（交卷后自动查分，行在 `result.data`、靠 `scoreMatch` 匹配）+ G-LOCK（<60 全局锁） |
| 交卷前要有申报证据 | G-SUBMIT（`GATE_NO_DECLARE_EVIDENCE`） |
| 推游标前 cfg 带完整 cursor | G-CURSOR（`CURSOR_CFG_MISSING`） |
| 浏览器必须带 hook 启动 | G-CURSOR / G-SUBMIT 都先 `gateRequireHook()`；G-DECLARE 只在非幂等分支要求 |
| **附件是唯一事实来源，不许编发票号/金额** | **仍靠文字 + 验收抽查**——脚本判断不了「这张票是不是编的」 |
| **风险检测异常不是扣分项，禁止为消异常编造凭证** | **仍靠文字**——但编造的凭证会让报表偏离模板，最终由分数和 G-LOCK 兜底 |
| 每单三张带姓名截图 | **仍靠验收**（缺图视为未交付） |

## 诚实边界

- 门挡的是事故里 100% 出现的那类失败：忘了、降级、惯性放行。它让「最省事的路 = 合规的路」。
- 拥有 shell 的人仍然可以：删掉 `.playwright/cli.config.json` 里的 `initScript`、手写不带 LIB 的探针直接 `playwright-cli run-code`、改 `page-gate.js`。这些动作会留下痕迹（config 有备份、审计日志、`_gates/` 状态），事后可审计，但事前拦不住。审计日志 `localStorage['__czwl_gate_log']` 上限 300 条（超出丢最早的）；hook 自身抛异常时**一律放行**并记 `ERROR`（设计上不许弄坏平台页面），所以日志里出现 `ERROR` 就等于那一刻没有门。
- `costOverride` / `revOverride` / `profitOverride` / `force+reason` 是有意留的逃生口，用于平台缺陷与模板口径差。三个 override 的理由**脚本只校验非空**（任意非空串即放行，不像 `force` 的 reason 要求 ≥8 字），理由质量靠验收逐条标红。StudentF号 14 单里 5 单用了 `profitOverride`（CJB003 / CJF023 / CJF024 / ZJC012 / CJC043，全是「利润表快照全 0 / 手工结转归零」），其中 3 单破线——`profitOverride` 放行的是「冻结最优可达状态」，不是「账做对了」。滥用逃生口等于绕门。
- predeclare 对「读不到」是硬停（`REPORT_*` / `NO_BOXID` / `*_FRAME_NOT_FOUND`），但行位口径类 warn（`REV_ROW_NOT_FOUND`、`INVENTORY_ROW_NOT_FOUND`、`COST_ROW_NOT_FOUND`、`BS_SEG`）出现时，收入/成本判定其实没有执行，要人工用独立通道（总账读数、`getTemplateData` 读利润表）核过再申报。
- 三个入口不透传 `bankYeTol`（容差恒为 1）：`scripts/tasks/2.2/steps/14-一键报税.js`、`scripts/tasks/2.6/steps/21-一键报税.js`、`scripts/probe/predeclare-run.js`；其中 `21-一键报税.js` 还不把 `profitOverride` 传给 `declareGate`（`predeclare-run.js` 的头注释也漏了它）。走这些入口又需要非默认容差或 `profitOverride` 时，先补透传。
- `scripts/tasks/2.2/steps/90-完成任务.js` 不向 `gateSubmit` 透传 `schoolId` / `classId`，换学校或班级的号要先把这两个键接上，否则查分落空上锁。
- `assert-open` 遇到实例记录状态为 `SUBMITTED` 或 `LOCKED` 也返回 3，但 `scripts/gate.py` 里没有任何代码会写入 `SUBMITTED`（`ingest` 只写 `DECLARED` / `LOCKED` / `SCORED`，`unlock` 写 `REVIEWED`）；`ingest` 恒返回 0，落盘失败不会让步骤失败。
- **实战验证**：G-DECLARE 与 G-SUBMIT 的组合路径已在线上走通——2026-12-07 CJF021-ymq 首跑（SCORED 100）暴露并修复 gate 自身 bug（`scripts/lib/88-submit.js`：account/list 行在 `res.data` 且行内无 userTaskId，加 cfg `scoreMatch` 兜底；所有出口带分返回，防止 ingest 对 score=null 误锁已交付单；复盘 `scripts/tasks/_reviews/2026-12-07-CJF021-ymq-score-row-match.md`），此后StudentF号 14 单交卷全部走 declareGate → gateSubmit；3 次破线由 G-LOCK 自动上锁，写复盘后解锁（CJB003 58.5 / ZJC012 54.63 / CJC043 39.25，复盘在 `scripts/tasks/_reviews/`）。门保证的是「不合规的申报发不出去」，不保证「发出去的申报能及格」——YHDJ 通道坏死、凭证叠加、拆户重分类这类业务层错误，门只能在事后用分数和锁兜底。

## 日常命令

```bash
# 账号（唯一事实源 scripts/account.json，含凭据）
python3 scripts/acct.py show                              # 脱敏打印当前账号
python3 scripts/acct.py get schoolId                      # 取单个字段
python3 scripts/acct.py merge '<cfg JSON>'                # 预览并入账号字段后的 cfg（czwl-step.sh / czwl-open.sh 会自动做）
scripts/czwl-login.sh [force]                             # 登录（密码 + 滑块，账号只来自 account.json）

# 探针（只读）
scripts/czwl-probe.sh whoami                              # 当前登录的是谁
scripts/czwl-probe.sh mods                                # 模块解锁清单（默认初级/中级/高级）
scripts/czwl-probe.sh score                               # account/list 全量查分

# 执行
scripts/czwl-open.sh '{"taskText":"<行首序号>","moduleText":"<模块标题>"}' [超时秒]   # 开任务（先过锁检查）
scripts/czwl-step.sh <步骤.js> '<cfg JSON>' [超时秒]      # 锁检查 → 并入账号字段 → 静态门 → 运行 → 落盘证据

# gate
python3 scripts/gate.py status                            # 看证据、分数与锁
python3 scripts/gate.py check-src <文件.js>               # 只跑静态门（退出码 0 过 / 2 不过）
python3 scripts/gate.py unlock --review <复盘文件> --reason "<一句话>"   # 破线后解锁（需浏览器开着）

# 申报前守卫单跑（必须带 --cfg，否则账期与白名单两项检查被跳过）
python3 scripts/build.py --cfg '{"targetPeriod":"3","sbsz":["3200010012","3200010016","3200010014","3200020003","3200020007"],"bankYe":3098.71}' scripts/probe/predeclare-run.js /tmp/cz/pre.gen.js
timeout 300 playwright-cli --raw run-code --filename=/tmp/cz/pre.gen.js

# 文档校验
python3 scripts/check-docs.py                             # 五份核心文档的路径与分数校验
```

`gate.py status` 的读法：首行 `LOCK:` 是全局锁（显示 `无` 才能跑步骤）；下面每行 `<userTaskId>  <状态>  score= cw= sw=`。状态含义——`DECLARED`：已申报、未交卷（证据在，可交卷，别重申报）；`LOCKED`：已交卷但 <60 或查不到分，全局锁生效中，`czwl-step.sh` / `czwl-open.sh` 一律 exit 3；`SCORED`：已交卷且 ≥60，终局；`REVIEWED`：破线单复盘后已解锁，可以继续做别的单（分数不变）；`SUBMITTED`：代码里没有写入路径，见到就当异常查。`gate.py unlock` 的退出码：0 解锁成功（或本来就没有锁）/ 2 复盘文件不存在或不足 200 字节、reason 不足 8 字 / 4 解锁探针跑不起来或页面锁没清干净（需要浏览器开着）。

换机器时 `.playwright/cli.config.json` 里 `initScript` 的绝对路径要改（备份：`.playwright/cli.config.json.bak-20261207-114919`）。`scripts/gate/` 下另有两个文件：`scripts/gate/unlock.probe.js`（`gate.py unlock` 调它清页面锁）、`scripts/gate/migrate_once.py`（gate 上线时把步骤里的 `'DONE_PARTIAL'` 批量改成 `'FAILED'`、并互换 `cursorNext()` 与 DONE 赋值顺序的一次性迁移脚本，默认预演、`--apply` 才落盘；已用过，不要再 `--apply`）。

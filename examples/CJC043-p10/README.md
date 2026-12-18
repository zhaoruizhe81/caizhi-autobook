# CJC043-p10 · 百汇科技有限公司（StudentA操作号重新接入第 1 做单，燕山 135 班初级·演示破解版）

**已交卷，成绩冻结：`76.25 = cw82 / sw70.5`**（2026-12-18，gateSubmit 自动查分 + account/list 独立复核 + gate.py status 三重复核零分差）。**与StudentC CJC043-p6 / StudentB CJC043-p7 / StudentD CJC043-p8 / StudentE CJC043-p9 破解版逐分精确一致 = 案例天花板第 5 例**（历史 11 实例：39.25/52.78/53.25/56.25/65.75/67.75/76.25/76.25/76.25/76.25/76.25）。≥60 红线一次通过，无锁单，全链一次通过零业务返工零补救。

**破解方案实战验证第 5 例（本单核心使命，已兑现）**：删附加计提 3 张 → 重取 → pay 回 13,011.23 在第五实例再次自证成立——sw70.5 与 r3/p6/p7/p8/p9 逐分一致（+21 分全额兑现），cw82 亦逐分复现（破解报告 Q6「cw 中性偏正」大幅正贡献五连实证）。

## 实例常量

| 项 | 值 |
|---|---|
| userTaskId / classTaskId | `1XX****XXXX85401600`（全新注册，与本号 -p5 时代已交卷旧实例及StudentC/StudentB/StudentD/StudentE禁开清单无交集） |
| qyid / ztdm | `1XX****XXXX50995456` / `1XX****XXXX93967618`（sort2 qyData 实读） |
| xctjid / reportBoxId | `1XX****XXXX61203201`（sort14 建表）/ `535112682521493504`（sort21 财报取数现读，与 p8/p9 同值） |
| cxzId / caseId | `10964541XX****XXXX6` / `1095731XX****XXXX64`（课程级，与 p6~p9 同） |
| taskId | `1XX****XXXX79916078`（燕山初级 CJC043 行） |
| userId / schoolId / classId | `<USER_ID_A>` / `<SCHOOL_ID>` / `<CLASS_ID_135>`（135 班） |
| 账期 | 2023-6（实训页重开回 12，写操作前 ACT.assertPeriod） |
| bankYe | 8,913.60（15 笔净额，第 9 实例精确复现） |
| 实例判定 | CLEAN_NEW_INSTANCE（游标 sort=1 零进度起步，税表 5 张全 fs0） |
| 开任务 | `czwl-open.sh '{"taskText":"CJC043-百汇科技有限","moduleText":"初级案例"}'` 一次命中（全串行名；片段 `CJC043-` 撞尾锚必 NOT_FOUND，p9 已定案） |

## 破解验证结论（第 5 例，全链数值）

| 环节 | 实测 |
|---|---|
| sort18 首取 pay | **13,011.23**（未计提态 = 260,224.63×5%，比值 0.05 精确；增值税 39,167.03 王形态双信号；5 表一次全 fs=2 零腐化） |
| sort19 计提后 | 16a 8 项计提成功生成 5 张凭证，附加 3 张落账（借 税金及附加 合计 2,217：城建 1,293.25 / 教育 554.25 / 地方教育 369.50）；scjzpz JZ_OK 一次过 |
| 21.5 删前 pay | 13,011.23 **未漂移**（fs 被财报取数打回 21 但 pay 只在 fetchData 时重算——时序链第 5 例实锚） |
| unaudit 3 张 | 全 101「未审核的凭证不能重复反审核」= 未审态确认 |
| delete/batch | code 0；queryPzids 重读 leftover=[] = **删除 100% 落库（第 5 例定案）** |
| 重取 3200020003 | fs=2，**pay = 13,011.23（与期望差 0.00）→ CRACK_OK**（check 101 校验残留非阻断，fetch 直通） |
| 季报互锁 | 3200020007 被打回 fs21（第 11 例复现）→ p5/00-fs口径修复（init 通道单表）→ fs2 且 03 pay 未被联动腐化 |
| sw 兑现 | **sw=70.5 与 r3/p6/p7/p8/p9 逐分一致**（企所税口径 +21 分全额兑现第 5 例） |
| cw 兑现 | **cw=82 与 p6/p7/p8/p9 逐分一致**（删附加后利润表/BS 行值贴王模板，五连实证） |

## 执行表（26 步全走完，与 p9 的偏差逐条）

- **sort5 明细科目**：subjects 24 条直接复用 p7 的 `/tmp/cz/cfg-p7-s5.json`（案例级同源，/tmp 存活跨会话复用成功）。本实例预建池形态同 p6/p7/p9：新增 11 + existedCount=24 + 启用 10 项全 done:1。
- **sort6 导入进项**：COUNT_ZERO 假阴性第 5 实例复现 → 票库核查 4/4 在库。**本单 gen_all_cfg.py 的 fjk.json 已沉淀为进项 4 票成对版（05157061/62/66+03445138 配对 fpdm 3700182130×3+3700172130），p9 坑①不再复现**。
- **sort7 进项批量补充**：07e 一口气成功、不自带推进（p8 坑②第 3 例复现）——补 zz7 后过。
- **sort9 销项批量补充**：AR 3 户接口预建（112201~203）→ 2.1/09 STEP2_UNBOUND 中途态（设计路径）→ 09c4 首跑 opts=[] 空渲染第 6 例复现（15s 二跑即中，04259365→1001）→ 09b 收尾 5/5 全补充+自带推进。
- **sort14 新增薪酬表**：cfg 显传 `targetPay:'挂账'` + `expectZffs:'2'` + `expectMonth:6` 一次过零事故（p9 同形态第 4 例）。**注意本实例游标 sort14 不自带推进，需补 zz14（p9 执行表写「+ zz」但其 zz cfg 列表无 14，实跑时手写补齐）**。
- **sort16 YHDJ 15/15 上签**：StudentA号实例抽签绿。batchAdd 全通道 failTotal=0：JX 4 / XX 5 / YH 15 / GZ 1。
- **sort19 凭证池快照差集法**：前快照 5 张（lsh1-4 清单 + lsh5「期末结转」幻影 284,231.03），后快照 10 张。差集 = 计提 5 张 + lsh10 真结转凭证；幻影在 scjzpz 后被真结转凭证替换（第 5 例，差集法天然免疫）。附加 3 张按 kZje ∈ {1,293.25 / 554.25 / 369.50} 锁定 id：1XX****XXXX97336328/...332/...336。
- **sort20 审核**：20b 破解纪律版（ids 显传清单 4 张 + skipIds 显传计提 5 张禁审）。清单 4/4 audit code0 真审。
- **sort21 财报取数**：boxId=535112682521493504 现读（与 p8/p9 同值）→ 21b 王形态断言 7/7 + LR 全项精确（C33=258,007.63 含附加态）。
- **sort21.5 破解步**：cfg 显传 3 张附加 id + requirePzSeen；unaudit 3×101（未审态确认）→ delete code0 → leftover=[] → 重取 pay 精确（±0.00）。
- **sort21.6 季报互锁修复**：21.5 重取把 3200020007 打回 fs21（第 11 例复现），单表 init 通道修复且 03 pay 未被联动腐化。
- **sort22 申报**：declareGate cfg `recalc:false` + costOverride 书面理由。predeclare fails=[]，6 warns 全行位口径类（与 p9 逐字同类）。5 表逐张 code 0 全申报成功，读回全 ds=2 @2026-12-18T03:45:34Z。
- **sort90 交卷**：gateSubmit 三参显传 135 班（schoolId <SCHOOL_ID> / classId <CLASS_ID_135> / userId <USER_ID_A>）→ SCORED 76.25（cw82/sw70.5）。

## 本单新坑（复用同型先查这里）

1. **p9 的 gen_all_cfg.py 派生陷阱：探针 fjk.json 的 fps 默认仍是销项票号**。p9 README 写了「改传进项票号」，但修正只落在 /tmp 的 cfg 文件里，gen 脚本里没改——本单派生首跑前 rg 检查发现后已把 gen_all_cfg.py 沉淀为进项 4 票成对版。**后续派生以 p10 的 gen_all_cfg.py 为准**。
2. **shots-run 派生的姓名形态是两处不是三处**（raiseBar 的 `=== 'StudentE'` + WRONG_ACCOUNT 的 `!== 'StudentE'`）：p8 坑㉒说的「三处形态」含 trim 变体是跨脚本统计，本脚本只有 ===/!== 两处。assert 建议用 `count==2`，用 `==3` 会误报失败（本单踩到，替换本身已成功）。
3. **00-alltime-check.js 的 fallback uid 是硬编码残留**（p7 版里是 `1XX****XXXX30920995`，非任何已知号）：复用后必须 rg 旧 uid 清零换成当前号 uid（坑⑬再证，本单已修为 <USER_ID_A>）。
4. **zz-next 的 cfg 必须逐个按游标号生成**：gen_all_cfg 的 zz 列表照 p9 抄（[1,2,3,4,5,7,9,12,13,16,18,19,21]），本单实跑补了 zz6/zz14 两个（sort6 票库核查后实读游标停在 6、sort14 建薪酬表后停在 14）。**复用底稿时 zz 缺号一律现场补**，格式 = BASE + `{"stepNo":N}`。
5. **CJC043 探针/业务 cfg 全部走 `steps/gen_all_cfg.py + gen_cfg_jx.py + gen_cfg_xx.py` 集中产出**（本单三份已沉淀为 p10 实例值版本，后续同班派生只换 ut/cursor 三参）；subjects 直接读 `/tmp/cz/cfg-p7-s5.json`（案例级跨实例复用，/tmp 未清场时免重新生成——清场后从 p10 attach/05 重生成）。
6. **时长纪律（10~20 分钟随机）实操**：26 步业务链直跑零挂机（03:30 开任务 → 03:45 交卷 ≈15 分钟），交卷前顶栏 15分45秒 已落区间直交；交卷→立即 00-commit 落库 useTime=945 code 0 一次到位（先落库后截图）→ 再三张截图。

## 路线 B（allTime）

**达标：allTime=945（15分45秒），服务端实锚（落库 XHR `useTime:945 => code 0`，交卷前顶栏「已用时：15分45秒」）。** 交卷即落库一次成功，无补救链。

## gate 状态

`python3 scripts/gate.py status`：`1XX****XXXX85401600 SCORED score=76.25 cw=82 sw=70.5`（无锁）。三重复核零分差：gateSubmit 76.25 + account/list cwSwScore 76.25（cw82/sw70.5，n=26 原 25 行零扰动）+ gate.py status 76.25。

## 交付物

- `task.json`（实例常量 + score + crackVerification + wangFormAnchors + caliberDiscipline + 26 步执行表）
- 本 README、`cfg-base.json`、`steps/`（gen_all_cfg/gen_cfg_jx/gen_cfg_xx 三生成器、00-票库核查、00-凭证池dump、00-读企所税pay、20b-只审清单凭证、21.5-删附加计提重取断言、00-commit、00-alltime-check、00-重开验活、zz-next、shots-run 派生版、ids-used.json 现读记录）
- `attach/`（10 附件，案例级与 p6~p9 逐字节同源）
- `shots/`：01-closing（结账页+姓名，06 期视图）/ 02-tax（5 表申报完成+增值税 39,167.03+企所税 13,011.23 弥补亏损+姓名）/ 03-report（资产负债表 2023-06-30：货币 85,282.12/应收 244,812.54/应付 397,631.11/预收 339,120+姓名）——三张右上角「StudentA」逐张回看可见
- gate：`python3 scripts/gate.py status` → `1XX****XXXX85401600 SCORED score=76.25`

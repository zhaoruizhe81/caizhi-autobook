# CJF024-p8 · CJF024-世超科技有限（StudentD号第 6 做单，燕山 135 班全新注册实例）

**已交卷，`cw 83 / sw 100 / 总分 91.5`；`allTime = 834（13分54秒，时长纪律 10~20 区间，零挂机直交）`**（2026-12-16，gateSubmit 内查分 `SCORED 91.5 cw=83 sw=100 locked:false`，`python3 scripts/gate.py status` → `1XX****XXXX43796480 SCORED score=91.5 cw=83 sw=100`，account/list 实读 91.5=cw83/sw100/allTime 834。三重复核零分差）。**通道全绿实例天花板第 5 例**：潘 `CJF024-py` / 刘 `-p4` / 高 `-p5` / 莫 `-p6` / StudentD `-p8` 全 91.5（cw83/sw100）逐分闭环定案；荆 -p7 86.5（XX/GZ 双拒混合链）、杨 -ymq 69.5（YHDJ 坏实例）作对照。全链 21 游标步 + 交卷，**零手工凭证、零手工结转、零 override、零返工、零新坑**（唯一沉淀见新坑①）。

底稿 = `CJF024-p7` 执行表全量平移（含 -p6/06 接口断言版、-p7/09/11 定制版、-ymq/10/16a、-py/16b-pre、-p6/13 接口版），脚本零业务修改复用，仅 cfg 换本实例五件套（ut 1XX****XXXX43796480 / classId <CLASS_ID_135> / userId <USER_ID_D>）。

## 实例常量

| 项 | 值 |
|---|---|
| userTaskId / classTaskId | `1XX****XXXX43796480`（2026-12-16 全新注册，alreadyDone=false） |
| qyid / ztdm | `1XX****XXXX79804160` / `1XX****XXXX56330242`（验活 qyData 实读） |
| xctjid（薪酬表） | `1XX****XXXX33437441`（batchAdd GZ 1/1 成功，汇总行未删） |
| cxzId / caseId | `10964511XX****XXXX8` / `1095678397122846720`（案例级，与 p7 相同） |
| accountSetTaskId / courseTaskId | `1101XX****XXXX16896` / `1XX****XXXX79916120` |
| schoolId / classId / userId | `<SCHOOL_ID>`（燕山）/ `<CLASS_ID_135>`（135 班）/ `<USER_ID_D>`（StudentD） |
| 开任务 taskText | `CJF024-世超科技有限`（全行名一次命中；moduleText=`初级案例`） |
| kjnd / kjqj | 2023 / 开单时 12 → sort2 切 03（结转下期后 04） |
| sbsz（5 表） | `['3200010012','3200010016','3200010014','3200020003','3200020007']` |
| 银行户 | 中国工商银行 / 工商银行024（附件 08 实锚，非实例级计数） |
| 薪酬表 | 正常工资/挂账 zffs=2（言根田 8,000，个税新策=是） |
| cfg | `scripts/tasks/CJF024-p8/cfg-base.json`（cursor + userTaskId + targetPeriod:'3' + sbsz 5 张 + scoreMatch:'世超'） |

## 执行表（21 游标步 + 交卷）

| sort | 步骤 | 脚本 | 结果 |
|---|---|---|---|
| 0 | 验活 | p6 `00-验活计时器.js` | 49秒→1分18秒 活性 ✓，kjqj=12（铁律 1），业务链直跑零挂机 |
| 1 | 进入账簿 | `2.2/01` + zz-next(1) | DONE，modal absent；游标原地补推 |
| 2 | 选择账期 | `2.2/02` + zz-next(2) | DONE，12→03；modal0「财务初始化未完成」点掉 |
| 3 | 财务初始化 | `2.2/03` + zz-next(3) | DONE，backHome=true 即成功 |
| 3b | init-cleanup | p6 `00-切期.js`（noCursor 防御跑） | removed:1 残留 iframe，账期已在 03 |
| 4 | 纳税信息 | `2.7/04` + zz-next(4) | DONE，skipped=11，14 税种结构 |
| 5 | 明细科目 | `2.2/05`（22 条）→ `2.7/05b` + zz-next(5) | DONE，existing 107、新增 12 → 12 科目全启用 st=1（销项税额族/224103 先启用，-p7 坑⑤未复现） |
| 6 | 导入销项 | `-p6/06`（接口断言版）+ zz-next(6) | DONE，4 张/20,014/600.42/fphms 88779567~70 逐字精确 |
| 7 | 销项批量补充 | `2.9/07`（显式 stepNo=7） | DONE，应收 4 户 done=4 unb=0，自推 |
| 8 | 新增银行户 | `2.9/08`（显式 stepNo=8 + abbr=工商银行024） | DONE，操作成功，自推 |
| 9 | 导入银行对账单 | `-p7/09`（定制版）+ zz-next(9) | DONE，73 笔 1,994,123.29/2,194,315.94/余额 -200,192.65 精确 |
| 10 | 银行批量补充 | `-ymq/10`（显式 stepNo=10）+ zz-next(10) | DONE，收 65/支 8 批量创建往来 bannerGone=true |
| 11 | 新增薪酬表 | `-p7/11`（定制版）+ zz-next(11) | DONE，xctjid=1XX****XXXX33437441 正常工资/zffs=2/2023-03 |
| 12 | 导入薪酬 | `2.8-ymq/08`（显式 stepNo=12 + targetName=言根田） | DONE，rs=1 言根田 8,000 edHasName/edHas8000 ✓ 个税新策=是，自推 |
| 13 | 清单凭证 | `-p6/13`（gzXctjid 显传） | DONE，**batchAdd 一发全绿 XX 4/4 + YH 73/73 + GZ 1/1** errorMessages 全空，零手工凭证 |
| 14 | 税金计提 | `2.10/14`（显式 stepNo=14）+ zz-next(14) | DONE，14 项全非空 stop=0 emptyCount=0，persisted |
| 15 | 税表取数 | `2.8-ymq/10`（显式 stepNo=15）+ zz-next(15) | DONE，oneKeyFetch 一次全过，5 张 fs=2 |
| 16 | 损益结转 | `-ymq/16a` + `-py/16b-pre` + zz-next(16) | DONE，计提 7 项全成功 + scjzpz code 0 JZ_OK（false→true）**零手工结转** |
| 17 | 审核凭证 | `2.2/12`（显式 stepNo=17，自推）+ p6 `00-审核queryPzids.js` | DONE，记-1 销项（A~D 集团 20,014.00/600.42）已审；queryPzids 6 张 = 5 幂等 + 1 补审 code 0，6/6 全审 |
| 18 | 财报取数 | `2.2/13`（显式 stepNo=18 + targetPeriod='3'）+ zz-next(18) | DONE，BS 锚点逐字命中：C36=2,014,737.71 / C6=-200,192.65 / G34=G35=11,392.29 / diff=0 |
| 18b~d | 税表重取 | `-p7/18c`（oneKeyFetch）+ `-p7/18d`（recalc+季报单表） | 财报取数后腐化 21 → 18c 救回 3 主表 → 18d 季报 0003/0007 21→2，final=[] |
| 19 | 一键报税 | `2.2/14`（显式 stepNo=19，declareGate + bankYe） | DONE，predeclare 0 fails/6 warns → **5 表逐张 code 0 读回全 ds=2 零 override**，gate→DECLARED |
| 20 | 风险检测 | `2.2/15`（显式 stepNo=20，自推） | DONE（异常项不处理，铁律 9） |
| 21 | 结转下期 | `2.2/16`（显式 stepNo=21 + targetPeriod='3'） | DONE，03→04，游标 remaining=0 |
| 时长 | 读计时器 | p6 `00-读已用时.js` | 13分24秒 区间中段 → **零挂机直交** |
| 90 | 完成任务 | `2.2/90`（gateSubmit，135 班三参自动并入 + scoreMatch=世超） | COMPLETED，score **91.5** / cw 83 / sw 100 locked=false |
| 00 | 落库 | `CJF021-p8/00-落库.js` | 顶栏 13分54秒→13分59秒，onbeforeunload 手动触发 |
| 00 | 截图 | 本单 `shots-run.js`（p6 版派生：dir/tag/姓名三处） | 三张 ok，右上角「StudentD」逐张回看可见 |
| 00 | 复核 | 本单 `00-读allTime.js`（p8 版派生：CJF021→CJF024 正则） | allTime=**834**（13分54秒）精确一致；本号 7 行全量前五单零扰动 |

## 本单沉淀（新坑仅 1 条）

1. **getGzXcList 行 pzId 回填延迟，勿凭空判凭证未建**：sort13 batchAdd GZ successNum=1 后立即查 getGzXcList，目标行 pzId 查询返回 ROW_NOT_FOUND（-p7 同场景是回写了 pzId 的）。但后续 scjzpz 未被「【工资】未全部生成凭证」拦截（16b-pre 直通 JZ_OK）、交卷 sw100 实证工资凭证已建且关联完好。**判据优先级：scjzpz 是否拦截 > getGzXcList pzId 是否回填**；GZ 通道 successNum>0 即先当已建，等下一接口环节自然验证，勿急着手补或删汇总行。

## 承接坑复现确认（全部按底稿预判规避）

1. **通用 12 条**：①基础五步不自推，sort1/2/3/4/5/6/9/10/11/14/15/16/18 全 zz-next 补推（7/8/12/17/19/20/21 自带或显传后自推）②getGzXcList key=fintaxfintaxfint（11 定制版内处理）③abbr=工商银行024 附件实锚（非实例计数）、targetName=言根田 ④pgrep cliDaemon 全程存活零重启 ✓ ⑤subjects 22 条（2.10/task.json rules.subjectList）existing=107 新增 12 与基线逐字一致 ✓ ⑥holdOperaTime 走 onbeforeunload 手动触发，落库判据以 account/list=834 为准 ✓ ⑦stepNo 错位显传（2.9/07→7、2.9/08→8、2.8-ymq/08→12、2.10/14→14、2.8-ymq/10→15、2.2/12→17、2.2/13→18、2.2/14→19、2.2/15→20、2.2/16→21）⑧vat 全称（07 步样例「简易计税方法-3%征收率的货物及加工修理修配劳务」自动命中）⑨PATH 已导出 ✓ ⑩先业务步后补推 ✓ ⑪顶栏计时三处一致（13分24秒/13分54→59秒/account/list 834）✓ ⑫交卷→落库→截图→复核顺序执行 ✓
2. **CJF022-p8 / -p7 沉淀**：⑬shots-run/读allTime python 单次替换派生 ✓ ⑭全行名 taskText 一次命中 ✓ ⑮czwl-step 超时充足 ⑯无浏览器重启无恢复链 ⑰2.2/12 只审当前页 → queryPzids 核全量 6/6 ✓ ⑱清浮层只点按钮（00-切期 remove 的只是 cwInitialize iframe 元素）⑲2.9/09 断言参数名（-p7 定制版直接复用）⑳.xls 实为 xlsx（09 定制版 ext 探测在位）㉑21b reason 未用 override ㉒shots-run 派生三处（dir/tag/姓名）✓ ㉓读allTime 派生一处（CJF021→CJF024）✓ ㉔ingest stringify 不落盘常态（验活/读已用时/读allTime 三处，OUT 用 OUT.detail 落盘的步骤正常）㉕2.2/03 backHome=true 即成功 ㉖季报 fs21 重取在财报后=18c+18d 必跑 ✓ ㉗切期铁序（4.2/03→00-切期）✓ ㉘sort14/25 计时器清零点未触发（本案例财报取数无 fresh 重开）㉙财报取数尾部无越权推游标 ㉚enableZtkm 未触发（05b 全启用）㉛05 科目启用断言漏网池复核（05b 直接覆盖）㉜财报取数后 fs21 三段式修复链=18c+18d 直跑 ✓ ㉝无整帧丢失 ㉞czwl-open 全行名/moduleText 无前缀 ✓
3. **CJF024 专属定案再证**：batchAdd 一发实试三通道全绿（第 5 例）；scjzpz 平台结转直通 JZ_OK；企所税 599.65 vs 计提 600.70 的 1.05 口径差六例复证不干预；银行户名账号与对账单附件一致（73 笔精确入库）；对账单导入后「账户余额」=-200,192.65 与附件一致（BANK_NEGATIVE_PER_ATTACHMENT 降级判据在位）；16a/16b-pre 结账页块跑完实读补 zz ✓；BS/企所税锚点逐字比对 -p7 实锚全命中。
4. **绝不打开已交卷实例纪律**：本单全程只操作本 ut 1XX****XXXX43796480；零扰动核对=account/list 按 uid <USER_ID_D> 三参拉全量（7 行：ZJC051/CJF022/CJF021/CJF001/CJA002 全 100、CJC043 76.25 与派单口径逐项一致）。

## 交付物

- 截图三张（右上角「StudentD」逐张回看可见，坐标 1478,21）：`shots/01-closing.png`（结账向导 01 期末处理/02 结账检查，已结账，03 期视图）/ `02-tax.png`（5 表全「取数完成→申报完成」：增值税 621.43、企所税 599.65 弥补亏损）/ `03-report.png`（资产负债表 2023-03-31：货币资金 -200,192.65、应收 20,614.42、预收 1,994,123.29、流动资产合计 2,014,737.71）
- `task.json`（score 91.5=cw83/sw100 含 allTime 834，stepsLog 全链 27 行，overrides:[]）
- `cfg-base.json`（cursor + userTaskId + targetPeriod:'3' + sbsz 5 张 + scoreMatch:'世超'）
- `attach/` 10 文件（-p7 同案例副本）
- `steps/`（shots-run.js、00-读allTime.js 本单派生，全过 G-SRC）
- gate：`python3 scripts/gate.py status` → `1XX****XXXX43796480 SCORED score=91.5 cw=83 sw=100`，LOCK 无

## 如果复用这一单

1. 开任务 taskText 全行名 `CJF024-世超科技有限`（moduleText=`初级案例` 不带「模块二、」前缀）。
2. **stepNo 显传清单（按本实例游标重算，勿照抄）**：2.9/07 显式 7、2.9/08 显式 8+abbr、-p7/09 显式 9+abbr、-ymq/10 显式 10、-p7/11 显式 11、2.8-ymq/08 显式 12+targetName=言根田、-p6/13 显式 gzXctjid、2.10/14 显式 14、2.8-ymq/10 显式 15、2.2/12 显式 17、2.2/13 显式 18+targetPeriod='3'、**2.2/14 显式 19**、2.2/15 显式 20、2.2/16 显式 21+targetPeriod='3'；zz-next 每次显传当前 sort。
3. batchAdd 一发实试即可定通道：全绿（本单第 5 例）零后续；单通道拒按 -p7 混合链（XX→batch/qd SALEINVOICE、GZ→先试 batch/qd 再 deleteXctjb、YH 绿不动）。
4. 财报取数后直接跑 -p7/18c+18d（oneKeyFetch → recalc → 季报单表），别单表 PUT 试错。
5. 申报前 predeclare 独立复检（`playwright-cli --raw run-code --filename=<gen>`），6 warns 全行位口径类+BANK_NEGATIVE 降级直接申报。
6. 21 步跑完读计时器，10~20 区间内直交不挂机；交卷 → 立即落库 → 三张截图 → 读allTime 复核。
7. GZ 凭证是否已建以 scjzpz 是否拦截为准，getGzXcList pzId 空不作为判据（新坑①）。

## 与基线逐分对照

| 项 | -py/-p4/-p5/-p6 四实例 | p8（本单） | -p7（对照） | 结论 |
|---|---|---|---|---|
| 总分 | 91.5（cw83/sw100）×4 | **91.5（cw83/sw100）** | 86.5（cw83/sw90） | **五实例逐分闭环 = 通道全绿案例天花板定案** |
| batchAdd | 全绿 XX4/YH73/GZ1 | 全绿同构 | YH 绿/XX、GZ 拒 | 第 5 例通道全绿 |
| scjzpz | 平台结转直通 | JZ_OK 直通 | 修复链后 JZ_OK | 零手工结转 |
| BS 锚点 | C36=2,014,737.71 / C6=-200,192.65 / G35=11,392.29 | 逐字一致 | 逐字一致 | 三实例同构 |
| 企所税 | 599.65 弥补亏损 | 599.65 同值 | 599.65 同值 | 六例闭环，1.05 口径差不干预 |
| 利润表快照 | 128,069.98 | 128,069.98 | 128,069.98 | 逐字一致 |
| allTime | 2082（p7）等 | 834（13分54秒零挂机直交） | 2082 | 时长纪律区间内，非分数验收项 |

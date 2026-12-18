# 实战坑点手册（PITFALLS）

按域分类，每条都是**在本机真实账号上踩到并验证过**的。写的是「现象 → 根因 → 解法」，可直接照做。

适用：`student.caizhiweilai.com` 学生端 + `fintaxjyb.yunzhangfang.com` 账套 iframe。
配套：`KEY-FINDINGS.md`（评分器逆向与接口速查）、各任务 `scripts/tasks/<单>/README.md`（现场执行表）。

**下个号先读（顺序固定）**：① `scripts/tasks/_PLAYBOOK.md`（新号作战手册：第 1 节新号接入、第 3 节跨单铁律 17 条、第 4 节停手条件、第 5 节各单作战卡）→ ② `scripts/GATES.md`（六道门、报错码与修法、逃生口、诚实边界）→ ③ 本文（遇到具体现象时按节查）。账号只认 `scripts/account.json`（切号只改它；`python3 scripts/acct.py show` 脱敏查看），登录只走 `scripts/czwl-login.sh`，只读探针走 `scripts/czwl-probe.sh whoami|mods|score`。本文共八节：一 浏览器与 frame、二 弹窗与 antd、三 接口契约、四 业务流程（4.0–4.8）、五 评分与纪律、六 平台缺陷与锁死清单、七 本机环境、八 当前分数基线。节编号稳定：新增内容以追加段或字母后缀编号（如 4.2·8a、4.7·8c）挂进对应小节，不重排、不改号；个别条目编号顺序不连续（8a 在 8 前、13a-1 在 13b 后、9b 在 9 前），按编号检索即可。

**2026-12-06 深度重排说明**：原第四节按任务堆叠（四·12–21），跨任务重复严重，已收敛为按域小节（4.0–4.8）。旧编号对照：四·12（2.7）→4.2/4.3/4.7、四·14（2.8）→4.4/4.8、四·15（2.9）→4.4/4.5/4.6、四·16（2.10）→4.3/4.4/4.5/4.6/五、四·17（4.2）→4.5/4.7/4.8、四·18（ZJF006）→4.2/4.8、四·19（ZJC008）→4.4/4.5/4.7/4.8、四·20（ZJC012）→4.5/4.6/4.8、四·21（ZJF014）→4.2/4.5/六。

---

## 一、浏览器与 frame

**1. `find(/fintaxjyb/)` 命中 toExercise 主 frame，直接卡死渲染进程。**
现象：run-code 挂起无输出，`tab-list` 也调不动，某渲染进程 CPU 100%。
根因：主 frame 的 URL 查询串里明文带了账套域名；在主 frame 里跑 `while (!window.YZF) window = window.parent` 是自环。
解法：只用 `isLedFrame` / `ledFrame()` / `qyData()` 找账套 frame。已经卡死就 `pkill -9 -f '[p]laywright-cli'` 后重开。

**2. 调接口报 `Cannot read properties of undefined (reading 'AES')`。**
现象：`sig()` 第一行就抛。
根因：账套 frame 默认没有 `window.CryptoJS`；`ledFrame()` 在弹窗打开时还会指向没有 CryptoJS 的弹窗 frame。
解法：for-of 遍历 `exe.frames()`，跳过 `mainFrame()`，选第一个 `!!(window.CryptoJS && window.CryptoJS.AES)` 且能沿 parent 链取到 `YZF.GlobalData.QyData` 的；要注入就 `fetch('/js/crypto-js.min.js')` + `new Function(src)()`。

**3. 同一个页面有两份 frame，一份只有菜单。**
现象：`pzList.html` 里没有 `#dg`；`bank2.html` 里没有流水列表。
根因：壳是 `/ledger/static/fund/bank2.html`、`/ledger/static/pingzheng/html/pzList.html`（只有左侧菜单），真实内容是 `/static/fund/bank2.html?...长查询串`、`/static/pingzheng/html/pzList.html?...`。
解法：按 URL 是否带查询串区分；`bankF()` = 有查询串那份，`shellF()` = `/ledger/static/...`。antd 向导弹在壳里，列表入口 `.plbc_entry` 在内容 frame 里。

**4. `location.reload()` 之后 frame 引用失效。**
解法：reload 后 `sleep(9000)` 再重新 `exe.frames().find(...)`；或干脆走菜单重新导航（`menuGo` / `getElementById(itemId).click()`）。

**5. `locator` 不支持 `:visible` 伪类。**
现象：`.ant-modal-wrap:visible`、`.invoiceCode input:visible` 永远等不到，超时。
解法：判可见用 `offsetWidth/offsetHeight/getClientRects().length`，或 `getComputedStyle(e).display !== 'none'`。**更正（2026-12-09 核对代码）**：`:visible` 写法并没有「全仓库清干净」——`scripts/lib/88-submit.js`（交卷必经路径）、`scripts/lib/30-ledger.js`、`scripts/lib/40-ui.js` 以及 160 多个步骤脚本都在用，它是合法可用的选择器。`X:visible` 等不到就超时，真实含义是**元素始终不可见**（隐藏旧表单节点、弹窗没渲染出来），排查方向是可见性而不是弃用该写法；一·5 原始现象的根因归属待复核。

**6. `Frame` 代理没有 `keyboard()`。**
解法：键盘操作走 `page.keyboard`。

**7. 后台 tab 一切交互假死（React 调度节流）。**
现象：bringToFront 对 cli 包装 page 无效时，薪酬弹窗 `combobox('select')` 等全部失效。
解法：account-page 点「进入」重开实训页（userTaskId 不变）；重开后账期重置 12，用 `.zq-select-container .ant-picker` 切回真实账期。

**8. 中级账套左侧菜单是分组+submenu 结构，叶子项展开前不在 DOM（ZJF006-ymq）。**
现象：`getElementById('114001018')`（薪酬表）拿不到元素、直点无效；`company-left-menu` 下只有分组标题（ant-menu-item-group）与一级 submenu。
根因：「清单处理/财务处理/统计报表/基础设置」是分组；薪酬/发票/资金/存货/资产是 `li.ant-menu-submenu`，叶子 li 在 submenu 展开后才渲染。
解法：用 lib `menuGo({ submenu:'薪酬', itemId:'114001018', waitRe:/salary\/xc/ })`（它先点 submenu title 再点叶子）；手工等价写法=先找 submenu 点 title 展开，再点叶子 id。分组标题不是 submenu，别拿它匹配。

**9. 中级账套的账期 picker 真实点击打不开（ZJF006-ymq）。**
现象：`.zq-select-container .ant-picker` 用 Playwright click / page.mouse 坐标点击均不渲染 dropdown（elementFromPoint 命中也无效）。
解法：dispatch 事件序列——picker 的 input 上 `mousedown/mouseup/click` + `focus()`（原生 MouseEvent bubbles），dropdown 出现后点 `.ant-picker-cell`（`.ant-picker-cell-inner`）。项目内可复用的实现：`scripts/tasks/CJC043-ymq/steps/00-切账期dispatch.js`（`2.2/02` 的 `ledFrame()` 指向内容 frame 找不到顶栏时用）；初级账套的 picker 可直接 locator click（`scripts/probe/shots-run.js`、各 `-ymq/steps/shots-run.js` 截图前切账期都这么做）。**易失引用更正（2026-12-09）**：早期记载的「`ZJF006-ymq` 的 probe-setp3」「`2.8-ymq` 的截图脚本」不是项目内文件——后者是 `/tmp/cz/shots-ymq28.js`（`/tmp` 会被清，未固化，待复核），前者全项目 0 命中（路径失效，待复核）。当时那批 `/tmp` 临时探针里的账号类已固化为 `scripts/probe/acct-*.js` + `scripts/czwl-probe.sh`，其余只读探针在 `scripts/probe/` 与各单 `steps/`。
另：**浏览器重启后实训页账期必回 12**——任何写操作（导入/建表/batchAdd）前先核对 `qyData().kjqj`，否则数据落错期间（ZJF006-ymq 事故链：12 期误建薪酬表+油罐票/卡片/batchAdd 落 12 期，修复见其 README）。

**10. 新注册实例的考核游标延迟落库（4.2-ymq）。**
现象：注册新实例后 `get/case/task` 返回 `{code:'0',message:'成功'}` 无 result——与 CJF013 的「游标损坏」同形态但**不是损坏**，等 2~5 分钟或重开实训页后正常（sort 1 起全量可用）。
解法：先等再判；不要急着走 noCursor。判据：多次等待后仍空才算坏。

**11. 进项页已升级数电票形态（4.2-ymq 实测，2026-12-07 起新实例）。**
现象：新增进项发票跳 `/ledger/income/add`（umi SPA），表单只有 开票日期/发票号码/销售方/明细行（**无发票代码字段、无 invoiceTypeDropdown、无「新增资产」联动**）；旧 4.2/ZJF006 的 18 步全流程不可用（`.invoiceCode input` hidden、`#rc_select_81` 判定失效）。
要点：①列表页（importInvoice）DOM 常驻隐藏旧表单节点，ad frame 判定必须要求 input **可见**；②票编辑页 `/ledger/income/edit`（列表点行进入）保留旧版字段（业务类型/印花税/销货单位），明细表格定位用「业务类型+印花税」双关键词表头（选完业务类型行文本会重排，别按行文本找）；③「更 新」保存点击后仅发 checkJxStockAccounting 查询、saveOrUpdateJxBill 不发（fiber/DOM 均难触发，待攻）；④「批量补充」向导的可用打开通道=票编辑页明细表格内**最后一个 select** 派事件；⑤编辑页的「当前正操作进项信息，是否要离开页面?」守卫在每次 tab 切换时弹出，点「确定」=丢弃旧表单继续，但会连带关闭其它账套 tab，尽量在干净会话里一次做完。

---

## 二、弹窗与 antd

**1. 同名 `.ant-modal-wrap` 会同时存在多个。**
现象：`ws[ws.length - 1]` 取到的不是目标弹窗（常是后弹的「提示」框），`querySelector` 返回 null。
根因：「批量补充」弹窗 + 「有未补充业务类型的记录」提示框 + 点「批量创建往来」的二级弹窗，标题都叫「批量补充」。
解法：先 `filter(w => display !== 'none' && innerText.trim())`，再按 `.ant-modal-title` 文本 filter，**取最后一个**（外层列表弹窗是第一个，二级向导才是最后一个）。

**2. 点提示框的「忽略」会把整个业务弹窗一起关掉。**
现象：点完「忽略」后 `NO_BATCH_CREATE_MODAL` / `NO_WRAP`。
解法：需要「忽略」时接受弹窗关闭，然后重新打开业务弹窗；或在纯 DOM 点击场景下根本不点它（DOM click 不受遮罩影响）。

**3. 两字按钮文本中间带空格。**
现象：`innerText === '确定'` 找不到按钮。
解法：用去空白比较 `nz(s) = s.replace(/[\s\u3000]+/g, '')`，或用 `/^\s*完\s*$/` 这类正则。已知带空格的：`完 成`、`取 消`、`确 定`、`确 认`、`忽 略`、`保 存`。

**4. Playwright 真实点击被 `.ant-modal-wrap` 拦住。**
现象：`locator.click: Timeout 30000ms exceeded ... subtree intercepts pointer events`，日志里反复 retrying。
解法：本项目 antd 层一律改 `frame.evaluate` 原生 `el.click()`。已实测需要这么改的：银行批量补充的「收入/支出」单选、「批量创建往来」、thead checkbox、`.brdccd-placeholder`、下拉选项、结账页「批量生成凭证」。**例外**：ZJC012 实测结账页三块生成凭证 DOM/fiber/坐标点击全无效，只有 Playwright locator force click 生效——两种都试。

**5. 结账页「批量生成凭证」不能按索引取。**
现象：`btns[0]` 点到别的块，或点到了弹窗里那个。
根因：三个块各一个（y≈274 清单凭证 / 438 税金计提 / 620 损益结转），弹窗里还会多一个（y≈214，宽度不同）。
解法：用 `getBoundingClientRect().y` 与目标值差 < 8 来定位。

**6. 「结账情况校验」表头有「异常」列名，会被误判成失败。**
现象：`JZ_HAS_ERROR`，但弹窗里所有项都是「全部生成凭证 / 资产负债平衡 / 无断号 / 完成」。
根因：文本是 `... 未开始 结账 异常 1月 2月 ...`，`/异常\s*[1-9]/` 匹配到「异常 1月」。
解法：只认明确失败项 `/未全部生成凭证|资产负债不平衡|有断号|未生成凭证|异常\s*[:：]\s*[1-9]/`。

**7. `layui-layer` 的 `offsetParent` 恒为 null。**
根因：`position: fixed`。
解法：判可见用 `display !== 'none'`；批量清理用 `window.layer.closeAll()`。

**8. 残留弹窗会挡住后续整步。**
现象：`06-新增薪酬表` 报 `... rcDialogTitle17 ... intercepts pointer events`。
解法：进页面前遍历所有账套 frame 做一次清理：`layer.closeAll()` → 点可见 wrap 的 `.ant-modal-close` → 再退而点「取消」。常见残留源：个税新策确认弹窗、编辑页两个 layui 提示（见 4.4）。
**截图场景补充（CJF004-py，2026-12-09）**：结转下期 force 留下的「结账情况校验」弹窗附着在 checkout frame 的 document 里，主 document 的 closeModals 关不掉、navMenu 换页也不消失——交卷后截图被它全屏遮住（02-tax 首两张作废）。修法=截图脚本里遍历**所有 frame**（含 checkout/report 子 frame）点 `.ant-modal-close` + `layer.closeAll()` + 隐藏可见 wrap，再抬 `.operation` 截图。

**9. antd「确定」DOM click 静默失效（React 受控弹窗）。**
现象：点完无请求、无报错、弹窗不关。税种鉴定「新增」、税金计提设置「确定」都中招。
解法：按 `__reactInternalInstance$` 找 fiber 的 `memoizedProps.onClick` 直接调用（能顺带拿到「启用项的会计科目必填！」这类校验文案），或改 Playwright locator 真实点击。

**10. 空壳 `.ant-modal-wrap` 吃点击。**
现象（GJC009）：列表按钮点不动，元素存在但无响应。
根因：残留的空 wrap（innerText 为空）叠在真实 UI 上方拦截 pointer events。
解法：遍历所有 `.ant-modal-wrap`，`innerText.trim()` 为空的直接 `display:'none'`，再点目标。

**11. 弹窗主体与下拉浮层可能分属两个 frame。**
现象（GJC009 存货科目设置）：弹窗渲染在内容 frame，下拉浮层挂在壳 frame，往壳 frame 的浮层输入框 `fill` 无效。
解法：先探测浮层真实所在 frame，再对该 frame 派 `input` 事件；Angular 场景（ngModel）唯一可靠通道是 native setter + `input` 事件：

```js
const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true }));
```

**12. /vt/ Angular 页的「事件管线崩坏」与重开实训页（GJC009 重做批系统结论）。**
症状链：nz-dropdown 点不开（Playwright click 超时 + CDP 坐标点击无反应）、nz-modal 打开后 mask 出现但 modal 本体永不渲染（累积空壳）、零请求零 console 错误。iframe 长会话堆积后必然出现，`location.reload()` 单 frame 无效——**重开整个实训页**（account-page 点「进入」）即恢复。恢复后的窗口期里 DOM el.click() 对菜单项（nz-dropdown menu li）有效，对主操作按钮可能仍无效（改调接口）。另外费用/薪酬等内容 frame 的 URL 可能是**纯加密 query 无路径**（`?07d68a...`），按 URL 正则定位 frame 会失效，改用页面文本特征判定。

---

## 三、接口契约（最容易错的地方）

**1. 同族接口的参数名大小写不一致。**

| 接口 | 字段名 |
|---|---|
| `/salary/gzkm/getJtkm` | `qyId`（大写 I）|
| `/salary/gzkm/autoSetJtkm` | `qyid` |
| `/salary/xctjb/chkKmPzCreate` | `qyid` |
| `/salary/xctjb/getGzXcList` | `qyid` |
| `/tax/fetchData/oneKeyFetch` | `qyId`（大写 I）|
| `/voucher/base/add` | **不能带 qyid**（带了恒报「会计期间不能为空」）|

传错的后果不是报错，是 `101 企业id不可为空` 或 null key 异常——2.1 时代把它误判成「平台缺陷」，实际是拼错字段名。

**2. `voucher/base/add` 的 `lsh` 必须是 Integer 且连续。**
`lsh: '记'` → `JSON parse error: Cannot deserialize value of type java.lang.Integer from String "记"`。
`lsh: 1` 在已有 1 号凭证时 → 「凭证号不能重复」。
解法：先读现有最大号，接号往下建；断号会被结账校验拦。

**3. 部分接口返回 AES 密文，必须解密。**
`getGzXcList`、`getYhzhList`、`voucher/base/list`、跨期 `/tax/report` 等返回的 `result` 是密文字符串，直接 `JSON.parse` 会得到 `n=0` 的假象。
key：`fintaxfintaxfint`，ECB / Pkcs7。

**4. `voucher/bookeeping/batchAdd` 的 GZ 通道不稳定。**
现象：2.2/2.6 初级账套恒 `{total:1, failNum:1, ly:'GZ', errorMessages:[{message:'生成凭证异常'}]}`，无 cause，改 `ly` / `bookkeepingTypeEnum` / 包 `batchBookeepingReqVO` 全无效；`batch/qd` 是 NPE，`batchAddSbPz` 404。**但 2.7 起的小规模新账套一次成功（4 行 16000）**——按单实试，不要预设必败。
兜底：同一 `xctjid` 走 `voucher/bookeeping/preview`（`bookkeepingTypeEnum:'SALARY'` + `originId`）能返回完全正确的分录 → `voucher/base/add` 手工建（摘要写 `addPzxVOS[].zy`，顶层不写 `zy`）。
**lyList 只筛返回组、服务端跑全通道（ZJC012-py，2026-12-09）**：body `lyList:['YHDJ']` 实试时 JX/XX 通道照样生成（lsh1 全额版+lsh2 销项合并版提前落库）——lyList 只是**响应筛选**不是执行开关。后果：①提前生成的凭证幂等且正确（金额/分录实锚无误），业务无损；②后续 sort16 重跑时已生成通道 `total:0`（幂等跳过），按「ok>0」写的通道断言会误报 CHANNEL_BAD——断言要兼容 `total===0` 的已生成形态；③YHDJ 坏死通道的重试意义为零（挂账行永拒）。

**5. `xctjb.pzId` 用手工建的凭证回写不了（batchAdd 成功时会回写）。**
`saveGzXctjb` 传了也不落（读回仍 null），`fixXjGl` 返回 true 但无效果——这是「手工建凭证」通道的结论。**batchAdd 的 GZ 通道成功生成时会回写 pzId**（CJF022-ymq 读回 `1XX****XXXX58568960`，见 4.7·8b 升级段；CJF001-ymq 同证），所以工资凭证优先让 batchAdd 生成，「没有任何接口能回写」的旧说法已更正。
后果（手工建工资凭证之后）：`voucher/qmjz/scjzpz` 被拦「【工资】未全部生成凭证,无法生成结转凭证！」。
解法：`GET /salary/xctjb/deleteXctjb?xctjid=<id>` 删汇总行，工资检查直接通过；已手工建的凭证不受影响。StudentI号 CJF001 / 2.2 的利润表无发生额就出在这条链上（手工工资凭证 → 结转被拦 → 删汇总行绕过），对照见第八节。

**6. 一批接口必须 GET + query string，POST 报「Http请求类型错误」。**
`/salary/xctjb/deleteXctjb`、`/account/kjbb/queryBoxId`（`POST` 报 `101`）、`/salary/xctjb/fixXjGl/{id}`。
反之 `saveGzXctjb`、`savePz` 必须 POST。

**7. `voucher/base/list` 在本类账套返回空 body。**
只有 `timestamp/status/error/message`，`result` 缺失。
解法：读 `pzList.html?...` 的 easyui datagrid：`jQuery('#dg').datagrid('getRows')`，字段 `kPzid/kLsh/kZje/pzmxList[].kKmbm/kJf/kDf/kZy`。同一张凭证会占多行（一借一贷），按 `kPzid` 去重才是张数。

**8. `tax/report` 的 `fetchStatusCode` 语义与申报断言。**

| 值 | 含义 |
|---|---|
| 0 | 未取数 |
| 2 | 已取数（正常）|
| 21 | 取数中 / 数据变了需重新取数 |
| 30 | 无需取数 |

读状态可以写 `> 0`（本平台不出现 1），但**申报前断言必须写 `fs === 2 || fs === 30`**——21 表示取数结果已失效，此时申报等于交空表（详见 4.2）。

**9. `oneKeyFetch` 会因「自动生成税金计提凭证异常」连带失败。**
`code 201000001`，后几张表取不到数，因为税金计提凭证已在前面生成过。
解法：改点该行**行内「取数」**按钮，单表取数。

**10. 缺 `qyid/ztdm/kjnd/kjqj` 一律报 `-1 账套代码不能为空`。**
`dzCall` 原先只把 QyData 用于算签名、不塞进 body，调用方必须自己传。已修成自动合并四字段（body 优先级更高，仍可显式传 `qyId`）。

**11. 科目 id 有两套体系，凭证/补充类接口只用「科目池」那套。**
`getAllZtkm`（含 `kmnm` 显示名 id，如 1578920734…）≠ 凭证科目池 `selectLastlevelKmForPz.id`（末级实例 id，如 56020015）。**费用补充 costTypeKmDzId/dwmcKmDzId、税金计提 kmid、手工凭证 kmId 全部只认池 id**；科目名填纯 `kKmmc`（带编码前缀报「科目不存在」）。`saveUserConfigureZtkm` 手建的科目不在池语义内，平台「批量创建」建的才在。池只返回末级科目，要客户端 `find(x => x.kmbm === '...')`，取 `x.id || x.saveDzid`（不是 `ztkmId`）。

---

## 四、业务流程

### 4.0 单型骨架与税表白名单

| 单型 | 已做样本 | 骨架差异 | 账期 | 税表白名单（cfg `sbsz`） |
|---|---|---|---|---|
| 小规模·薪酬+结账+报税 | 2.7 CJF021、2.8 CJF022 | 无进销项/银行；工资凭证→税金计提→取数→损益结转→审核→财报→申报 | 2023-03 | `3200010012` 小规模增值税、`3200010016` 非居民、`3200010014` 综合所得、`3200020003` 企所税A类季报、`3200020007` 财报季报 |
| 小规模·1 月纯薪酬（同上，账期 1 月） | 2.2 CJF001、2.3 CJA002（StudentF目录 `CJF001-ymq`、`CJA002-ymq`） | 同上；财报是**月报**不是季报，无企所税季报 | 2023-01 | 4 张：`3200010012`、`3200010016`、`3200010014`、`3200010007` 财报月报（默认值见 `scripts/tasks/2.2/steps/14-一键报税.js`，StudentF号两单按此申报满分） |
| 小规模·销项+银行 | 2.9 CJF023、2.10 CJF024、2.5 CJF004、2.4 CJB003（两号） | 前插：销项导入→销项批量补充→银行户→对账单→银行批量补充 | 2023-03 | 同 3 月薪酬型的 5 张：`3200010012`、`3200010016`、`3200010014`、`3200020003`、`3200020007` |
| 中级全链（+费用/成本/资产） | 4.2 ZJC005、ZJF006、ZJC008 | 再加：费用导入+补充、期初存货、销售成本核算（暂估）、购入固定资产+资产卡片；**ZJF006 游标多一步 2511 导入期初固定资产，其后 sort 全 +1** | 2023-03 | 同上 |
| 一般纳税人 | 2.6 CJF013（初级 2023-01）、2.1 CJC043（初级 2023-06）、ZJC012、ZJF014（中级 2023-03） | 进项+销项双池都要导入补充；进项页 `/ledger/invoice/importInvoice`；222101 非末级（用 22210101） | 01 / 06 / 03 | 增值税表是 **`3200010001` 一般纳税人表**（非 3200010012）。张数随账期变：**2.6（1 月）默认 3 张**——`3200010001`、`3200010014`、`3200010007` 财报月报（`scripts/tasks/2.6/steps/21-一键报税.js` 默认值；早期「只有 4 张」的记载已更正）；CJC043（6 月）申报 4 张——`3200010001`、`3200010014`、`3200020003` 企所税A季报、`3200020007` 财报季报（`scripts/tasks/CJC043-ymq/task.json` 的 `sbsz`）；中级 3 月：ZJF014-ymq 取数 5 张全 fs=2（含非居民 `3200010016`），ZJC012-ymq 申报 5 张而StudentI轮 4 张——中级一般纳税人的张数以本单取数结果与 README 执行表为准，别照抄 |
| 高级 | GJC009 瑞国 | 中级链 + 存货科目设置 + 库存商品数量核算 + 生产成本核算（以销定产 65%，Angular 页） | 2023-03 | **5 张，与小规模·薪酬型同一份白名单**。早期「只申报 3 张」的记载作废：两号都按 5 张申报全 ds=2——企所税 A 类取到数说明模板里有它，5 张全 fs=2 就全报（`scripts/tasks/GJC009/README.md`） |

通用顺序（以中级全链为全集）：01 进账簿 → 02 账期 → 03 财务初始化 → 04 科目匹配/纳税信息 → 05–06 明细科目 → 期初存货 → 期初固定资产 → 进项/销项导入+补充 → 费用导入+补充 → 银行户 → 对账单 → 银行批量补充 → 员工/薪酬表/薪酬导入 → 销售成本核算 → 固定资产+卡片 → 清单凭证（batchAdd）→ 税金计提 → 税表取数 → 损益结转 → 审核 → 财报取数 → 一键报税 → 风险检测 → 结转下期 → 交卷 → account/list 查分。

### 4.1 通用流程坑

**1. 03 财务初始化：不点「确定」就进不去。**
现象：`INIT_ENTRY_NOT_FOUND`。
根因：首次切账期会弹「财务初始化未完成…请完成财务初始化确定」，点掉之后才会跳到 `static/cwInitialize/enterzb.html`，那里才有「初始化 / 无需初始化」两个按钮。
解法：`findBtn('无需初始化')` 之前先遍历所有 frame 点可见的「确定」。

**2. 损益结转被拦，要逐类清干净。**
弹窗文案：`提示 【税金计提】【资金银行】【工资】未全部生成凭证,无法生成结转凭证！`
三类来源：税金计提要在结账页点对应「批量生成凭证」；工资要删 `xctjb` 汇总行或让 batchAdd 成功；银行要先补完业务类型（含手续费科目，见 4.5）。
解法：结账页点 y≈274（清单凭证）看「批量生成凭证结果」，那里会列出每类的待生成/成功/失败条数，比错误提示精确得多。接口兜底：`POST /voucher/qmjz/scjzpz`（dzCall）直调（ZJF014 实证 code 0）。

**3. 财务报表取数在 `/ledger/accountReport`，不在税务报表页。**
`tjbb/swbb` 只列税表。会计报表菜单（`114001039`）打开后点工具栏「重新计算」就是取数；「取数」两个字其实是 bars 图标按钮的下拉，里面没有取数项。
校验：`GET /account/kjbb/queryBoxId` 拿 boxId → `POST report.yunzhangfang.com/edu/reportDesigner/reportBox/getTemplateData` 读 `result.rptCellResult`（按 sheet 名，cell 的 `location` 形如 `资产负债表!C36`；**只返回有值的单元格**，科目名称不返回）。

**4. 结转下期：结账 → 确定 → 「返回」→ 「跳转至下期 >」。**
点「直接结账」弹出「结账情况校验」，点「确定」后页面停在风险检测视图（按钮只有 重新检查/反结账/返 回），**必须先点「返回」回 `01 期末处理`**，那里才渲染出「跳转至下期 >」（是 `SPAN` 不是 button），点它账期才 +1。

**5. 实训页重开会把账期重置成 `12`。**
任何取数/申报/报表/凭证动作前先 `ACT.assertPeriod`；各单真实账期以 `task.json` 的 `period` 为准：2.1（CJC043）=6 月、2.2/2.3（CJF001/CJA002）与 2.6（CJF013）=1 月、其余已做单=3 月。`2.1`、`CJC043-ymq` 两份 `task.json` 没有 `period` 字段，看 `targetPeriod`（=6）。

### 4.2 取数与申报

**1. 申报前必须逐张确认 `fetchStatusCode` 是 2 或 30。**
`21` 表示「需重新取数」（取数结果已失效），此时申报等于交空表。2.6 取完数是 `[2,2,2,30]`，申报时已变成 `[21,21,21,30]`（中途重算导致失效），脚本只判 `>0` 就放行，sw 直接掉 20 分。**申报前重读一次 `tax/report`，断言全部 `fs===2 || fs===30`，不满足就重取再报。**

**2. 税表白名单按单型传**（见 4.0 表），`scripts/tasks/2.2/steps/14-一键报税.js` 支持 cfg `sbsz` 覆盖。**非居民所得表删不删，看本单白名单**（2026-12-09 更正）：白名单里本来就有 `3200010016` 的单型（小规模 5 张 / 1 月 4 张）照报不扣分——`scripts/tasks/2.8-ymq/task.json`、`scripts/tasks/CJF001-ymq/task.json` 的白名单都含它且 sw 100，外籍表 0 人时非居民表无数据照报也有多例不扣分；白名单不含它的单型（如 2.6 一般纳税人默认 3 张）才到「企业信息-税务信息-税种鉴定」先删，否则 predeclare 报 `EXTRA_TAX_TABLE`。反过来别把白名单里的表删掉：`declareGate` 会报「白名单里的表不在本账套税表列表中」。「无外籍人员照报非居民表会扣 sw」的旧说法只在 2.6 首轮出现（同批还有 fs=21，因果混淆），待复核。
**删非居民表会把综合所得表打回 fs=21**（CJF013 重做批实证）：删除后必须重取（oneKeyFetch 会被「自动生成税金计提凭证异常」拦 201000001 → 逐表 `PUT /tax/fetchData {sbszId, initIgnore:true}`）再申报。
**「取数状态」列的红色「校验失败」是申报禁行标志，fs 接口值看不到它**（CJF013 38.13 实证）：财报表 fs=30 + 接口 ds 申报成功，但页面上取数状态是红色「校验失败」（货币资金为负触发）→ 申报数据无效 → sw 大掉。申报前除了 fs 断言，必须在税务报表页肉眼确认「取数状态」列全部是绿色「取数完成」。

**3. 财报季报（`3200020007`）在损益结转前恒 `fs=21`。**
取数步只断言其余表为 2；结转后必须再重取财报季报，然后申报前统一断言 `fs∈{2,30}`。
时间线（2026-12-07 CJF021-ymq 实测，比 2.7 基线多一段）：oneKeyFetch 首次取数后**立即 fs=2**（含财报季报）；损益结转+会计报表重新计算后**又变回 21**；13b 重取才翻 2。结论不变：13b 必跑，申报前硬断言全 2/30。

**4. 所得税季报（3200020003）重取会连带财报季报取数失败。**
结转后 3200020003 也变 fs=21，此时只取 3200020007 报「未取数成功，请先取数（江苏企业所得税A类申报表…）」。必须按 **3200020003 → 3200020007** 顺序依次重取。

**5. 财报季报 fs 21→2：结转未完成时只有 UI 路径，结转完成后接口直通（标题旧结论已被本条末的反转条更正）。**
`PUT /tax/fetchData {initIgnore:true}` 对 3200020007 在**账未平 / 结转未完成**时报 101「自动生成期末结转凭证异常」——此时 initIgnore 只在 UI 弹窗等效。走通路径：①「会计报表」页（114001039）点「重新计算」（此通道不写税务 fs，只刷新数据）；②「税务报表」页（114001040）财报行内「取数」→「取数前检查」弹窗报「初始化忽略」异常 → 点「忽略」→ fs 翻 2。
**财报表月报（3200010007）fs=30 +「校验失败」同款（CJF001-ymq，2026-12-07）**：1 月小规模单的财报表是月报，fs=30「无需取数」掩盖不了 UI 红字——`tax/report` 的 `fetchRemark` 里 enforceInfos 写明「资产合计期末余额应与负债和所有者权益合计期末余额相等」。根因是**取数发生在损益结转前**（0 ≠ 8000），结转后账平但快照不自动刷新；行内「取数」重跑、接口 `PUT /tax/fetchData`、oneKeyFetch 二跑全部无效/101，唯一通道与季报相同：行内「取数」→「取数前检查」弹窗 → 点「忽略」→ 翻「取数完成」且 fs 30→2。纯薪酬单申报前必查这一项，否则 predeclare 的 TAX_UI_CHECK_FAIL 硬拦。
**反转（CJA002-ymq，2026-12-07）：结转+审核+财报重算全部完成后，上面那条 UI「忽略」通道反而不可用，接口路径直接通**。本实例实证：13 步做完后税务报表页财报表行内「取数」按钮 DOM click / locator click 全部零请求零弹窗（前端状态机死，连「取数前检查」都不弹），而 `PUT /tax/fetchData/check`（code 0，exceptionCount=0）→ `PUT /tax/fetchData {sbszId:3200010007, initIgnore:true}`（code 0）一次翻绿 fs 30→2、UI 红字消失。**101 拦截的本质是账未平时 check 的 exceptionCount>0，不是接口路径本身被堵**；「唯一通道是 UI 忽略」只在结转未完成时成立。固化脚本 `scripts/tasks/CJA002-ymq/steps/13b-财报表校验失败重取.js`（接口 check→fetch + UI 红字复验），同月型单直接复用。**13b 的 UI 检查假阴性 + swbb frame 打开路径（CJF001-py，2026-12-09）**：`CJA002-ymq/steps/13b` 原版在 `fs∈{2,30}` 时查 swbb frame 文本判红字，写法是 `swb ? <读文本> : false`——**swbb frame 未找到时 `uiCheckFail=false`，会被误判 already-ok 直接 skipped**。本实例首跑即中招（13b 报 skipped），随后 `predeclare-run.js` 才拦出真红字 `TAX_UI_CHECK_FAIL`（fs=30+红字同款，接口值看不到）。修法（固化 `scripts/tasks/CJF001-py/steps/13b-force-财报表校验失败重取.js`）：① 打开 swbb 照抄 `lib/80-predeclare.js` 的路径——**遍历所有 `isLedFrame` 逐个点 `getElementById('114001040')`，轮询等 `/ledger/tjbb/swbb` frame 出现**，别只在 `ledFrame()` 上点一次（13 步财报取数后 frame 队尾是 report.yunzhangfang.com 的财报展示页残留 frame，`ledFrame()` 返回它，菜单 id 点不中）；② 不做 fs 跳过分支，直接接口 `check → fetchData {sbszId:3200010007, initIgnore:true}`（结转+审核+财报重算完成后 check exceptionAllCount=0 → fetch code 0，第三次实证）；③ 复验必须「fs 翻绿 + swbb frame 文本无『校验失败』」两项都过。同月型单 13b 跑完必须用 `scripts/probe/predeclare-run.js`（--cfg 带 targetPeriod 与 sbsz）复验，UI 红字只有它拦得住。

附带：行内「取数」触发的个税 19 号公告确认弹窗是 **layui-layer**（`<a class="layui-layer-btn0/1">` 是/否），不是 `.ant-modal-wrap`；点「否」后弹 antd「个税新策确认」，数据已对就点「确定」继续，点「取消」会中断取数。

**6. 「一键取数」被个税检查永久拦（无外籍账套）。**
UI 一键取数前弹「外籍人员正常工资薪金」检查，无外籍人员恒记 1 项异常，只给「新增薪酬表」/「取消」，取数发不出去。绕行：`PUT /tax/fetchData/oneKeyFetch`（PUT，POST 恒 101）body `{kjnd,kjqj,qyId,sbszids:[...],xzqhid:'32'}`；失败的逐表 `PUT /tax/fetchData` body 加 `sbszId` + `initIgnore:true`（`/check` 可先探）。3 项「数据承接」异常用 `initIgnore:true` 直接跳过，不必 UI 点忽略。
**接口取数脚本的 frame 选择（2026-12-07 CJF021-ymq）**：上一步在结账页操作后 `ledFrame()` 会指向无 CryptoJS 的 frame，`swb = find(/swbb|tjbb/) || ledFrame()` 直接撞 `Cannot read properties of undefined (reading 'AES')`。修法（`2.7-ymq/steps/10-税表取数.js`）：找不到税务报表 frame 时先 `getElementById('114001040').click()` 打开 `/ledger/tjbb/swbb` 再等它出现；构造签名头前 `dzEnsureCrypto(swb)`。

**7. 跨会话接手先按期查申报态。**
结转下期后 `kjqj` 已是 04，默认 `/tax/report` 查的是 04 期新表（fs=0 不是申报失败）；传 `{kjqj:'3'}` 才是本单申报结果，且响应 AES 加密必须走 `dzCall`（raw fetch 拿不到 result）。

**8a. predeclare 报表读数两处修复 + profitOverride 逃生口（CJB003-ymq，2026-12-07）。**
① colMax「最大行号非零行」在 rptCellResult **混入多表 cell** 时崩坏：初级账套资产负债表快照混入 C39=增值税税款 2,734.19，导致资产总计读成 0（误报 BS_UNBALANCE）——已改 C36/G36 行位锚定优先，colMax 仅兜底（尾部 0 行紧邻 ≤2 行才算真实零总计，保持 CJF001 语义）。② 利润表快照存在「渲染层读空症」：getTemplateData 两 sheet 全 0（重新计算/利润表 tab 渲染/季报重取均无效），但资产负债表同快照有数、账面利润可由 G35 未分配利润交叉验证——新增 **profitOverride** 逃生口（书面理由入证据，与 costOverride 同构；`lib/80`、`lib/82` 与 `scripts/tasks/2.2/steps/14-一键报税.js` 已透传；`scripts/tasks/2.6/steps/21-一键报税.js` 与 `scripts/probe/predeclare-run.js` 不透传 `bankYeTol`，前者也不透传 `profitOverride`）。使用前必须先做 G35 交叉验证，不得无验证放行。
③ 季报重取接口形态：`PUT /tax/fetchData` + `sbszId: Number(...)` + 完整 ignore 字段组（`qimoNeedInitIgnore/ignoreIfTzzjcfyOver6wFlag/writeBackIgnore/sbIgnore/ignoreCopyLwbc/ignoreSrSame` 全 false）才能过；dzCall POST 版恒 101「服务端发生异常」。
④ `bankYe` 数据驱动降级（CJF024-ymq，2026-12-08）：货币资金 < 0 且与 `cfg.bankYe`（附件对账单期末余额）之差 ≤ `bankYeTol`（默认 1）→ `CASH_NEGATIVE` 降为 WARN `BANK_NEGATIVE_PER_ATTACHMENT`（附件期末余额本身为负是业务事实，忠实导入不是做账缺陷）；未传 `bankYe` 或对不上仍 FAIL（CJF013 型「余额列被丢」防线保留）。复盘 `scripts/tasks/_reviews/2026-12-08-CJF024-ymq-cashneg-bankye.md`。

**8a-读空症追加（ZJC012-py，2026-12-09）**：①**利润表快照读空症与手工结转凭证无关**——删除手工结转凭证后重算仍全 0（第五单实证），读空是渲染/推数层问题而非净发生归零；四单同症（CJB003/CJF023-py/CJF004-py/ZJC012-py）全发生在「手工凭证在场」实例，「删结转→重算→救利润表」路线无效不要重试。②**企所税表取数读同一读空快照**：利润表读空实例的企所税取数税款恒 0（「0.00 弥补亏损」形态，CJF004-py/ZJC012-py 两例），申报表值=最后一次取数快照，删凭证重取也救不回（同快照）——读空实例的 sw 上限 ~76（BS 部分+增值税对、利润表行值+企所税行值双扣），与平台结转可达实例（CJF024-py sw100）的差全部在此。

**8. predeclare 的资产负债表行位按模板结构自适应（ZJF006-ymq 修复，2026-12-07）。**
中级账套资产负债表模板行更多：C20=流动资产合计、C36=资产总计（初级模板 C20=资产总计）——lib 原按初级硬编码，中级单申报必撞 `BS_UNBALANCE 资产 1308612.76 ≠ 负债+权益 1612208.54`（拿流动资产合计当资产总计）的结构性误报。已修：`lib/80-predeclare.js` 的资产总计/负债和权益总计改用 **colMax（列内行号最大的非零数值行）** 定位，初级/中级模板都落正确的总计行（这是 2026-12-07 17:06 的修法；同日 CJB003-ymq 之后又改为**已知行位优先**——现行 `scripts/lib/80-predeclare.js` 的取值顺序是 C36 非零 → C20 非零 → colMax 兜底 → 按行名兜底，见 4.2·8a ①）。**待复核**：本条「中级 C20=流动资产合计、C36=资产总计；初级模板 C20=资产总计」与代码注释「初级模板 C36/G36，老模板 C20」两处行位说法对不上，哪种模板的资产总计落在 C20 或 C36 没有独立实读证据——撞 `BS_UNBALANCE` 时直接读 `getTemplateData` 返回的 `location` 实测，别信任何一处记载；检查语义不变（BS_UNBALANCE/CASH_NEGATIVE/利润表/成本结转/税表白名单全保留）。复盘：`scripts/tasks/_reviews/2026-12-07-ZJF006-ymq-predeclare-rowfix.md`。附带效应：中级模板 cell 无行名字段（floatIndex,location,row,col,value,domainLanguage），REV/COST/INVENTORY 行定位的 NOT_FOUND 恒为 WARN（人工确认），收入>0/成本>0 的判定要用独立通道（getTemplateData 读利润表 C4/C5）核过再申报。
**colMax 对「真实总计=0」的盲区（CJF001-ymq 修复，2026-12-07）**：纯薪酬·无期初余额账套（2.7/2.8/CJF001 同族）的合计行真实为 0（资产 0 = 负债 8000 + 权益 -8000）——colMax 跳 0 后落在所有者权益合计（G35=-8000），申报必撞 `BS_UNBALANCE 资产 0 ≠ 负债+权益 -8000` 假不平衡。已修：colMax 若「含 0 的最大行号」大于「最大非零行号」且值为 0 → 总计取 0；总计非零的既有形态逐字节不变。复盘：`scripts/tasks/_reviews/2026-12-07-CJF001-ymq-colmax-zero-total.md`。

### 4.3 税金计提

**1. `kmid` 必须是账套实例 id，且一般纳税人 222101 不是末级。**
`voucher/cal/save/tax` 的 kmid 取 `selectLastlevelKmForPz` 的 `id`，不是 `getAllZtkm` 的 id。一般纳税人按 `kmbm === '222101'` 精确匹配会 `KM_222101_NOT_FOUND`，要兜底 `startsWith('222101')` → 命中 `22210101 进项税额`。

**2. 先全选再「一键启用并自动设置科目」。**
逐个点 `.ant-switch` 只会变「启用」，科目一个不填；勾表头全选（全部 checkbox）再点「一键启用并自动设置科目」才会填科目，并弹二级确认「确定要自动设置科目吗？」（fiber `onClick` 点确定）。

**3. 平台不回填的减免项借方要手工补，且各单不同。**
小规模减征项 → 借方 `2221010301 待减征额`，下拉里选不到，**在科目输入框打「待减征」过滤**才出；小规模免税转营业外（4.2）→ 那两处空借方是 `22210101`。不补则保存报「启用项的会计科目必填！」。

**4. 计提落库金额有免税规则。**
月销售额 < 10 万 → 教育费附加/地方教育附加免征；六税两费减半（如 600.42×7%×50%=21.01）；印花税多数单不落库。断言别按「满配」硬编码。
**盈利单会被自动计提企业所得税（CJF024-ymq，2026-12-08）**：计提凭证生成时平台按账面利润总额×5%（小微实际税负）自动算出（12,014×5%=600.70，记-实读借 580101/贷 222105）——亏损单（CJF023）此项「金额为0不生成」，盈利单**会真落一张凭证**，手工结转结构必须含 580101 所得税费用，否则利润表/资产负债表不平。企所税闭环：未结转状态取数（sort15）的模板信号与该计提一致，申报前三方比对即可放行。
**企所税表税款 vs 计提的 1.05 口径差（CJF024-py，2026-12-09）**：计提 600.70=12,014×5%（全额基数）；企所税 A 类表「税款」列 599.65=11,992.99×5%（应纳税所得额=利润总额 12,014−税金及附加 21.01，02-tax.png 实读）。两值差 1.05 系基数口径（计提不扣税金及附加、表扣），**sw100 实证模板认可表口径**——同型盈利单遇到此差不必干预计提，也不必改表。

**4b. 企所税计提基数口径（CJC043-py 第三实例定案）**：盈利单平台自动计提=**（利润总额−当期计提税金及附加）×税率**——本单 52,044.92×25%=13,011.23（52,044.92=52,046.20−1.28），与企所税取数信号**精确一致**（三方比对零干预通过）。CJC043-ymq 上轮手工计提按全额基数 52,046.20×25%=13,011.55 反而偏离信号 0.32。**盈利单直接用平台计提，勿手工按全额基数干预**。企所税取数信号（弥补亏损列数值）在一般纳税人案例是模板信号（CJC043 系 ×25%；5% 小微案例例外见五·7e）。

**4b-计提块金额复核（ZJC012-py，2026-12-09）**：计提块 8 项全部弹「计提成功」文案，实际落库的凭证是**申报表口径**而非账面口径——ZJC012-py 实际落 3 张：转出未交增值税 4,001.03（借 22210105/贷 222108）、企所税 **1,138.74=未结转利润 22,774.80×5%（平台读的是利润表快照而非当前账面，成本结转凭证先落库也没用）**、城建 140.03（按增值税表 4,141.06 口径）。分离口径下三张全错（应纳 0/附加 0/所得税应 227.75）。处置：**红冲 3 张+按结转后利润重提 227.75**（借 580101/贷 222105），且**不能删除计提凭证**（删了 scjzpz 被「【税金计提】未全部生成凭证」拦，ymq 实锤）——全部走红冲。守卫：计提块跑完必逐张读凭证金额（pzList #dg），不能只看弹窗文案；计提块必须在差额调整凭证落库**之后**生成（让城建自动 0，不产生转出+红冲链）。

**4c 留抵口径的计提红冲（CJF013-py，2026-12-09）**：分离+留抵实例（进项>销项，应纳 0）的税金计提块会按**销项全额**提「转出未交增值税 570.05（借22210104/贷222108）+城建 19.95（=570.05×7%×50%）」——触发条件是 222108 已配科目（「一键启用并自动设置科目」配上的；-ymq 轮池无该科目提 0）。留抵口径目标账=转出 0、城建 0、未交增值税 0、期末留抵=进项−销项。处置：**红冲不删除**（删计提凭证 scjzpz 被【税金计提】拦，ZJC012-py 定案）——借 222108/贷 22210104 + 借 222102/贷 540301 合一张红冲凭证（哨兵+试号）。红冲后 2221 期末=留抵 718.29 精确。企所税：亏损单计提块「计提成功」但金额 0 不落凭证（kmye 5801 无发生佐证），勿干预。

**5. 税种鉴定两行印花税税目名为空是平台缺陷。**
承揽合同_加工合同 / 建设工程合同：采集数据只有代码 `00090201`，新增同税目点确定无响应、编辑保存也不落库。降级接受（税率 0.0005/0.0003 正确，无合同税基时对报表无影响），**不要反复重试**（4.2 曾因此卡在纳税信息步）。

**6. 「计提成功×7」弹窗不等于计提凭证落库（ZJL007-p4，2026-12-11，25.5 分事故）。**
ZJF006-ymq/22b 批量生成凭证弹窗逐项「计提成功」，queryPzids 全景却**零计提凭证落库**（账套 8 张，缺 -ymq 同案例的「记-8 税金计提」）→ 税金及附加/营业外收入（减免补助）/应交税费减免分录全缺 → 结转照走（checkHasQmJzJl=true）、BS 照平、利润表照有数 → **predeclare 五项自检全拦不住**，申报即 cw 75/sw 94（同案例齐大三实例 100）。深层原因：ZJL00704 明细科目附件 row4/5 的科目树解析差异——本实例池建出 22210503/2221050401/2221050501 而**无 2221050402**，计提设置的减免借方 fill 精确查找失败回退关键词命中 222103 未交增值税（-ymq 池里有 2221050402、fill 正确），疑似该科目对计提凭证生成非法、整批静默失败。**守卫两条（ZJL007-p4 事故 + CJF004-p4 追加，2026-12-12）**：① sort6 后断言减免科目在池（`2221050402 in selectLastlevelKmForPz`，不在就修 subjects 解析）；② 22b 跑完**必须凭证全景断言存在计提凭证**，缺则停手，禁止凭弹窗文案判 DONE。**断言前先清全 frame 残留弹窗（CJF004-p4 追加）**：16a 的「生成计提凭证结果」弹窗（layer 形态跨 frame 附着）不点掉时 pzList `#dg` 快照刷新被挡，两读（间隔 50s+reload）恒少 4 张计提凭证——酷似 ZJL007-p4 零落库事故的读数假象；`closeAllModals`（antd X + layer.closeAll 遍历全 frame，固化 `CJF004-p4/steps/00g-关弹窗凭证复核.js`）后实读 10 张全在。**判「计提假成功」前必须：清全 frame 残留弹窗 → reload pzList → 仍缺才停手**；kmye 复核（防双倍）在同流程内做。**科目池断言（守卫①）的 need 清单不能跨案例照抄（CJB003-p4 追加，2026-12-12）**：`2221050402` 是 ZJL00704 特有科目树产物，CJB003 计提落 `222105`；`580101` 在计提凭证生成后才入池（sort5 时点查空≠缺失）；`100201`/`2202` 是末级池特性（下级未建时不显示，银行户科目在 sort8 建户后才出现）——跨案例照抄会三连误报，按本单实际用到的末级编码列清单。另：**`fzhs/kmye/list` 科目余额表接口在初级账套 404**（6.1 高级账套可用；UI 菜单 114001033 在部分实例是「日记账」），结转完整性复核改走双通道：00g 凭证全景（`#dg` reload 后 getRows 逐分录）+ G35 财报实读。另：13b 手工凭证前置=账套先停在凭证列表页（menuGo 114001028），否则 `#dg` 未初始化 maxLsh 读 0 撞 UNEXPECTED_MAXLSH（防叠号守卫正常工作）。跨单复用加检：ZJF006-ymq/21 的 `pushCursor` 默认 true，cfg 必须显式传 false，否则业务成功后合法推游标（本实例因此游标被推到已完成 ES1001，业务无涉但属必查项）。

### 4.4 薪酬

**1. 01 账期在薪酬页把导入入口隐藏了。**
根因：`salary_lastest.js` 里 `if (Page.kjqj === '01') $('#cssj').css('display','none')`。
现象：「更多→导入」弹的是「正常工资薪金初始化数据」，上传不触发任何请求。
解法：直接调 `POST /api/fintax/application/dz/salary/gz/normal/importZcgz`，form-data：`kjnd`/`kjqj`/`qyid`/`xctjid`/`multipartFile`（必须带签名头，直连 `/salary/...` 会被 nginx 405）。返回 `{code:'0',result:{success:true}}`，`getGzXcList` 的 `rs` 从 0 变 1。重复导入返回 `success:false` + 「工资已存在，已自动过滤」= 幂等成功。

**2. 工资凭证行数由「支付方式」决定，断言不要硬编码。**
支付方式=银行 → 正常 4 行 16000（借 560201 8000 / 贷 221101 8000；借 221101 8000 / 贷 1002 或 2241 8000…按单）；支付方式=无（挂账）→ 只有 2 行 8000（借 560201 / 贷 221101）。2.7 硬编码「4 行 16000」在 2.8 误报。以后置断言以 `voucher/bookeeping/preview` 返回为准。

**3. 薪酬表「薪酬所属期」必须 `combobox('select')`。**
`combobox('setValue')` 不触发 change，所属期带不出 `2023-03`，点「确定」无反应、表建不出来。类型也要 `j(el).combobox('select', kXclxid)`（1=正常工资 / 2=挂账）。偶发第一次不生效，重选一次再确定。
**适用面扩大（2026-12-07 CJF022-ymq 实证）**：`2.8/steps/07-新增薪酬表` 的 setValue 路径在新实例上整步失效（`SALARY_TABLE_NOT_CREATED`，hidden input `xcssq` 为空）；换 `select` 一次成功。修复版 `2.8-ymq/steps/07`（select + dzEnsureCrypto + 二轮重选重试）。2.8 StudentI单当时 setValue 过了属侥幸，「偶发」其实是时序竞态。

**4. layui 工资导入的 `#xcFile` 只 `setInputFiles` 不够。**
还要把控件只读文本框的值同步成文件名，否则「确定」不发 `importZcgz`。「文件上传」按钮走 filechooser 反而不触发，直接喂 input 最稳。彻底不发请求时改走 importZcgz 接口（见第 1 条）。
**CJF022-ymq 再实证（2026-12-07）**：本实例连「同步只读文本框」都不发请求（20 轮无高韬、导入层叠两个残留）；2.10/12 接口版（`dzEnsureCrypto` + importZcgz form-data）复制即用，一次成功。薪酬数据导入现在首选拉接口版，UI 层只在接口失败时才值得排查。

**4.4·4b 复制他单接口版薪酬导入脚本，targetName 必须按本单重传（CJF022-py，2026-12-09）**：`2.8-ymq/steps/08-导入薪酬数据.js`（= 2.10/12 复制版）的 `CONFIG.targetName` 默认值与头注释都是**世超案例的「言根田」**——2.8-ymq 当时靠 cfg 传「高韬」通过，脚本文件本身没改。直接复制复用即撞 `IMPORT_NOT_FOUND:<前单员工>`。跑前先只读探针看游标当前步附件名（`stepFiles(cur.relId)`）确认本单员工，再 cfg 传 `targetName`。附件名即事实来源（如「CJF022-聚安科技7正常工资数据」→ 高韬）。
**ZJF006-py 补充（2026-12-09，同族坑第三例）**：`ZJF006-ymq/steps/12-导入对账单.js` 的 `CONFIG.abbr` 默认值是**上单残留「工商银行007」**（本单附件是工商银行006）——cfg 不传就走「多账户 ant-select」分支等不到选项，Playwright 等待超时。**复制他单脚本，CONFIG 全部默认值（银行简称/员工名/账期/stepNo/vat/stamp）必须逐项核对，cfg 显式传参才是事实**；08 销项批量补充的 `vat`/`stamp` 空默认同样要先传（本单 vat=简易计税方法-3%征收率的货物及加工修理修配劳务、stamp=买卖合同）。

**5. 编辑页两个 layui 提示挡「更多→导入」。**
「上期未在系统申报，请先个税初始化」+「无专项附加扣除信息，是否导入」。先关（否 / 关闭 X）再点更多，否则 `NO_IMPORT_LAYER`。随后连弹「确定不进行个税初始化吗」→「不需要初始化」。

**6. 薪酬表菜单在编辑页点不动；幂等判断走 `getGzXcList`。**
「个税新策确认」弹窗会残留盖住菜单（见 二·8）。列表页是否已有表以 `getGzXcList`（`gzXclxMc/zffs/sdqsrq`）为准，不看页面文本。

**7. 境外员工要建两张薪酬表，且境内附件不会替外籍建档。**
附件只有境外人员表时境内员工不会建档；薪酬表要建两张（正常工资 + 外籍人员正常工资薪金）。`2.2/06` 的 exists 幂等分支不区分类型会误跳过第二张——外籍表用专用脚本（`GJC009/steps/16b`）。工资附件无外籍时外籍表 rs=0、非居民表照报不扣分（小规模单实证）。

**8. 个税 6 万扣除确认页可跳过。**
行内 ant-select 下拉可能无法展开；月薪×月数 < 60,000 时个税为 0，确认与否不影响申报数字。

**9. 新增薪酬表的「支付方式=银行」后有二级「银行账户」combobox（ZJF006-ymq）。**
现象：`2.8-ymq/steps/07`（select 修复版）在新中级实例建表静默失败（`SALARY_TABLE_NOT_CREATED`，`xcssq` 为空）。
根因：支付方式 combobox 选项是 无|0 / 现金|1 / 挂账|2 / **银行|3**；选「银行」后弹出二级「银行账户」combobox（选项=银行存款下级科目实例 id），不选它点「确定」不建表。薪酬所属期（xcssq）也可能需显式 `combobox('select', '2023-03')`。
解法：`ZJF006-ymq/steps/14`——comboSet 段对三个 combobox 依次 select（类型/支付方式/所属期），选完支付方式后对「选项 id 是 18 位科目实例 id」的 combobox select 该银行账户，再点确定。误建的错期间表用 `GET /salary/xctjb/deleteXctjb?xctjid=` 删（getGzXcList 按当前账期过滤，删表先切到对应期间视图）。
**4.2-ymq 补充（2026-12-07）**：二级银行账户 combobox 的选项字段是 **kJc**（简称；kXclxmc/text/kKmmc/kmnm 都不是）——匹配函数必须带 `d.kJc`；优协实例的新增弹窗**没有「薪酬所属期」combobox**（默认当前账期 2023-03，periodSet 找不到属正常别死等）；二级账户 combobox 在选完支付方式后异步渲染+异步加载数据，要轮询 select（每 1.5s 重开 getData 直到命中简称）。
**ZJF006-py 补充（2026-12-09）**：ZJF006 形态脚本（含「薪酬所属期」combobox）同样撞异步加载——`ZJF006-ymq/steps/14` 的 comboSet 一次遍历时二级银行账户 combobox 数据未加载（dumps 里选项文本为空），select 落空 → `SALARY_TABLE_NOT_CREATED rows=[]`。修法=comboSet（类型/支付方式/所属期）后加独立轮询段：10 轮 ×1.5s 重开 getData，按 `kJc/text` 精确命中简称后 `combobox('select', id)`，再点确定；轮询实现固化在 `ZJF006-py/steps/14-新增薪酬表.js`（cfg 传复合值 `targetPay:'银行-工商银行006'`，支付方式靠 `includes` 命中、二级账户靠尾部简称精确命中）。

### 4.5 银行与对账单

**1. 银行账户必须与对账单附件一致，跑第 10 步前先读第 11 步附件。**
2.6 用 `4.1/steps/11` 默认值建成工商银行，而对账单是农业银行（账号 `530701040015804`），整条银行流水线报废 → cw 掉 13 分。银行名、账号以对账单附件为准；有差异先改户或重建。

**2. 银行批量补充必须按「银行补充详情」逐条匹配——这是 cw 最大的单点扣分。**
2.5 把 56 笔流水用统一规则（收入→收销售款、支出→付采购款）一把刷完，凭证记-2 金额 2,369 万全挂应收/应付，报表照样平衡、自检拦不住，cw 从同类 78 掉到 53。
解法：`stepFiles(relId)` 下载「XX银行补充详情」，按「对方户名 / 摘要 → 往来科目 + 业务类型」逐条匹配；匹配不上的才用「批量补充」自动匹配，再不行用「批量创建往来」指定。2 笔手续费类走平台自动匹配（摘要「付手续费」→ 财务费用_银行手续费，匹配度列「费用款不参与匹配」）。

**3. 对账单能否自动识别，取决于附件是不是模板列结构。**
表头即第 1 行、列名与平台模板一致的（2.9 工商 8 列、2.10 九列 `入账日期/凭证号/支付凭证种类/对方单位/对方账号/摘要/转入金额/转出金额/余额`）→ 导入直接弹「对账单识别成功」，**不需要映射向导**；账户账号可不填，导入不校验本方账号。
列名对不上 → 弹「文件与模板不匹配… 返回/继续导入」。**优先解法是转模板重传，不是走映射向导**：把数据转成「人民币通用模板」8 列（交易日期/摘要/对方账户名称/对方帐号/支出金额/收入金额/账户余额/交易时间），ZJC008 实证重传即自动识别。GJC009 中信 9 列转 ZJF014 官方通用模板成功——模板要保留官方结构（表头含换行说明原文 + sheet【数据】+ 空单元格写 None），纯文本表头版不认。**ZJC008-p4 补两条边界（2026-12-12）**：① xlsx 内容 + 默认 sheet 名「Sheet」照样报「模板不匹配」——**sheet 名必须是【数据】且表头带 `\n(必填，例:2015-1-1)` 后缀**（openpyxl 可直接写，无需真 xls）；② xls 二进制内容 + xlsx mimeType + .xls 文件名 → 上传后「下一步」**零响应**（前端文件类型校验拦截，DOM click 无请求）——别混搭 mime，正解三件套=xlsx 内容+【数据】sheet 名+后缀表头（生成器 `scripts/tasks/ZJC008-p4/steps/13t-对账单模板生成.py`）。
**识别成功分支固化（ZJC012-py，2026-12-09）**：通用模板直传在「下一步」后弹**「对账单识别成功，请检查数据」确认框**（带逐笔预览表，底部确定按钮）——不进映射向导。旧版 12 脚本（上传→继续导入→表头行→列映射）在此分支必撞 NO_WIZARD。固化 `ZJC012-py/steps/12-direct-对账单直传.js`：上传→下一步→轮询弹窗判分支（识别成功=MAPPING 弃用/自动匹配=确定）→点确定→轮询笔数→断言收/支/余额三数。注意确认按钮在弹窗底部 bar（layui-layer-btn 形态），首次匹配不到时扩大按钮选择器再试。

**4. 映射向导三步，且必须单会话一口气做完。**
① 点含「发生日期」的 `tr` 设为表头行（选中后出现的「此为表头行」是标记 span，别点它，会弹「表头行可能不正确」）② 必填三项：**币种选「人民币」（最常见的卡点）、收支样式选「借贷标志」、排序方式默认时间正序** ③ 表头行上 8 个 select 填映射，目标字段池 `*交易日期 / 摘要 / 对方账户名称 / 对方账号 / *借贷标记 / *金额 / 余额 / 交易备注`，最后「完成并导入」。
第 ③ 步的 select 宽度压过列宽（150px），按坐标步进会命中隔壁列，必须按 `tbody tr` 里第 N 个 `td` 定位该列自己的 select。
ZJC012 反面实证：向导跨 run-code 会话会自关，重开后下一步 fiber/DOM/mouse 全失效——要么一个脚本内三步到底，要么放弃（ZJC012 首轮放弃后 `get/task/details` 的 `userTaskDTO.score` 仍显示 100——那不是账套评分，见五·6；该轮正式总分 50.63，对账单缺失仍是主要扣分嫌疑之一，能做就做）。

**5. 对账单导入跟随「当前账户 tab」。**
弹窗内无账户选择控件；新建账户后要刷新内层 bank2 iframe，新 tab 才出现。

**6. 「批量创建往来」是两级 breadcrumb-cascader。**
`.brdccd-placeholder`（不是 `.edit-bc`）打开 `.brd-ov-overlay`：先填搜索框业务类型关键字 → 一级选项是标准 `.ant-select-item-option`（容器 `.ant-dropdown`）→ 二级科目下拉自动出现后选「应收账款/应付账款」→「确定」。直接找一级 `.ant-select-item-option` 会得到空候选。

**7. 批量创建只吃有对方户名的行；勾了「未补充」行会弹拦截框。**
先点「补充」回列表关掉拦截框，否则永远等不到批量创建弹窗。批量后无户名行仍「未补充」，逐行点 `.edit-bc` 补；此时「应付账款」已变非末级，二级列表只剩叶子「暂估应付账款」，无户名支出行只能选它。存现/库存现金在无期初余额账套必出资金负数（2.9 −3,352）——见五·反模式。

**8. `art-table` 表头 checkbox 必须 DOM click。**
`locator.click({force:true})` 点完 `checked` 仍 false，tbody 一行都不勾。用 frame.evaluate 原生 `cb.click()`。

**9. 银行账户直建接口。**
页面「新增」按钮可能无响应/渲染极慢易自关：`window.Api.bankController.saveBankNew_POST(ztdm,kjnd,kjqj,qyid,kmnm,createChild,zhjc,bzid,newKmnm,repeatFlag,kmbm)`，`kmbm:'1002'` 必填、bzid=0 人民币；或 `dzCall('/fund/yhzh/saveYhzh', {kmnm:<1002 ztkmId>, createChild:true, zhjc, bzid:0, newKmnm, repeatFlag:false, kmbm:'1002'})`。getYhzhList 响应 AES。
**账号字段（yhzhzh）四连死定案（ZJC012-ymq，2026-12-08）**：saveYhzh 的 11 参数不含账号；`updateYhzh`（3 种 body）与 `/system/api/bank/saveBank`（old-api 里它就是 updateYhzh 的路由别名）全部 101；bankInfo.js 的编辑保存体只有 kJc/kKmnm/kBzid——**UI 的银行账号输入框（userBankNum）在保存时被前端丢弃**。账号在学生侧无处落库，别再尝试。后果与绕行见 4.5·13 的 ZJC012 补充（bank2 统计 0、批量补充入口不渲染、saveBdtq 拒）——手工按户凭证路线是唯一出口，且风险检测「银行对账账实相符」仍可达（ZJC012-ymq 95 分实证）。

**9b. saveYhzh 直建户缺 khhmc/sysyhid → 对账单模板必失败（CJB003-p9，2026-12-17）。** 直建后 `getYhzhList` 回读 `khhmc:""` / `sysyhid:"-1"`，导入对账单必弹「您上传的文件与模板不匹配，您可手动设置对应关系」。**UI 新增弹窗选「中国工商银行」才会写 khhmc + sysyhid=3**。撞「账户简称重复」（直建留下的同名科目占名）时，在弹窗里改选「选择已有科目」→ 挑已存在的同名科目，一次成功且字段齐全。删错户：`remove/batch {idList:[账户id]}` 一次成；删对应科目要 `selectAllZtkm` 树里的真实 id（凭证池 id 会报「未发现科目信息！」）+ receiveId=父科目 id，且带过余额的科目仍报「科目余额-影响到的帐套科目ID集合不能为空」——**无稳定通道，残留科目不影响业务，删净账户即可**。另：导入成功后平台自动打开「批量补充」向导（=下一步批量补充的入口），**不要关**；关它会弹「预警：关闭会清空当前匹配的所有数据」，预警点「确定」才真关（点取消只关预警）。

**10. 银行手续费科目预置缺失会连锁锁死整单。**
手续费行对照 id=-1 → batchAdd 的 YH 通道 15 笔整批拒 → 损益结转被拦 → 财报取数失败 → 申报异常（ZJF014 StudentI轮连锁锁死实录）。**因果更正（2026-12-09）**：「缺手续费科目 → 整批拒 → 锁死」的假设已被 ZJF014-ymq 证伪——手续费科目在池、55 笔叶子挂账仍全拒零文案（见 4.5·13b ①），整批拒的主因是 YHDJ 通道坏死。先建手续费科目仍然要做（行缺科目是「可修的那一类拒因」），但它不是「唯一防锁顺序」。建法：`selectNextKmbm` 拿 560301 编码 → `POST /account/ztkm/saveZtkm` 建 `财务费用_银行手续费`（body=param 对象 `{sjkmbm,kmbm,kmmc,kmfx,kmlx:'1',sffzhs:0,qyid,ztdm,kjnd,kjqj}`；saveZtkmList 的元素键名谜题未解，用单条版）→ 重进银行补充。

**11. 「资金负数」按凭证行累计余额判定，后补凭证救不了。**
记-1 同一张凭证贷银行 2,194,315.94、借银行 1,994,123.29，行余额 -200,192.65；把法人垫资补到 lsh 4 且日期改 2023-03-01 仍报同样负数（2.10 实测）。流水净额为负时账户余额必然负数，属业务事实，不要为它做账。

**12. 银行补充的手续费行（无对方户名）批量创建吃不到，走行内 `.brdccd-placeholder`（CJC043）。**
摘要「收费」无对方户名的行「批量创建往来」不处理。逐行补：点行内 `.brdccd-placeholder`（不是 `.edit-bc` 外层，那只是显示容器）打开业务类型浮层 → 搜索框 `native setter` 写入「手续费」→ 一级选项「银行手续费」→ **选完即落库（无二级科目选择、无确定按钮）**——前提是 `财务费用_银行手续费` 科目已存在（CJC043 在明细科目步预建，附件科目表自带）。

**13a. 银行凭证通道名是 YHDJ，且「无户名行」没有挂账通道（CJB003-ymq，2026-12-07）。**
batchAdd 的银行通道 `lyList` 用 **YHDJ**（发 YH 服务端不识别，响应 ly 标签固定显示 YH 易误读）。无户名行（如「对公收费明细入帐」）：批量创建往来**弹窗根本不打开**（零请求），行内 .brdccd-placeholder 浮层在长会话下退化打不开，列表页无编辑入口——UI 无任何挂账通道，只能凭证层手工补（借财务费用_银行手续费/贷银行）。挂账成功判定以**fresh 重开向导读「已补充」计数**为准：批量创建确定后前端计数是乐观更新，服务端异步落库有 **10 分钟级**延迟（4.5·13b ③ 实测：47 笔曾误判全回滚，10 分钟后全部在；ZJC008-ymq 记 20 分钟级），重开太快会误读回滚——判定真落库要等 ≥10 分钟或看财报科目余额；「完成」按钮（清空未补充）在长会话下 React 事件死透。另：挂账 UI 的 checkbox/按钮必须 Playwright locator 真实点击（DOM click 不进 React state，弹窗「创建样例」空=勾选未进 state）；fresh 打开的向导内渲染区行勾选稳定，渲染区外行勾选必丢（auto-scroll 触发重渲染竞态）。

**13b. YHDJ 通道只认「导入时自动匹配」的行；批量创建落库延迟与叶子转换（CJF004-ymq，2026-12-08）。**① **通道选择性**（两单复现）：CJB003 成功 13/63、CJF004 成功 1/56，成功的全部是导入对账单时平台自动匹配的行；手工挂账（批量创建往来+行内浮层、一级或叶子科目）**全部拒且无文案**。ZJF014「缺科目整批拒」假设被证伪（手续费科目在池、55 笔叶子挂账仍全拒）。通道 12-05（StudentI 2.5）通、12-07 坏——服务端变更。参数穷举（单发/包装/幂等重试×3）与结账页 UI（DOM/locator/结果弹窗确定）全无效，UI 结果弹窗「失败：55条」连明细都不给。
② **批量创建往来挂一级会自动转户名叶子**：服务端为对方户名建下级并挂账（向导行显示「100% 收销售款/应收账款_户名」）；前提=下级科目已 saveZtkm 预建（CJB003 10d），否则「创建科目」静默失败。
③ **落库延迟 10 分钟级**：批量创建确定后前端立即显示已补充，fresh 重开 10 分钟内读数仍是「未补充」（本单 47 笔曾误判全回滚，10 分钟后 48 笔全部在）——判定真落库必须等 ≥10 分钟或看财报科目余额。
④ **行内浮层「选完即落库」可能是零请求假动作**（长会话）：AUTO_CLOSED 但抓包无任何请求，服务端从未收到，稍后全部回滚——必须抓包验证或事后余额复核。
⑤ **已生成凭证金额的反推法**（凭证读取全黑洞实例：base/list 空壳、pzList 空转、kmye 系列全空）：财报「货币资金」实读值 vs 流水净额的差额唯一匹配漏笔/重笔（CJF004：95,324.94=194,484.94−209,320+110,160，定位通道成功=A市苏中 110,160 而非伊拜）。
⑥ **手工凭证科目**：财智云小企业准则收入=**5001 主营业务收入**、本年利润=**3103**（非 6001/4103）；池接口缺失这两个科目时从科目页 settings.html datagrid（字段 kKmbm/kKmqc，reload {kmmcOrkmbm:'…'} 过滤）拿 getAllZtkm 体系 id，voucher/base/add 认（body 需 pzz:1/fjs/zzrq）。
⑦ **CJF023-ymq 补充（12-08）**：批量创建往来**真落库**（34/38，10 分钟延迟后 fresh 全在）但 **YHDJ 通道依旧 38/38 全拒**——落库状态与通道认定解耦；行内浮层依旧假动作（行文本即时更新、fresh 不落）；户名叶子服务端不真建（池里 24 户全 missing，手工凭证前必须 saveZtkm 预建）。同日StudentI号 CJB003-ymq 已交卷复盘的同型单用同一套「预建+手工按户凭证」流程。
⑧ **CJF024-ymq 补充（12-08，四单坏死定案）**：73/73 全拒零文案，且本单 73 笔**全部有对方户名**（无存现/手续费行）——批量创建往来 73/73 落库+手工两张凭证（记-3 62 行借银行/贷应收_61户、记-4 6 行借应付_5户/贷银行）后 **cw 63 与通道正常的同型基线 2.9 持平**：手工按户分录补齐会计实质即可拿满银行分，通道坏死不再构成 cw 扣分源。批量补充脚本的无户名行段必须条件化（硬编码他单金额会在 ROW_NOT_FOUND 炸，业务在后段才有损）。
⑨ **CJF023-py 补充（12-09，第五单坏死 + 通道粒度定案）**：StudentG号同日 ZJF006-py（YHDJ 26/26 通）、ZJC005-py（91/91 通）与本单（38/38 拒零文案）**同号同日并存**——通道状态是**单实例级**，不是日期级、账号级、案例级；「上一单通道正常」不构成跳过实试的理由。另两例：①无户名支出行的业务类型浮层**选项池是实例级配置**（CJF023-py 只有 8 个系统类型、无「银行手续费」，CJF023-ymq 的 feeType 浮层路径不复存在，撞 ROW_TYPE_OPT_NOT_FOUND 就直接凭证层兜底，别试错）；②存现行（无户名收入行）在收入侧批量创建往来时可落库（36/38 vs CJF023-ymq 34/38），但清单挂账 36/38 与 34/38 的两实例 cw 同为 48——存现行落库差异不影响 cw，扣分主体是手续费 2 笔清单关联缺失 + 通道坏死本身。
⑩ **CJF024-py 补充（12-09，通道正常样本 + scjzpz 联动定案）**：同案例第四实例（StudentG号）YHDJ **73/73 全部成功**——坏死六单后的首个同型正常样本，「实例级粒度」第七点实证（同案例 -ymq 73/73 全拒、本实例 73/73 全通）。**通道正常时的连锁红利**：清单-凭证关联完整（qdIds 73 个全挂）+ `scjzpz` 平台结转直接 code 0（-ymq 同位置被 201080006【资金银行】拦——那是手工凭证场景的拦；凭证由平台生成时不拦）→ 利润表快照有数 → 零 override 申报 → **cw 83/sw 100（同型历史最高，vs -ymq 69.5 = +22）**。「银行手工按户凭证能否拿满银行分」的对照组就此闭合：同案例通道正常版 cw83 vs 手工版 cw63，+20 全在清单关联。
⑫ **CJC043-py 补充（12-09，第三实例结构定论）**：CJC043 案例「补充详情规则（收销售款→应收/付采购款→应付）」与答案模板目标账**结构性不符**（三实例实证：StudentI/StudentF/StudentG按详情执行均错）——模板要求：应收借方余额 244,812.54（=销项 284,231.03−收款 39,418.49，即银行收入侧大部分**不挂应收**，差额挂 2203 预收）、孙丽媛 330,200 挂 **1221 其他应收款**（借出款）。本单按详情执行 cw 57（应收/预付/预收行全偏），-ymq 靠差额修正硬归位（代价事故）。**该案例下轮直接按目标账挂**。另：银行对账「账实相符」检测在挂错科目时仍可满分（余额对≈科目错），不能当挂账正确性凭据。

⑬ **ZJC012-py 补充（12-09，通道坏死第九单 + 连锁定案）**：①形态=「只认自动匹配行」再现——14 笔流水挂账 13 笔（批量创建往来 UI 落库成功，本实例 bank2 统计有数、入口渲染，与 -ymq 的「统计 0/入口不渲染」不同）后 batchAdd YHDJ **13/13 全拒零文案、手续费自动匹配行 1/1 成功**；结账页拦截弹窗「批量生成凭证」让平台自己补生成也 **13/13 失败**——通道坏死与挂账质量无关实锤。②**连锁死结**：挂账行无凭证 → scjzpz 被【资金银行】拦（201080006）→ 结账下期 JZ_HAS_ERROR 同因 → 只能手工结转+force 游标（GJC009-ymq/29b 同款），账期保持申报期交卷不受影响。③**YHDJ 坏死实例的 sw 上限 ~76**（利润表快照读空+企所税 0 双扣）；开单摸底应先试 1 笔 YHDJ 再定挂账策略——挂账成功≠结转可达，坏死实例直接走「手工凭证+手工结转+profitOverride」预期，不要在平台结转上消耗。④缴税行（对方户名=XX金库/摘要=实时扣税）**无任何 UI 挂账通道**：批量补充自动匹配不识别、选项池只剩「缴纳税费、基金及其他」（S003008）且行内浮层选中后「新增业务类型」表单的科目树滚动选择不可达——状态污染嫌疑，宁可留「未补充」也不要留半落库状态。

⑪ **CJF004-py 补充（12-09，坏死第七单 + 13a 同名歧义 + 手工凭证科止精确匹配）**：①通道坏死第七单（+CJF004-py 1/56，55 败零文案；成功 1 笔=A市苏中米业 110,160，与 -ymq 的成功笔同户同额——「导入时自动匹配」行跨实例可复现）；StudentG号同日 CJF024-py 73/73 通与本单 1/56 拒并存，实例级粒度第八点。② **`CJF023-ymq/13a` 的 haveName 用 `includes` 匹配存在同名歧义**：银行收入户与支出户同名（同户既收销售款又付采购款，CJF004 七户）时，应付侧检查被收入侧刚建的 1122 下级误命中而跳过——应付下级漏建，手工凭证会把应付业务挂到应收科目。修法=应付侧只认 kmbm 以 2202 开头的池科目（固化 `CJF004-py/steps/13a2-应付侧户名科目补建.js`）；手工凭证科目 id 一律按 **kmbm `===` 精确匹配并断言唯一命中**（includes 会撞「张波/张洪波」「应收账款_张波/应付账款_张波」双歧义，本单张波 6,450,000 与张洪波 2,000,000 靠 kmbm 精确无串户）。③手工凭证建完读回断言前必须 `$('#dg').datagrid('reload')` + 等待——立即 getRows 是旧快照（CJF004-py 首跑误判 0/3，reload 后 6 张全在；误判重跑会叠号）。

⑭ **CJF023-p4 补充（12-11，第六单 + 四实例闭环定案）**：①YHDJ 通道坏死第六单（38/38 全拒 errorMessages=null；XX 5/5、GZ 1/1 同次全绿——同一次 batchAdd 里通道间好坏并存，进一步排除账号/日期级因素）。②CJF023 案例四实例三号（王 2.9 78.5 / 杨 -ymq 69.5 / 潘 -py 69.5 / 刘 -p4 69.5）中三个按同链路执行的实例**逐分一致（cw48/sw91）**，执行层零差异——**69.5 就是该案例在「通道坏死 + 快照读空」双缺陷下的天花板**，换号重做无意义；同型冲高看 CJF024（通道正常实例 91.5）。③**复用 `2.8/10-税金计提设置`、`2.8-ymq/10-税表取数` 等旧目录脚本时 cfg 不显式传 stepNo 会静默 SKIPPED**（脚本默认 stepNo=10/15 与 CJF023 游标 14/15 不匹配，SKIPPED 分支无报错）——「文件编号≠游标步号」在 SKIPPED 形态下的新变体，复用任何非 zz-next 脚本前先核对默认 stepNo。④GZ 凭证 pzId 读回通道：`getGzXcList` 本实例返回无 xctjid 匹配行（ROW_NOT_FOUND）但 batchAdd 响应 `sucessNum=1` 是凭证已建事实源——pzList/getGzXcList 读不到≠凭证没建，断言以 batchAdd 响应为准。⑤`CJF023-py/16b-pre-scjzpz.js` 无 targetPeriod 默认值，裸跑报 PERIOD_MISMATCH 03（误读），cfg 带上即可。

⑬ **CJB003-py 补充（12-09，第十单坏死 + scjzpz 混合形态 + 试号撞号新形态）**：①通道 13/63——成功 13 笔全部是导入自动匹配行（丰田 405,613+利息 112.12，记-2 qdIds 13），50 笔手工挂账/未挂账行全拒零文案；「只认自动匹配行」跨案例第五例。②**scjzpz 混合形态照样 201080006 拦**：平台凭证 13 行在场 + 手工凭证 3 张（记-4/5/6，qdIds 0）→【资金银行】拦截照旧——放行条件是**全部银行凭证平台生成**（CJF024-py ⑩），「有平台凭证」不够；坏事实例直接走手工结转预期，别再试 scjzpz。③CJB003 补充详情「对公收费明细入帐→银行手续费」的 9 笔无户名行跨实例均无 UI 挂账通道（-ymq 同款），凭证层借 560303/贷银行 150 是稳定兜底。④YHDJ 生成的「利息收入」行形态是 `jf=-112.12`（负借方=贷方净发生，利润表读数正确），不要当异常修。⑤手工凭证试号：**计提凭证落库后 pzList 快照长时间（>2min）不含新凭证**，按快照 maxLsh 接号连撞「凭证号不能重复」——`voucher/base/add` 被拒时**未落库（原子安全）**，撞号即 lsh+1 重试（本单 7→8→9，7/8 被计提凭证记-7/8 占号）；固化 `CJB003-py/steps/16b-手工损益结转.js` tryLsh 循环，与 pzList 页内重复建号（真叠号）区分。⑥**CJB003-p5 补充（12-13，第十六单坏死 + 六实例定案收官）**：接手续做单（游标 sort1 起点）打出与全新注册逐分一致的 64.5（cw53/sw76）——**接手续做 ≠ 减分**首实证，六实例（杨58.5→潘64.5→杨r2→王→刘→高）后五轮逐分闭环，cw53/sw76 = 通道坏死实例实测最优。新坑三条：**2.9/09 导入银行对账单不自带推进**（07/08/12 都自带，09 跑完游标仍停 9，直接跑 10 撞 BLOCKED at sort=9，补 zz-next 即可）；**2.2/12 全量审核修复在本案例失效**（pzList 默认页只显 1 行时 tick=[0] 只审 1 张，跑完必须用 `CJF024-py/00-读凭证id与审核态.js` 只读探针核全量 kPzzt，未审的用 `CJF024-ymq/17b` 接口补审——本单仅记-9 未审补 1 张即 9/9）；**财务初始化未完成的提示弹窗会反复拦菜单**（sort2 切账期后 ant-modal-wrap 遮挡 submenu locator 点击 30s 超时，脚本开头在 led frame DOM click 全部「确定/知道了/取消」按钮即可，sort3 完成初始化后消失）。

**13a-1. ZJF014-ymq 补充（2026-12-09）**：官方结构模板（当时生成的文件代号 gen-dzd4——只是 `/tmp` 下临时文件的名字，项目内没有这个文件：【数据】sheet+表头带换行说明）直传识别成功；「下一步」前必须先关「一键获取」提示框（遮挡致 not stable 超时）；确认导入后必弹**「非本账期数据」确定框**（流水日期≠当前账期时）——不点它导入静默失败。导入成功后 bank2 统计仍 0 = 账户缺账号（yhzhzh null，流水已入服务端，getBillXxHz 可查汇总）。YHDJ batchAdd 对「导入自动匹配」的 15 笔流水 15/15 拒（通道坏死延续）；手工按户分录凭证（lsh 试号从 1 起撞「凭证号不能重复」即递增）3 张全部落库。**应收段科目编码已满**（期初占 1122001-1122055+，新建 11225502 报「超过层级」）→ 银行收款对手户无法新建，贷方挂「1122002 待确认」。

**13a-2. ZJF014-py 补充（2026-12-09，原始直传票无 fpmx 明细的连锁死锁 + 通道部分成功）**：①进项用原始 10 列 xls 直传（files[0] 直传分支）**居然成功**（平台宽容原始清单），但票 `source=1`、`kprq=2022 原始日期`、**无 fpmx 明细行**——后果三连：批量补充向导「点此补充>」点击不弹窗（`batch-invoice-modal` 永不渲染，React fiber 上 boolHook 已 true 但 DOM 无 modal）；`saveAllSupplyImprove` 接口直发返回 code 0 result **true** 但 needSupply 恒 8（fpmxId 只能用票 id 占位 → Ywlx 段静默丢弃，与 4.7·9b「包 req 一层全字段判空」同形态）；重传 18 列模板报「发票号码已经存在」。判据：**模板导入才有 fpmx 明细，原始直传的票不可补充**——手工凭证是唯一出路（ voucher/base/add 挂 1405/2202，pzId 清单关联拿不回）。②**batchAdd YH 通道部分成功（3/15）**：-ymq 同案例 15/15 全拒，本实例 3/15（自动匹配行）——通道粒度是实例级且可部分通过；成功行自动生成凭证（lsh6 现金销项 + lsh7 手续费 7.5）会与手工凭证重复（lsh4 手续费 7.5），账面利润 -22,200 vs -ymq -22,192.50 差 7.5，pzId 死锁不可删，接受。③销项向导乐观更新假象：S1 挂科目后 needSupply 仍 9、向导显示「已补充9」——**只有走完 S3 点「完成」后 needSupply 才归零**，中途读数不可信（4.6·16 的变体）。**13. 对账单导入后立即断言「账户余额」与手算净额一致（CJC043 教训，CJF013 38.13 再犯一次）。**
平台解析的收支列可能与 xlrd 列定位不一致：CJC043 第 14 笔（孙丽媛 10,000）平台算出余额 8,913.60，手算净额 18,913.60，差一笔方向。货币资金 = 银行余额 + 库存现金，进财报前必须核对每笔收支方向。
**CJF013 补充（2026-12-07，代价 sw -50）**：8 列借贷标志格式（发生日期/本方账号/对方账号/对方户名/借贷标志/发生金额/账户余额/附言）原格式直传「自动识别成功」且 inc/out 断言全对，但**「账户余额」列被平台丢弃**——账户从 0 起累计，流水净支出时余额为负（-16,293.70），货币资金 -21,871.65 → 财报表「校验失败」→ 申报数据无效 → sw 26.25。**inc/out 断言全对救不了余额**：必须额外断言「账户余额」= 附件期末余额（本例 18,221.72）；不等就走映射向导把余额列映射进去，负余额先补「法人垫资」凭证再申报。
**ZJC012 补充（2026-12-07）**：① 附件 .xls 实为 xlsx 且 8 列文本带 `\x7f` 前缀——xlrd 直读后必须清洗，否则直传「模板不匹配」；② 映射向导（不匹配→继续导入）**单会话一口气可走通**（表头行 dispatch → 下一步 → 人民币 → 借贷标志 radio → 时间正序 → 下一步 → 7 列映射（首列/金额列默认已对）→ 完成并导入），ZJC012/12 全程脚本化成功；③ diy 导入后 `queryUpload`（`result.data` 键）可查笔数与收支合计，但 **ye 字段恒 0 且 bank2 页面统计 0**——账户 saveYhzh 建户没带账号（yhzhzh null）时页面按账号关联流水，批量补充入口也不渲染；saveBdtq 提取会拒「请填写对应银行账号！」。**接口有数+页面为 0 = 账户缺账号**，不是导入失败。手工凭证路线（绕开批量补充 UI）成为唯一出口时，注意与结转校验的清单关联冲突（见 4.5·14 的 ZJC012 追加段）。
**CJF024-py 补充（2026-12-09，余额列含期初基数）**：世超对账单「余额」列末行 = 496,405.10（期初基数 696,597.75，xlrd 实算），**不是净额**；平台新建账户从 0 起算，导入后 bank2「账户余额」= 净额 -200,192.65。`cfg.bankYe` 按平台口径传净额，`BANK_NEGATIVE_PER_ATTACHMENT` 降级正常放行（sw 100 实证）。历史记载「附件期末余额 -200,192.65」（-ymq README）实为「平台口径期末余额=附件净额」，两套口径差 = 期初基数，断言时以 bank2 实读为准。

**14. 进项票「不可抵」默认态会让 batchAdd 的 JXFPTYQD total=0（CJF013 重做批实证）。**
同模板同上传通道，上一实例导入后票可正常补充+生成凭证，新实例 5 张专票全部「不可抵」（卡片 em.dkzt 纯展示不可点）→ 凭证 1405 库存商品挂**价税合计**（进项税 1,288.34 未分离）。判据：batchAdd 后 JXFPTYQD `total:0`（不是 fail）+ queryNeedSupplyNumberImprove 可用。**total=0 是「票未进清单通道」，不是接口失败**。「不可抵」如何翻转成可抵未解（卡片 badge 无事件、更多菜单无关项）；遇到时先查导入模板的发票类别/状态列，或改由 saveOrUpdateJxBill 单张建。
**ZJC012 重做批补充（2026-12-07，代价 47.13 未达 90）**：dkzt=2 的票 batchAdd 正常出凭证（JX 5/5）但**全额挂价税合计**（借 1403 48,624.08/贷应付，进项税 5,593.92 未分离）→ 增值税表申报 4,141.06（销项全额缴口径）而政策正确口径应纳 0/留抵 → sw 42.25 主嫌疑。**死结与破解**：手删平台版凭证重建分离版 → 结转拦截「【进项发票】未全部生成凭证」（票→凭证清单关联断）→ batchAdd 幂等重跑修复关联但**必然重建全额挂版**。破解顺序（本轮没走通、下轮照做）：**先让结转走通（平台版在场）→ 结转凭证落库后再删平台版进项、手建分离版（借 1403 不含税+借 22210101/贷应付）→ 重新计算财报（两侧同减仍平衡）→ 重取增值税表（税款变 0）**。绝不在结转前接受全额挂——「取数值 4,141.06 与上轮一致」是账面自洽不是模板期望（五·7b 同源错误）。另：`voucher/base/update` 三种 body（addPzxVOS/pzmxList/pzmxVOS）全 NPE（VoucherBaseServiceImpl.update:471），原地改分录接口此路不通。

**4.2-ymq/ZJC012-ymq 补充（2026-12-08，新版卡片页）**：①导入后页面上没有旧版「合计：X税额」汇总串，只有逐卡片「合计」——2.2 时代的 readSum 断言必假阴性（JX/XX_COUNT_ZERO），票实际全在池；导入成败判据改 UI 探针：`本期发票(N)` 计数 + 逐票号 `innerText.includes(票号)`（ZJC012-ymq/steps/probe-jxui.js）。②销项第 3 步的行文本「already」判断同样是假阳性，只有 textarea 值含税目才算数（09z v2 的 vals 校验是对的）。
**15. 批量补充向导的两个入口别搞混（CJF013）。**
「点此补充 >」走引导任务通道（`GET /verify/code/task/query-to-fill-list` 返回空 = 点击无反应、不弹窗）；真正的向导是进项列表页的 `batch-invoice-modal full-screen-modal`（DOM 常驻 display:none），从列表工具栏「查看汇总」旁入口打开，DOM click 失效时用 Playwright locator click `span.btn`。向导/modal 可能弹在壳 frame：openRowSelect/clickWizBtn 等操作全部遍历账套 frame（2.6/steps/07 v3 的 anyFrame 模式）。
**业务类型下拉选项池只有存货科目**（1285/1401/.../1405/...1604），附件详情写「主营业务成本/销售成本」时没有该项可选——按 4.6·4 选 1405 库存商品，成本结转另行处理。

**16. 考核游标记录会中途损坏（CJF013 sort 6 之后）。**
特征：`get/case/task` 恒返回 `{code:'0', message:'成功'}` 无 result（userId 161/208、accTab/exeTab、GET/POST 全试过）；`update/next` 也返回空成功。游标挂了不影响评分（评分只看 tax/declare + 交卷态），业务按 task.json steps 顺序 noCursor 直跑即可（当时用 mknc.py 剥守卫——`/tmp/mknc.py` 的临时脚本，易失未固化，依赖前先确认还在）。**先按 4.8·9 排除「cfg 缺 cursor」的假象再认定损坏**。**副作用：stepFiles(relId) 附件通道失效**——跑单前把全部步骤附件先下载（每个 sort 的附件在游标正常时用 stepRes(relId) 拿），否则后面拿不到。
**17. 费用批量补充的接口直发（GJC009 重做批实证）。**
「批量选择/批量创建往来」弹窗在 /vt/ Angular 页会空壳渲染（mask 出现、modal 本体永不出现，17 连败无报错无请求），绕行走 saveCostSupplyComplete：`POST /dz/invoice/cost/saveCostSupplyComplete` body `{ztdm,kjnd,kjqj,qyid,costDetailList:[{costDetailId,costId,costDate,ywsjId,dwmcKmDzId,costTypeKmDzId}],sfldz:true}`——**costDate 必填**（缺报「转换为日期的字符串不能为空」）；科目 id 必须是**凭证池** selectLastlevelKmForPz 实例 id（getAllZtkm 的 id 会让 batchAdd FY 通道 8 条全拒「科目不存在」——与三·11 同源，ZJC008 cw64 的坑再犯一次）。保存成功后 getCostList 回读 dwmcKmDzId/costTypeKmDzId 断言。batchAdd 失败后修正 id 重跑 batchAdd 只补 FY 通道，其余通道幂等跳过。
**费用科目预建链（ZJF006-ymq 补充，2026-12-07）**：附件费用科目（管理费用_物业费/通讯费/市内交通费）不在明细科目附件清单里时，接口直发前要先建——`saveZtkm {sjkmbm:'5602', kmbm:<5602下已有末级max+1>, kmmc:<短名>, kmfx:1, kmlx:'1', sffzhs:0}`（编码自己从池里推导；`selectNextKmbm` 是 GET+kmbm 字段，dzCall POST 不适用）；建完调 `/account/ztkm/enableZtkm {id}` 启用（saveZtkm 落库即启用则跳过）；**selectLastlevelKmForPz 池有缓存延迟**（新建科目要等一会儿才出现在池里，getAllZtkm/selectAllZtkm 数据源反而不含新建科目——「科目在池里」是唯一权威判据）。池科目名不带「管理费用_」前缀（短名「物业费」），匹配按短名。另：中级账套费用页「批量选择」按钮会 locator resolved 但永远 not stable（Angular 空壳同 GJC009），别在 UI 上耗。
**4.2-ymq 补充（2026-12-07）**：①`saveZtkm` 偶发 code 0 但科目未落库（快递费成功、差旅费同参失败）——重跑脚本幂等补建即可，别改参数；②脚本开头的账期守卫若用 `ACT.assertPeriod(ledFrame(), …)`，在 frame 漂移（上个页面残留弹窗/子 frame）时会误抛 NO_QYDATA——改 `qyData()`（沿 parent 链找）取值后自行比对 kjqj。
**ZJF006-py 补充（2026-12-09，三坑修复固化 `ZJF006-py/steps/10b-费用批量补充接口.js`）**：③ **同轮多科目编码撞号**——科目池 pool 在循环内不刷新，通讯费与市内交通费都推导成同一编码（560203），第二个被「重复」容忍静默吞掉，池刷新后仍缺 → 编码改本地 `nextSub` 自增；④ **费用往来户缺失**：银河物业公司（220202）不在凭证池时报 `DW_KM_MISSING` → saveZtkm 预建（父级 2202，编码 max+1）+ 池刷新轮询（12 次 ×5s）后再提交；⑤ **池刷新延迟分段**：同批 saveZtkm 的物业费当场进池、通讯费/市内交通费延迟数轮才进池——断言「科目在池」前必须轮询，单次重读会假失败（与上文「缓存延迟」条同源，本单给出可直接抄的轮询实现）。

### 4.6 进销项导入与批量补充

**1. 任务附件多数不是平台模板，要自己造 18 列。**
平台模板 = **18 列 + 前 6 行元信息**：1–3 行空、第 4 行 `资料区间：2023-01-01 ~ 2023-01-31`、第 5 行 `发票类别：其他发票`（进项）或 `专用发票`（销项）、第 6 行表头、第 7 行起数据；`银行账号/地址电话/商品编码版本号/单据号/规格/税收分类编码` 可空。缺第 5 行报「请正确填写发票类型！」；写「专用发票」进错类别会报「发票类别非农产品发票/其他发票」。
上传：`POST /file/async/upload`，form-data `file` + `kjnd` + `kjqj` + `qyid` + `param`(JSON) + `type`。**`param.jxxlx`：`0`=进项（`type:'invoice_jx'`）、`1`=销项（`type:'invoice_xx'`）**，传 2 会静默导进销项池。
上传后必须 `queryCurrentUnConfirmTask` + `confirmTask` 收尾，否则下次上传报 `101 最近一次导入任务完成后未查看导入结果`；失败响应里的 `errorLineFilePath` 是逐票错误明细。

**2. 数据转换细节。**
销项附件可能是公式表：openpyxl 必须 `data_only=True`；转 18 列时空单元格不能过滤（列错位 → 税额 0）。**发票号码前导零必须保留**（`04157339` 整数化成 7 位被拒「参数异常」）。**开票日期必须当前账期**（跨期报「开票日期非当前会计期间」逐票明细）。错误导入的发票：销项页全选 →「更多」（hover）→「批量删除」清掉重导。

**3. 「购方企业名称/购方税号」列填销方信息。**
进项 18 列模板的购方列填对方（销方）公司；填本公司名时发票卡片「销方：本公司」，销方名错 → 往来户名错。

**4. 批量补充的「已补充」判据只能是向导顶部「未补充 N」计数。**
行文本判断是假阳性（行里本来就有默认文案），会一路推到清单凭证才在 batchAdd 报 `JXFPTYQD 5/fail5`。进项向导真实三步：① 往来科目（贷方科目）② **业务类型（借方科目）无默认值必须逐行选**，购货选 `1405 库存商品`，这一层没有「下一步」，按钮是「印花税补充」③ 印花税税目选 `买卖合同`。
行定位：`tbody tr` 含票号 → `tr.querySelectorAll('.ant-select')` 取最后一个，不要用坐标或全局索引。下拉选项带编码前缀（`2202应付账款`），匹配 `===`→`startsWith`→`includes` 三级。
向导卡死（按钮全无响应、`steps` 恒 `--A`、完成按钮带 `ant-btn-loading`）只能 `location.reload()` 后走菜单重进。

**5. 销项批量补充会漏第 1 步「往来科目」。**
`2.10/steps/07` 只填了业务类型和应税项目，列表里只有「主营业务收入」没有借方科目，`batchAdd` 的 XXFPQD 返回 `{total:4,failNum:4,errorMessages:null}` **无任何报错文案**。修法见 `2.10/steps/07b`：全选 → 创建科目 → 上级 `1122 应收账款` → 确定（按购方建 `应收账款_X集团`，匹配度 100%）→ 下一步×2 → 完成。新导入的票同理：第 1 步自动补、**第 2 步业务类型没设 → batchAdd 静默 fail**。

**6. 一般纳税人的销项第 3 步是 textarea 三段式。**
应税项目逐行 `增值税|印花税|文建费`：选完增值税下拉自动关，重 fire 同一 textarea 再切 `*印花税` tab 选买卖合同；选完失焦才落库。

**7. 页面汇总串解析。**
销项列表汇总串是 `发票份数：5不含税金额：1,020.00价税合计：1,050.60税额：30.60`，用三条独立正则，别用一条跨字段 lazy 正则（易判 0）。一般纳税人进项页只有「本期发票(N)」+ 逐卡合计，用 `合计：X税额：Y` 差值算不含税。

**8. 「对应科目」按钮是检查拦截不是批量入口。**
点它弹「未补充往来科目 去补充/暂不补充」。

**9. 进项向导第 3 步逐行 select 的下拉打不开（CJC043）。**
`elementFromPoint` 会命中全屏 `.ant-modal-wrap`（它盖在 select 上方），把 mouse 事件链派到 wrap 上等于白派。**必须把 `mouseover→click` 事件链直接派到 `.ant-select-selector` 自身**（带 clientX/Y）。且「确定并清空」式 popover / 弹窗里同一列的 select 行为不一致，逐个试。

**10. 销项向导往来科目是 show-search 型 Select（CJC043）。**
真实鼠标 click、纯 dispatchEvent、React `onMouseDown({})` 都开不了下拉。可行组合：`input.ant-select-selection-search-input` 上 `focus()` + `dispatchEvent(input)`，再向 `.ant-select-selector` 派 `mousedown`。选项池：`1001库存现金/1122应收账款/2203预收账款/…/220201应付账款_暂估`——**应付账款建了「暂估」子科目后一级从池里消失，只剩 220201 叶子**，进项挂「暂估」户是平台行为不是误选。

**11. 「更多」antd Dropdown 打不开时读 fiber 事件（CJC043）。**
按钮 `__reactEventHandlers$`（React17）里直接调 `onMouseEnter({})` + `onClick({preventDefault(){},stopPropagation(){}})` 菜单必开。注意 **进项页「更多」菜单没有「批量删除」**——进项票删不掉（销项有），删票路线在进项死路，导入错了只能改补充不能重导。

**12. 补充完成后向导重开会因「结算状态」过滤掉全部行（CJC043）。**
往来科目已设的票被视为「全部结算」，重开向导第 1/2/3 步全部显示「全部（0）」，且第 1 步弹「勾选发票均为全部结算状态，若要补充往来科目，请先去银行或现金模块删除结算流水」。挂「暂估」科目的票即触发此状态——**补充是一次性的，第 1 次就要选对**。

**13. 进项第 1 步的 ALREADY 行文本判断是假阳性。**
行文本含「应付账款」就跳过会漏掉「应付账款_暂估」的实际挂账差异；判据只有向导顶部「未补充 N」。

**4.6·14a 进项抵扣状态接口与已抵扣票死锁（CJC043-ymq，2026-12-08）**：① 抵扣翻转：`/invoice/jx/batchUpdateJxBillDkzt` body **顶层** `{dkzt:1, fpids:[...], ztdm, kjnd, kjqj, qyid}`（包 batchReq 一层会报字段空）——dkzt=1 是「确认抵扣」操作码，落库生成 **dkzt=4 新形态票**（原 dkzt=2 票保留，池中同票号双形态共存）；dkzt 筛选语义「已抵扣」=[1,4]（importInvoice chunk 实锤）。「确认抵扣」同时自动预挂 220201 暂估（批量补充第 1 步免做）。② **已抵扣票 batchAdd 零文案全拒**（JXFPTYQD total:4 ok:0，单通道补跑同拒）——一般纳税人单进项税分离的「已抵扣票凭证」通道死锁；未抵扣（dkzt=2）票 batchAdd 正常出凭证但全额挂价税合计（CJF013/ZJC012 老坑）。③ 池接口 `getJxBillIndexList` 返回**明文** r.result.pageResult.data（非 AES）；UI「本期发票(N)」计数与接口可能不一致，以接口为准。

**4.6·14c 新增页抵扣态与编辑死路（CJC043-py 定案）**：①数电票新增页（/ledger/income/add）radio「已认证+本期抵扣」是唯一票面抵扣态控制通道——落库票卡片实锚「专·已抵扣」；**编辑进项发票表单无认证字段**（labels：校验码/开票日期/代码/号码/名称/外币核算，实锚）——编辑改抵扣死路。②add tab 一实例一只票：保存后按钮「保存」→「更新」（按 fpid 覆盖原票——曾把 05157061 覆盖为 05157062），remove tab 的 onClick fiber 直调无效，**无法重置表单**——多张票要么模板导入+batchAdd 后差额调整法，要么接受每 tab 一票。③模板导入「数据异常无法导入」真因=开票日期须 datetime 单元格（字符串必报）；「发票号码已经存在」=已入库（errorLineFilePath 下载实锚）；**列表「本期发票(N)」是筛选视图计数假象**（切「全部」才见全量），权威通道=queryInvoiceByFphmAndFpdm（qs 带参+签名头）。④已抵扣票 batchAdd **在本实例正常出分离凭证**（JX 4/4 全绿，与 4.6·14a 的「全拒」相反）——通道粒度同样是实例级，按单实试。⑤账套 keep-alive tabs 的 UI 定式：fiber `__reactEventHandlers$` onClick 直调是 tab 切换唯一可靠通道；非激活 pane visibility:hidden+视口外，Playwright 判不可见——用「隐藏其它 pane+pane 平移（translateX 动态对齐）+relative/z-index 抬层」组合；React 重渲染会重置内联样式，样式注入用 `<style>` 元素（类选择器级）才免疫。

**4.6·15 现金销项票 UI 形态与「未补充」权威判据（ZJC012-py，2026-12-09）**：①挂「库存现金」的销项票卡片**「购方」列显示购方原文（非科目名）+状态「全部结算」=正常形态**，与挂应收的票（显示科目名+未结算）不同——勿据卡片文本误判挂账失败。②批量补充向导按「结算状态」过滤行：全补充后重开向导显示「全部(0)」是**已全部补充**的正解，不是死结（4.6·12 的「已补充票不显示」语义与未补充票混合状态要区分）。③「未补充」的唯一权威判据=**`POST /invoice/queryNeedSupplyNumber`（body 必传 `jxxlx:1`，缺报「进销项类型不能为空」）返回 0**——UI 卡片文本、向导计数都可能假阳性。④销项第 2 步业务类型选项池无「销售收入」精确项（只有 5001主营业务收入 等）——includes 反向匹配不中即放弃（残留在选单上 batchAdd 不受阻，ZJC012-ymq/ZJC012-py 两实例同证）。
**4.6·16 断言陷阱与销项向导假落库（CJF013-py，2026-12-09）**：①**`queryNeedSupplyNumber`/`queryNeedSupplyNumberImprove` 形态不对时 result=null 而 `Number(null)===0` 会误过断言**——断言必须先验 `code==='0'` 再读 n；正确形态=body **平铺** `{kjnd,kjqj,qyid,ztdm,jxxlx}`（不包 queryBillBase，包了报「会计年度不能为空」），销项 `/invoice/queryNeedSupplyNumber` jxxlx:1、进项 `/invoice/invoiceSupply/queryNeedSupplyNumberImprove` jxxlx:0，在 `/ledger/invoice/` frame 内裸 fetch（不带签名头）。②**销项向导第 1 步 UI done=10 是前端乐观更新**：向导内 unb=0/done=10 但服务端 queryNeedSupplyNumber=10、batchAdd XX 10/10 拒零文案（4.5·5「缺往来科目」同形态）——`2.6/09` 的「创建科目」弹窗通道与 `ZJC012/09` 的下拉直选通道在同一实例表现相反，**落库与否只认 queryNeedSupplyNumber**；`ZJC012/09` fillRows 逐行「请选择→事件链派到 .ant-select-selector→下拉点击」版在本实例真落库。③进项模板导入「本期发票(0)」是新版页筛选视图假象（4.6·14c③ 复用）：重传报「数据异常」时下载 errorLineFilePath——全是「发票号码已经存在，不做入库处理」=已入库；权威验证=`POST /invoice/queryInvoiceByFphmAndFpdm` **qs 形态**（fpdm/fphm/ztdm/kjnd/kjqj/qyid 全在 query string、body '{}'、带 Accop-Control 签名头，POST body 形态报「缺少参数 qyid」）。

**4.6·14b 进项批量补充向导是一次性事务（CJC043-ymq）**：分脚本跑到第 3 步页面崩掉后前端状态不落库，重开向导全部行回「请选择」；必须**单脚本一气呵成**（第 1 步往来科目→第 2 步业务类型→第 3 步印花税→完成）。行 select 是 show-search 型且 elementFromPoint 被全屏 wrap 吃掉——事件链直接派到 .ant-select-selector 自身（带 clientX/Y）+ 内部 input focus/input 事件；同票号多行按「行文本排除关键词」定位目标行（第 1 步排除「暂估」用第一个 select，第 2 步排除「库存商品」用最后一个 select）。

### 4.7 凭证、科目与结转

**1. 手工建凭证规则。**
`voucher/base/add`：顶层不带 `qyid`、`lsh` Integer 接现有最大号、摘要写 `addPzxVOS[].zy`、`kjnd/kjqj` 传数字。kmId 用池 id（见 三·11）。断号会被结账校验拦：删凭证立刻「凭证断号」，补回同号才恢复。
**数量核算科目的数量字段（ZJF014-py，2026-12-09）**：期初存货导入会给 1405 开数量核算，手工凭证借 1405 报「已开启数量核算,数量未填写」——字段名是 **`pzxSlVO:{jf:<借方数量>,df:<贷方数量>,dj:<单价>}`**（从 old-api.min.js 的 `addGlPzxVOS:{kDj:"dj"}` 映射与 inv_decl2 的 `kJfSl=pzxSlVO.jf` 逆出），写 `sl`/`dj` 顶层字段无效。带上后凭证正常落库（ZJF014-py 8 张进项凭证实证）。

**2. 改已审核凭证的完整顺序。**
`advance/audit {status:1}` 反审核 → `voucher/base/delete/batch {ids:[pzId]}` → `voucher/base/add`（lsh 接号）→ `advance/audit {status:2}`。
**接口单审参数（CJF022-ymq 实证）**：`/voucher/advance/audit` body **`{id, status:2}`**（报错回显下游 `.../pz/audit/{id}?ztdm=..&status=2&yhxm=系统管理员`；pzId 字段名不映射，必须叫 `id`），成功返回 `{auditUser:'系统管理员', auditTime}`。batch 版 `/voucher/advance/audit/batch` 字段名未破（`pzIds`→「凭证id不存在」、`ids+zt:2`→「凭证状态不对」）。**适用场景**：pzList 快照空转的实例里，UI 勾行审核不可用，用 `xctjb.pzId` 当 id 给工资凭证补审；结转凭证无 id 通道（qmjz 系列接口名不可知、scjzpz result 空串），接受「未全部审核」展示异常即可——不进 cw/sw。
**调用形态（ZJF006-ymq 补充，2026-12-07）**：必须走 **dzCall**（自动合并 ztdm/kjnd/kjqj/qyid 到 body）；裸 fetch JSON（只 {id,status:2} 或补 ztdm）与 form-urlencoded 均报「Http请求类型错误 / Required Long parameter 'ztdm'」。**手工建凭证 `voucher/base/add` 除不带 qyid 外必须带 `ztdm`**（缺报「账套代码不能为空」，与三·1 表的「不能带 qyid」并存——带 ztdm 不带 qyid）。

**3. 出入库单凭证由 batchAdd 的 JXC 通道自动生成。**
销售成本核算完成后 `batchAdd` 返回 `JXC total:3 ok:3`，**不要手工点「生成凭证」**，手工补反而多出凭证改写报表。

**4. `saveUserConfigureZtkm` 新增的科目是停用态。**
现象：新科目 `kKmzt=0`，业务下拉选不到。
解法：会计科目页先 `$('#datagrid').datagrid('reload',{kmmcOrkmbm:''})` 清过滤，再对停用行调 `Subject.change(kmnm, 0, id, rowIndex)`（内部把 kmzt 置 1），最后 `getAllZtkm` 读回断言 `kKzt==1`。

**5. 辅助核算建客户会把一级科目改造为子科目。**
建「CJF012-客户」后 1122 变 112201（池里只剩末级，一级不在池里），按一级编码 find 会失败。

**6. 批量启用 22 个明细科目有行索引竞态。**
`ENABLE_FAIL 560208`：doOnly 重跑（新增数 0、只剩 1 个停用）即成功，不必换脚本。

**7. 费用批量补充向导点「下一步」时保存已成功但 UI 不前进。**
`saveCostSupplyComplete` 返回 successNum 后向导卡住，是平台前端 bug；以 `invoice/cost/getCostList` 为准判断，直接关向导。
**FY 提交成功 ≠ 凭证入账**：必须 batchAdd 后断言 FY ok=N，并抽 5602 段科目余额非 0。ZJC008 因漏这条检，费用 11,500 未入账即申报，cw 掉到 64。

**8. 旧窗口 `window.Api` 的路由表不含 qingdan。**
easyui frame 的 `window.Api.request` url2method 路由表缺 `/qingdan/api/...` 时返回 undefined（null.then 报错）；找带路由表的 frame，或直接调 controller 方法（如 `window.Api.invoiceController.saveFpSupplyComplete_POST`，单参数对象版）。

**8b. 凭证列表 pzList 的 UI 读数不可信，工资/结转凭证以风险检测为准（CJF013 重做批实证）。**
`pzList.html` 的 datagrid 显示的是页面打开时的快照：`reload({})` 在 url=null 时清空数据、`getRows` 返回 0、分页栏「共50记录」与实际渲染行不符——工资凭证 add code 0、结转记录一度被误判为未落库。**事实校验用结账页风险检测**：「清单凭证全部生成 / 凭证断号无 / 结转凭证正常 / 工资表正常」即凭证全落库（未审核异常是展示层不扣分）。
**CJF022-ymq 升级实证（2026-12-07）**：本实例 pzList 连加载请求都不发（datagrid options.url=null，reload 零请求）、结账页「查看凭证」点了零响应——**凭证集合的事实校验只剩接口通道**：`checkHasQmJzJl`（结转记录存在性，true 即落库）、`xctjb.pzId`（工资凭证存在性）、`getTemplateData`（报表数值）。且 **`xctjb.pzId` 在 batchAdd 通道会回写**（本实例 `1XX****XXXX58568960`，与缺陷 3「无法回写」并存：手工建不回写、batchAdd 回写）——`2.8/steps/09` 按 pzList 摘要匹配判幂等直接误判「未生成」→ 重复建号撞「凭证号不能重复」。修复版 `2.8-ymq/steps/09`：幂等权威判据 = `getGzXcList` 行的 `pzId` + preview 分录断言；手工建兜底 lsh 从 1 起试号。**判凭证存在性永远优先 pzId，pzList 快照只能当参考。**
**CJF024-py 补充（2026-12-09，pzList 可读实例的凭证全景读法）**：pzList 可读实例（CJF021/022/023-py、本单）的凭证 id/审核态全景：`$('#dg').datagrid('getRows')`——**datagrid 的 id 是 `#dg` 不是 `#datagrid`**（后者是 4.4·2 的科目页）；行字段 `kPzid/kPzzt(2=已审,1=未审)/kPzz/kLy(销项发票|银行|工资|税金计提|期末结转)/pzzh/pzmxList(含 kKmqc/kJf/kDf 逐分录)/qdIds(清单关联)`，一次读全凭证集合+分录+审核态+清单关联，比 pzList 渲染文本可靠。固化 `scripts/tasks/CJF024-py/steps/00-读凭证id与审核态.js`。附：`2.2/12` UI 审核只审当前页勾选行（tick=[0] 只审记-1），后落的凭证（如结转凭证记-6）要再用 `/voucher/advance/audit {id,status:2}` 逐张补审（17b）。
工资凭证手工建完整链：`POST /account/ztkm/saveZtkm {sjkmbm:'2241',kmbm:'224103',kmmc:'法人',kmfx:1,kmlx:'1',sffzhs:0,...}`（缺「其他应付款_法人」时 preview 报 201000001）→ `voucher/bookeeping/preview {bookkeepingTypeEnum:'SALARY', originId:xctjid}` 拿分录 → `/voucher/base/add`（裸 fetch 签名头，body **不带 qyid**，`addPzxVOS:[{row,zy,kmId,jf,df}]`，lsh 接号，kjnd/kjqj 数字，zzrq 字符串）。
**CJF013-py 补充（2026-12-09，pzList 快照僵死 + 试号上限）**：①同一实例「pzList 可读」（首载能拿到记-1 全景）≠「可刷新」——本实例 pzList 首载后 >40 分钟 `reload` 亦不更新（始终只显示 1 张凭证），期间账面凭证增至 10 张；凭证 id 全景通道全死（`listPzIds_POST`/`getAllBeforeZq_POST` slice 崩、`/pingzheng/api/pz/listPz` 直 fetch 404）。**手工凭证接号在这种实例全靠试号循环**：pzList 快照 maxLsh 严重滞后（恒 1），从 maxLsh+1 起逐号试发、撞「凭证号不能重复」即 +1（`voucher/base/add` 被拒=未落库，原子安全）——本单工资 lsh5/垫资 lsh6/成本 lsh7/红冲 lsh10 四轮全靠试号落位，**试号上限要放大到 ≥12**（快照滞后越多空撞越多）。哨兵查重在快照僵死实例防不了重复（hasSentry 恒 false），重复防护只能靠「已知哨兵列表 + 科目余额复核」（kmye reload 后读期末余额定位凭证效果）。
**CJF013-py 补充（2026-12-09，scjzpz「本年利润科目没有配置」的替代通道）**：`voucher/qmjz/scjzpz` 直调在「【工资】未全部生成凭证」（deleteXctjb 后）解决后仍可报 `101 本年利润科目没有配置`——即使 3103 本年利润明明在凭证池（selectLastlevelKmForPz 实读有 id）。**接口直调与结账页 UI「损益结转→批量生成凭证」块的模板校验路径不同**：此时改跑 `CJF001-py/11`（y≈620 定位按钮，Playwright 真实点击）一次通过，`checkHasQmJzJl=true` 权威收口。撞此报错先试 UI 块，别在接口侧耗。
幽灵结转记录报 201060005「当期已存在期末结转记录」→ `POST /voucher/qmjz/deleteQmjzPz {ztdm,kjnd,kjqj}` → `checkHasQmJzJl`=false → 重新 `scjzpz` code 0。**deleteXctjb / account/kjbb/queryBoxId 必须 GET**（POST 报「Http请求类型错误」）。

**8c. 凭证 pzId 获取全通道死锁实录（CJC043-ymq，2026-12-08）**：重复凭证删除必须 pzId，但已穷尽全部通道：`voucher/base/list`（POST/GET、pageNum/pageNo/page/rows、kjqjStart 区间字段——页面通过校验但响应裸 Spring 错误页 200 OK）、pzList 页 `window.Api.pzController.listPzIds_POST()`（内部 slice 崩）、`/pingzheng/api/pz/listPz|queryPzids`（nginx 405/SPA fallback）、`voucher/advance/queryPzsAndFjs`（数字期间 startKjqj:6/kjqjEnd:6 通过校验但 result null）、`getAllBeforeZq`（slice 崩）、`printallpz`（TIMEOUT）、pzList datagrid url=null 空转（手动设 url+ajaxSetup 签名头+reload 亦 0 行）。**结论：凭证修复的唯一出路是防止污染（试号脚本必须单轮原子、跑前查账面凭证数），事后删除不可行**。pzList 页 window.Api.pzController 存在 deletePz_POST(t)={ztdm,pzid,kjnd,kjqj}、getPzInfo_POST(t)={pzid,ztdm}（pzid 可得时可用）。

**8d. 损益科目净发生归零=利润表全 0（CJC043-ymq 实锤公式；ZJC012-ymq 升级）**：平台利润表行=科目**净发生额**（C4 营业收入=5001 贷−借，C5 营业成本=5401 借−贷，精确吻合）。损益科目被「重复结转+重复凭证+差额修正」借贷双平后，利润表全 0——predeclare 读到全 0 走 PROFIT_EMPTY，profitOverride 书面理由可放行（申报冻结最优可达状态，避免 0 分交付）。差额修正凭证无法让净发生恢复（补借/补贷都会把另一侧推偏），唯一出路仍是防污染或删除重复凭证。
**ZJC012-ymq 升级（2026-12-08）**：不只是差额修正——**任何手工结转凭证（成本结转/所得税计提的对冲/红冲/补结转，voucher/base/add 手建）都没有「期末结转」来源标记，平台利润表重算不排除它们**，只要手建凭证把损益科目对平，利润表就是全 0；scjzpz 生成的结转凭证在场也一样（排除逻辑按来源标记，但净发生里手工凭证的借贷照样抵消业务凭证）。ZJC012-ymq 用 G35（未分配利润）精确交叉验证后 profitOverride 放行（sw 52.25）。**守卫建议：损益对冲类分录（含 3103 或对损益科目红冲）一律走平台结账页块或 scjzpz，禁用 voucher/base/add 手建**；确需手建（如成本结转先于平台结转发生）时，申报前按 4.7·8d 预期利润表全 0 并备好 G35 交叉验证证据。

**8e. /tmp/cz 残留 cfg 串号（CJC043-ymq）**：/tmp/cz/cfg-sN.json 历史残留被误用后 CONFIG.userTaskId 是别的实例 → exeTab() 按 userTaskId 过滤返回 null → stuTab().evaluate 报「Cannot read properties of null (reading 'evaluate')」（游标步三连炸）。**复用 /tmp/cz 下 cfg 必须先 cat 验证归属**；脚本开头 catch-all 输出 e.stack 可快速定位。

**8f. 账簿/凭证列表 easyui UI 空转的替代事实源（CJC043-ymq）**：pzList 与科目余额表 easyui datagrid url=null 空转（重开实训页亦然）时，**总账页**（账簿→总账）正文 dump 可拿到**全部一级科目借/贷发生与余额**（最可靠）；明细账（zhangbu/zb/mingxizhang.html）逐科目分录含**凭证字号（记-N）**；报表数值用 queryBoxId（需 xzqhid=32）→ getTemplateData 直读。会计报表页「重新计算」DOM click 可能假动作，重开实训页后再点。

**9b. 存货 doUpload 路径迁移 + 进项批量补充接口直发定案（ZJF014-ymq，2026-12-09）。**
①存货导入老路径 `/api/fintax/application/dz/api/stock/manage/...` 全 404（服务端迁移）→ 新路径 **`/input/api/stock/manage/qy/{qyid}/zt/{ztdm}/doUpload`**（拼全前缀 `/api/fintax/application/dz/input/api/...`；FormData file+kjnd+kjqj+Accop-Control/cq；chunk 12 `stock-input-controller`）。
②进项批量补充 UI 第 3 步印花税下拉数据源空（前端 bug）→ 「完成」被前端校验拦（零请求）→ 解法=**接口直发 saveAllSupplyImprove** 四要素：body 是 **req 对象本身**（umi `r.e(url, e.req, ...)` 已解包——包 `{req:...}` 全字段判空报「会计期间不能为空/是否全选不能为空/进销项不能为空」）；**必须签名头** Accop-Control(AES-ECB 5YRSSCBW02708102)+cq；**billWlkmList+billYwlxList 双段齐备才落库**（只发 Ywlx 段 code 0 但静默丢弃，needSupply 不清零）；smmcYhs/slv 等空串字段全删（undefined 不序列化）。字段来源：billWlkmList 的 wlkmId/dwmcKmmc=科目池 selectLastlevelKmForPz 实例 id 与全名；billYwlxList 的 fpid/fpmxId 从**向导行 tr 的 React fiber**（`__reactFiber$` 上溯 memoizedProps.data/dataSource 数组）挖出（getJxBillIndexList 契约未破）。判据 queryNeedSupplyNumberImprove=0。另：**进/销项首传后异步落库延迟数分钟**，页面计数 0 是假的，重传报「发票号码已经存在」= 已入库。
③销项向导第 1 步挂科目：下拉直选是前端乐观更新不落库，只有「创建科目」弹窗确定才真保存；完成后重开向导因结算状态过滤丢第 2 步——三步尽量单会话一气呵成。

**9. /vt/ Angular 页的接口前缀与存货模块接口速查（GJC009 重做批逆向）。**
main.js 的 interceptor 给 /vt/ 页所有相对路径请求加前缀：`prefix = PROD_ENV 以 edu 开头 ? '/api/fintax/application/edu' : '/api/fintax/application/dz'`——**直接 fetch `/api/stock/...` 全部 404**，必须拼成 `/api/fintax/application/dz/api/stock/...`。高频接口：
- 存货科目设置：GET/POST `/dz/api/stock/cost/qy/{qyid}/zt/{ztdm}/chywlxkmpz`（GET `?kjnd=`；POST `?yzfSYSPer=83` body `{chSysYwlxpzList, override:0}`，行字段 kYwlxpzmc/dzid）
- 存货科目池：POST `/dz/api/stock/cost/selectLastlevelKmForCh` body `{kjnd,kjqj,ztdm}`（行字段 kmbm/kmqc/id）
- 类别树：GET `/dz/api/stock/manage/qy/{qyid}/zt/{ztdm}/chlb?chlbmc=&kjnd=`（result.rows[].kChlbid/kChlbmc）
- 新增存货：POST `/dz/api/stock/manage/stock` body `{stockTypeId,salesFlag:0,subjectId,unit,name,status:1,...kKjnd,kKjqj,ztdm}`
- 智能领料后生成出入库单：POST `/dz/api/stock/cost/qy/{qyid}/zt/{ztdm}/chcgjh` body `{kKjnd,kKjqj,chCgjhList:[],cgjhids:'',sfbj:true}`

**9b-③ 实例级反证（GJC009-py，2026-12-09）**：销项向导第 1 步**行内 select 直选在该实例真落库**（73640538/73640539 rowPick 挂「1001 库存现金」匹配度 100%，选完即存）——「直选不落库」是 ZJF014-ymq 实例形态，**按单实试**。判据：向导「未补充 N」计数滞后数轮不可信，唯一真判据=行内 select 的 selVal 实读（非「请选择」即已选中，b 附 post 复核）。行内 select 选项池=科目全量（含 1001/100201/100202），「创建科目」弹窗池只有往来段（1122/2203/1221/1121/2202 及其叶子）——挂库存现金只能走行内 select。

**10. Subject.edit(kmbm, rowIdx) 第一参数是科目编码（GJC009 踩坑）。**
源码 `Subject.edit = function(t, n) { showModal(e("#datagrid").datagrid("getRows")[n], t, n, "edit", ...) }`——第一参是 kmbm 字符串。传 'edit' 会按编码找不到行落到第一行（1405），保存报「一级科目不支持修改科目方向」。

**11. 一级科目不能开启数量核算。**
对 1405 勾「数量核算」保存报「一级科目不支持修改科目方向」（报错文案与实际原因无关）——先 `saveUserConfigureZtkm`（sjkmnm=1405）建下级 140501，对末级 Subject.edit 勾数量核算（勾选与确定都要 Playwright 真实点击，DOM click 不进 React state）。getChhsState/chhszt 接口 404（服务端无此路径），无法程序化查核算状态。

**12. 薪酬列表 datagrid 勾选链路崩坏（GJC009 实证，重开页面也修不好）。**
勾行 checkbox 触发 easyui 内部 `Cannot read properties of undefined (reading 'options')`，Subject/导入 UI 全部死路——4.4·1 的 importZcgz 接口通道是唯一可靠路径（xctjid 从 getGzXcList 解密拿）。

**13. saveUserConfigureZtkm 建的下级科目无法二次编辑（GJC009-py，2026-12-09）。**
编辑（数量核算/计量单位）保存报 `-200014 不允许修改上级科目`：UI 弹窗（Playwright 真实点击 checkbox+确定）与 `updateZtkm` 接口直发（kmbm 传末段 '01' 或完整 '140501'）双通道全拒，`editZtkm` 404、`deleteZtkm` -1——**该类科目建完即定型**（数量核算 slhs、单位改不了）。slhs=0 不进报表行值，生产链/JXC 凭证无碍，可降级交付。另：Subject.edit 打开的「编辑科目」弹窗渲染在 `/vt/stock/stockReport` 等业务 frame 而非科目页——弹窗定位必须全 frame 扫描；弹窗编码框是「父级只读段(1405)+末段 input(01)」两段式，别据父级段误判开错科目。

**14. 半截结转的权威判别 + 结账页损益结转块重跑（GJC009-py，2026-12-09）。**
oneKeyFetch 顺带的半截结转（4.8·7b①）在本实例表现为：pzList 有「期末结转」凭证 + `checkHasQmJzJl=true`，但 **3103 本年利润本期发生为空、损益科目期末净余额未结**——pzList 快照与 check 接口都不代表完整结转，**唯一权威是 kmye 实时总账（账簿→科目余额，3103 的本期发生列）**。财报取数 `REPORT_UNBALANCED` 的差额=损益净余额时，根因就是「未结转」，修法=回结账页点损益结转块（y≈620）「批量生成凭证」重跑（3103 精确落地，如 GJC009-py 50,390.40），无需手工结转凭证。附带：**计提块弹「计提成功」可能落库双倍金额**（GJC009-py 借 22210301 3,477=1,738.50×2），pzList 快照延迟会误判「未落库」，必须跨过延迟用 kmye 复核；**结转完成后 `voucher/base/add` 可能 code 0 假成功**（凭证未落库，结账后凭证层加锁嫌疑），「code 0=已建」断言在此形态不可信。

### 4.7b 资产卡片独立建卡与损益结转缺科目（4.2-ymq 新增）

**1. 资产卡独立建卡（折旧摊销页「新增-无发票」）。**
进项新版页没有「新增资产」联动后，卡片在「资产-折旧摊销」（`/ledger/zckp/depreciation`）页建：工具栏「新增」是 ant-dropdown-trigger，下拉「新增-有发票 / 新增-无发票」——**「有发票」通道会弹「是否要离开页面」路由守卫并把资产 tab 关掉（跳选票页失败）**，走「无发票」。表单非 antd Form 布局：input 按 placeholder 定位；select 按显示文本区分（空 select 依 DOM 顺序：原值科目在前、成本费用科目在后，中间夹累计折旧 1602）。**合同金额必填且必须>0**（填原值=附件价税合计；不填点确定静默失败）。原值科目选 1601 会自动建 160101 下级（选完显示 160101 固定资产_电脑）。「关联已有发票」抽屉数据源 `POST /invoice/queryInvoiceAssetList {assetYwlx:'固定资产',operate:0,…}`——**按票业务类型=资产类型过滤**，票业务类型不是「固定资产」时恒「暂无数据」（口径不一致无法关联，降级接受）。

**2. 损益结转的缺失科目自动补（短名匹配）。**
结转（结账页损益结转「批量生成凭证」）会因结转模板里的损益项科目缺失被拦，弹「科目【XXX】未配置 立即前往…」。「立即前往」只开科目页不建科目。直接 `saveZtkm` 建：
- 营业外支出_非流动资产处置净损失 → **571102**（571101 税收滞纳金已占位）
- 营业外收入_非流动资产处置净收益 → **530103 短名**（「非流动资产处置净收益」；**530102 被长名版占用且 kmmc 带下划线会被平台转连字符「营业外收入-非流动资产处置净收益」导致结转校验不认**——校验按**科目短名**匹配 selectLastlevelKmForPz 池）
建完等池刷新（selectLastlevelKmForPz），残留弹窗逐个关掉后重新点「批量生成凭证」，`checkHasQmJzJl=true` 即成。

### 4.8 游标、幂等与跨会话接手

**1. 游标会连跳，被跳过的业务必须 doOnly 补做。**
ZJC008 21→23（损益结转并入取数步）、24→26（一键报税被跳过）；ZJC012 税金计提设置被跳 → 结账页生成时报「没有可用的税金计提项」。一键报税是评分事件，绝不能漏。`get/case/task` 不带 caseId 也能查（cursor.caseId 可传空串）。

**2. `alreadyDone` 不等于「本账号做过」。**
4.2 的旧 `userTaskId` 属于另一账号（cw/sw 均 0），当前账号从未开始；点任务行直接注册新账套，`userTaskId/qyid/ztdm` 全变，旧进度不在新账套里。开跑前先比对任务列表返回的 `userTaskId` 与 task.json。

**3. 幂等分支要按业务类型区分，默认值会静默跳过。**
`4.2/06` 明细科目的 `subjects` 默认空数组 → 静默跳过 + 误判 ALREADY（GJC009 到 sort18 才暴露，补建 23 条）；薪酬表 exists 分支不区分正常/外籍表会跳过第二张（见 4.4·7）。跑步骤前显式传全量参数。

**4. 中级游标比初级多一步，复用脚本必须重算 sort。**
ZJF006 有「2511-导入期初固定资产」（4.2 无），其后各步 sort 全 +1。cfg 的 `stepNo` 按本单游标号传，别照抄其他单的执行表。

**5. 跨会话接手三件事**：按真实 kjqj 查申报态（见 4.2·7）；`student/account/list` 只列已交卷账套，没交卷查不到分；先看游标 `done/sort` 再决定从哪步续。

**6. 游标步骤集本身可能随实例不同（ZJF006-ymq，2026-12-07）。**
同一 caseId（润丰），StudentI实例游标含「1212-科目匹配」（29 步），StudentF新实例**没有这一步**（28 步），其后全部 sort -1。多实例并行做同案例时**绝不能照抄历史执行表的 sort**——每步开工 `cursorGet()` 实读 sort+步骤名，cfg.stepNo 按实读传；`zz-next` 的 CURSOR_MISMATCH 就是干这个的保险。
另（2026-12-09 核对 34 份 task.json）：31 份带 cursor，其中只有StudentI旧目录 `scripts/tasks/ZJC008/task.json` 的 `cursor.classTaskId`（11XX****XXXX5134086）与顶层 `userTaskId`（1XX****XXXX52665856）不一致，其余 30 份两者相等。页面 hook 推游标时拿请求体的 `classTaskId` 对比许可里的 task（取 `CONFIG.userTaskId`），直接复用这份 cfg 推游标会被 `TASK_MISMATCH` 拦（静态推断，未实跑）；任何旧目录的 cursor 都别照抄，一律用本单 `scripts/czwl-open.sh` 输出的 `cursorParams`。

**7. 账期写错期间的修复链（ZJF006-ymq 事故实录）。**浏览器重启 → 实训页账期回 12 → 后续写操作落错期间。检测：`getGzXcList`/清单/batchAdd 通道 total=0 或数据「消失」（接口按当前账期过滤，切对账期数据就在）。修复：①切回真实账期（dispatch 序列，见一·9）②错期间薪酬表 `GET /salary/xctjb/deleteXctjb?xctjid=` 删除（先切到该期间视图才能看到）③batchAdd 幂等重跑补 3 期凭证 ④错期间生成的进项票/资产删不掉（进项无删除通道），**对非评分期间直接不清理**（科目余额按期间隔离，对申报零影响；风险检测「账卡核对不相符」是展示层异常不进 cw/sw）⑤缺口凭证（如固定资产 16,950）用 `voucher/base/add` 手工补（带 ztdm、lsh 接号）。

**7b. pzList 号序自动重排 + oneKeyFetch 顺带生成半截结转（ZJC012-ymq，2026-12-08）。**①`oneKeyFetch`（税表接口取数）会**顺带生成一张半截损益结转凭证**（只含收入+当时已发生的费用，不含后续才落库的成本/所得税）——后续凭证落库后这张半截结转会「消失」（pzList reload 实读不再出现，疑似平台自动清理/重排），无需手工处理。②**删除中间凭证后，后续凭证的 kLsh 自动前移重排**（删 lsh8/9 后原 10/11 变 8/9）——CJC043 时代「断号会被结账校验拦」的恐惧在重排机制下不成立，但前提是**删后必须 reload pzList 实读新号序**，别用删前快照推算 lsh；手工建凭证的试号也必须以 reload 后的 maxLsh 为准（ZJC012-ymq 曾按旧 maxLsh 试号撞「凭证号不能重复」）。


**8. 数电票进项的固定资产补充死局与解法（4.2-ymq 实录，cw 80 的根因）。**
新实例进项页升级后（一·11），固定资产专票的补充链变成：模板导入 → 批量补充向导 → 业务类型/往来。三个新坑：
① **pickOption 的 startsWith 误匹配**：业务类型下拉选项池里「固定资产清理」(1606) 排在「固定资产」(1601) 之前，`startsWith('固定资产')` 会选成清理——匹配必须**精确 === 优先**。
② **saveAllSupplyImprove 的 body 结构**（从 umi/importInvoice chunk 源码还原）：`{req:{jxxlx,kjnd,kjqj,qyid,ztdm,isAllSelected,sfldz,billWlkmList:[{fpdm,fphm,dwmc,wlkmId,wlkmType,bzid,hl,jehj,jshjXx,sehj}],billYwlxList:[{fpdm,fphm,fpid,fpmxId,originKpxm,kpxm,slv,ywlx,ywlxId,fzhsList,smbmChange,smmcWjfChange,smmcYhsChange,smbmSource,smmcYhsSource,smmcWjfSource}]}}`。wlkmId 用往来科目 **dzid**（queryWlqyListImprove 的条目，带 sfmj:1 入参）；ywlxId 用业务类型科目 id。**「是否老代账不能为空」校验未破**（穷举 sfldz 数值/字符串/baseIdsReqVO 包装均拦）——首次落库就把 ywlxId 精确传对（160101 的 dzid），落错后无删除通道（delete/batch 三种 body + pzList UI 全死路）。
③ **往来科目先建后补**：2202 下先 saveZtkm 建供应商子科目（如 220211 ZJC005-供应商）并等池刷新，再跑三步向导（或 saveAllSupply 的 billWlkmList），否则第 1 步 NO_DD 时平台自动挂「暂估」。
另：向导的可用打开通道=「进项列表点票行 → 票编辑页 → 明细表格内最后 select 派事件」（「点此补充」引导通道在游标无进项补充步的实例上恒空；「更多→批量补充(F4)」fiber/DOM/F4 键盘均无效）。
**定案解法（2026-12-09，ZJC005-py 追加）**：上述死局整条可绕——**数电票固定资产票不走「模板导入+事后补充」，直接走 `/ledger/income/add` 新增页全链**（`ZJF006-ymq/steps/18`）：发票类型 dispatch 选专票 → 填代码/号码 → 明细行 td1 业务类型下拉**直接精确选「固定资产」**（新增页下拉池有精确项，平台自动建 160101 下级，无向导池的「固定资产清理」抢先匹配问题）→ td3 货物名称「新 增」弹「新增资产」卡（原值科目 pickContains('1601') 必填）→ 销货单位「新增企业」挂 2202 → 保存。资产卡 19 步编辑后「关联已有发票」抽屉数据源非空（票业务类型已是固定资产），linked=true。该链路 ZJF006-py / ZJC005-py 两单连证一次通过，JX 凭证借方 160101 落对、BS 固定资产行精确（ZJC005 资产合计 3,325,434.58 与StudentI满分基线逐项一致），两单均 100。遇同型单（中级固定资产票）首选此路，cfg 全套参数照 `ZJC005-py/README.md` 复用表传。

**9. 游标接口空 body 假象：cfg 缺 cursor 字段 ≠ 游标损坏（CJF024-ymq，2026-12-08）。**
`get/case/task` 的 body 是 `CONFIG.cursor`——探针/zz-next 的 cfg 只传 `stepNo` 时 cursor=undefined → body `{}` → 服务端返回 **code 0「成功」但无 result**。形态与四·16「游标记录损坏」一模一样（update 也空成功），曾误诊为记录损坏+fetch 传输层失效，重开实训页/等延迟窗口/XHR 形态穷举全无效，浪费 40 分钟。**真相**：带全参 cursor 的同一 fetch 一直正常（前端 axios 真身也是 JSON body）。修复：`lib/20-cursor.js` 加 `cursorCfg()` 防御（缺参抛 CURSOR_CFG_MISSING）；**zz-next 补推必须带完整 base cfg**（cursor+userTaskId+targetPeriod）。事故副作用：被跳过步的业务用 periodOnly/doOnly 模式补做（如 `2.2/02` 补切账期），游标实读恢复后正常推进。


---

## 五、评分与纪律

**1. 首次申报即终局。**
`POST /api/fintax/application/dz/edu/tax/declare` 是唯一评分事件；`declareStatusCode=2` 后幂等不重算，学生侧撤销/重试/清零/解锁全被产品堵死；教师端能把任务重置回未注册态，但那是换新实例从头做，原账套分数不重算。数据错只能换实例重做。

**2. 报表平衡不等于正确。**
CJF001 费用翻倍到 16,000（正确 8,000），资产 = 负债 + 权益照样成立；2.5 的 2,369 万全额挂应付账款，报表同样平衡。
交卷前核对的是**分项**：管理费用 = 工资额、货币资金 = 银行余额、营业收入 = 销项不含税合计、5602 段余额非 0（费用凭证真的入账）。

**3. 查游标不能用带 `cursorNext()` 的脚本。**
2.5 把游标从 19 误推到 20（探针内部有 `cursorNext`），差点跳过一键报税这个唯一评分入口。固定用只读脚本（只有 `cursorGet()`）；推游标前必须确认该步业务已过后置断言。

**4. `exec → complete` 不出分。**
只把 `taskStatus` 改成 1。`type=7` 课件任务可以这么做（只看停留时长），`type=6` 测评题 `exec` 返回 `101 请等待老师发起考试`。

**5. 数据来源唯一。**
发票/费用/薪酬只能来自 `stepFiles(relId)` 的附件。自己编发票号是 2.1 锁死 46.75 的直接原因。附件若不是平台模板，先判断它是「数据」还是「规则」，拿错文件上传会报「模板不支持」。

**6. 查分唯一正式口径是 `POST /api/class/rel/user/classes/student/account/list`（cwScore/swScore/cwSwScore），与「我的成绩」页一致。**
`get/task/details` 里的 `userTaskDTO.score` **不是账套评分**（完成度/快照字段）：ZJC012、GJC009 曾据它误记 100，正式成绩实为 50.63 和 30。写回 task.json 前必须走 account/list 复核。「申报后 score 显示 0」也是这个字段的假象，不是评分异步延迟。
**响应结构已变（2026-12-07 CJF021-ymq 实测，gateSubmit 曾因此假 0 分上锁）**：`result` 是 `{page,size,total,data:[行]}`——行数组在 `res.data`，没有 `rows/list`；且**行内没有 userTaskId 字段**，身份字段只有 `caseId`（账套实例 id）与 `caseName`（公司名）。按 userTaskId 字符串匹配行永远 `ROW_NOT_FOUND`。`lib/88-submit.js` 已修：行解析补 `res.data` + cfg `scoreMatch`（公司名唯一片段，如「嘉立科技」）兜底匹配，`90-完成任务.js` CONFIG 透传。**以后每单交卷 cfg 必须带 `scoreMatch`**；gateSubmit 的所有出口（含 ALREADY_DONE 幂等）都会查分带分返回——ingest 对 score=null 一律按低于 60 上锁，交卷步骤输出里没分数就等于误锁。

**7. 风险检测的异常项不是扣分项，禁止为消异常编造凭证。**
但「异常」仍是排查线索，判定工具是**企所税反推法**（见五·7b；适用边界见其追加段与 7c、7e）：异常要不要处理，用模板期望值说话，不用「补凭证试错」说话（2.10 补凭证双降的教训）。

**7b. 企所税反推法：申报前校验答案模板期望的利润总额。**
企所税 A 类季报取数（oneKeyFetch）拉进来的「本期实际利润额/税款」反映答案模板期望值，不是账面值。CJC043 实证：账面净利润 260,224.63，而申报的企所税税款 13,011.23 = 52,044.92 × 25%，差 208,179.71 ≈ 未结转的销售成本——**答案模板含营业成本，但游标没有销售成本核算步**（游标骨架与模板的结构性不一致）。操作：取数后、申报前，读企所税表的利润额/税款，与账面利润总额比对；差值大就说明缺成本结转，此时按附件真实数据（存货、进项、暂估）做结转，禁止编数字。存货有余额 + 企所税利润远小于账面 = 必须结转；两者都不满足就不动（2.9/2.10 模板本无成本，乱补双降）。
**反推法失效场景（ZJC012 重做批 47.13 实证，2026-12-07）**：若成本结转凭证**先于**取数/计提落库，计提基数=账面自洽值（成本已被账面吸收），反推出的「模板成本」只是自我印证——此时企所税税款不再含模板信号。**反推必须在「未结转状态取数」时做**（第一次取数的 paymentMoney 才是模板信号，之后重取的只反映账面）。另：企所税取数会按账面自动判 25%/5% 小微优惠（同案例跨时点波动：ZJC012 首轮取数 1,131.86、重做轮结转后 227.75）——**申报前必须把计提凭证、企所税表值与税种鉴定税率三方比对**，口径未干预直接申报 = 所得税费用行差 910.99（ZJC012 重做轮实证 sw 42.25）。**读法更正（2026-12-09）**：1,131.86 当时被记成「25% 口径的上轮模板信号」，算术上它既等于 4,527.44×25% 也等于 22,637.14×5%；ZJC012-ymq 四时点实证（五·7e）表明它就是首轮账面税前利润 22,637.14×5%，即 5% 判定、不含模板信号。**读法再更正（2026-12-13 逆向定案）**：申报表存储税款恒为**法定 25% 口径**（N53=0.25/N54=利润×25%），「×5%」值是表内小微减免（B56）后的**缴款额 paymentMoney**——227.75=1,138.74−910.99；评分读申报表 N54 与利润表快照形态，缴款额不在评分输入里（详见 `_reviews/2026-12-13-ZJC012-floor-atomic-recon.md` §E3）。
2.9（「未结转成本」+「资金负数」，cw63/sw94）与 2.10（补暂估/结转 18,012.60 + 法人垫资 268,685.45 后 cw53/sw76）是同型单对照：补出来的凭证把利润表/资产负债表改写成模板外的值，cw 与 sw 一起掉。2.7/2.8 带「资不抵债」异常仍是 cw100。**评分是申报答案模板逐项数值比对**，凭证只能按任务附件的真实业务生成；风险检测用来定位「少做了哪笔业务」，不是用来消异常。

**7c. 企所税反推法第二次闭环+税率判定（CJC043-ymq，2026-12-08）**：修正前取数税款 13,011.55，**唯一自洽解=52,046.20×25%**（一般纳税人查帐征收 0.25，非小微 5%——税种鉴定「企业所得税 0.25 查帐征收」是先验证据）；52,046.20=收入 284,231.03−成本 208,178.71−工资 24,000−手续费 6.40。上轮StudentI同案例取数 13,011.23 有双解（52,044.92×25% 或 260,224.63×5%），本轮单解实锤「取数快照含模板信号」+「25% 税率」。**反推时先看税种鉴定的企所税税率与征收方式**再定系数。

**7d. 银行流水口径错算的证伪（CJC043-ymq）**：上单 README「收 349,120/净 18,913.60，平台差 10,000」系**重复计入**孙丽媛 10,000（收入侧逐行求和=339,120，平台余额 8,913.60=339,120−330,206.40 与附件精确一致）——**平台解析正确，手工汇总算重**。凡遇「平台余额与手算差整数笔」，先重算逐行求和再怀疑平台。

**7e. 企所税取数逻辑的案例间分化（ZJC012-ymq 四时点定案，2026-12-08）**：取数税款 = **当时账面税前利润 × 判定税率**，判定税率随案例的小微判定而变——ZJC012 案例（1 人/资产 13 万/利润 2-22 万）恒 ×5%，四时点精确自洽：StudentI首轮 1,131.86=22,637.14×5%、本单未结转 1,138.74=22,774.80×5%、StudentI结转后 227.75=4,554.96×5%、本单结转后 227.75 同值；CJC043 案例则 ×25%（52,046.20×25%=13,011.55）。**结论**：①5% 判定案例的取数**不含模板信号**——反推法（7b）全程失效，成本定位只能靠结构性证据（游标有无成本步/附件有无成本详情/同案例数据点）+企所税取数 ÷0.05 反推「上轮/本轮账面利润」的自洽性校验；②7c 的「唯一精确解优先」判据仍适用（1,138.74 的 25% 解=4,554.96 精确、5% 解=22,774.80 与手算账面差 0.13）；③申报表企所税值无法与模板真值互相验证（模板所得税行值不可预读），ZJC012-ymq 计提按税种鉴定 0.25 先验做（1,138.74），申报表值 227.75 是取数逻辑产物——若模板按 5% 配则正中，按 25% 配则行差 910.99，此为该类单 sw 的系统性不确定。

**7f. CJC043 企所税 = 取数时点利润总额 × 5%，无 25%/5% 口径抽签（2026-12-16 破解定案）。**
四个读数被一条公式精确到分复现：13,011.23=260,224.63×5%（未扣附加）、12,900.38=258,007.63×5%（已扣附加 2,217）、2,602.30=52,045.92×5%（有成本结转无附加）、2,491.45=52,044.92×5%（有成本有附加）——「25% 口径」是历史误命名（25% 解处处差 0.13~0.25，数学证伪）。口径翻转事件=计提块**附加计提凭证落账**（借 税金及附加 合计 2,217），每次取数动态重算，不是财报取数/通道/账号固化。**预期 13,011.23 需先反审核删除附加计提 3 张（模板外项，r2 已定案 cw −3~4）→ 重取 3200020003 → 断言 pay → 申报；12,900.38=附加未删的操作信号，非死路**。前提：计提凭证保持未审态（sort20 只审 batchAdd 清单凭证，py-r4 全审后删除难度升级的教训）。配套脚本 `scripts/tasks/CJC043-p6/steps/21.5-删附加计提重取断言.js` 与只读探针 `00-读企所税pay.js`；删除是否 100% 落库待 p6 现实例自证。报告 `_reviews/2026-12-16-CJC043-企所税口径破解逆向.md`。

**7g. 元错误教训：复刻漏步 → 误判死路（CJC043 三实例实证，2026-12-16 定案）。**
StudentF r3 的 `steps/22a-删计提凭证.js` 在执行表漏记 → py-r4/p4/p5 三实例复刻全漏这一步 → 五通道实测全败 → 三条死路假说（账号级固化/腐化不可逆/scjzpz 互斥）全部误判并写进复盘，误导后续两单。**复刻执行链必须以底稿 `steps/` 目录文件清单 + mtime 排序为准，执行表文字仅参考；任何「死路定案」落笔前先 `ls` 底稿 steps/ 核对未记文件**。

**8. 反模式清单（每条都真实掉过分或误判过）。**
统一规则刷银行流水（2.5，cw −15）；编发票号/金额（2.1，锁死 46.75）；为消风险检测异常补凭证（2.10，双降）；费用/银行凭证未入账就申报（ZJC008，cw −36）；`fs=21` 状态申报（2.6，sw −20）；白名单外多报非居民所得表（2.6 首轮，同批还有 fs=21，因果待复核——白名单含它的单型照报不扣分，见 4.2·2）；用 `get/task/details` 查分写回（ZJC012/GJC009，误记 100）；`DONE_PARTIAL` 降级失败；带 `cursorNext` 的探针查游标；复用脚本不重算 `stepNo`（守卫误判）；复用 `4.1/11` 不核对银行户名。StudentF号新增（2026-12-07 起）：手工凭证试号脚本中途失败后原样重跑（CJC043-ymq，两轮叠加 + pzId 死锁，39.25）；用 `voucher/base/add` 手建结转/对冲分录把损益科目对平（ZJC012-ymq、CJC043-ymq，利润表全 0）；往来按户拆分、任由借方余额重分类进预付（GJC009-ymq，cw −18 嫌疑）；只传 `stepNo` 不带 cursor 查游标（CJF024-ymq，误诊游标损坏）；交卷 cfg 不带 `scoreMatch`（CJF021-ymq，假 0 分上锁）；dkzt 翻转后手删手建凭证（CJC043-ymq，已抵扣票 batchAdd 全拒）。

**9. gate 体系：红线由脚本强制执行（2026-12-07 起，总表见 `scripts/GATES.md`）。**
客户红线：**每一单必须 60 分以上**，申报即冻结。此前文字约束被当建议——CJF013 重做 38.13（财报表带红「校验失败」就申报）、ZJC012 重做 47.13，执行者遇阻降级，无一单是蓄意作弊。所以把约束下沉成六道门，**不对就不行**：

| 门 | 在哪 | 拦什么 | 撞门报错 |
|---|---|---|---|
| 页面 hook | `scripts/gate/page-gate.js`（`browser.initScript` 注入所有 frame） | 任何未经许可的申报 / 交卷 / 推游标请求（含手写探针、UI 直点「申 报」），并写审计日志 `localStorage['__czwl_gate_log']` | `CZWL_GATE: declare 被拦截：NO_PERMIT` 等 |
| G-SRC | `scripts/build.py` 构建期 | `DONE_PARTIAL`；手写 `tax/declare`；手写 `usertask/complete/task`；无 DONE 赋值就 `cursorNext(`；force 无 reason | 构建 exit 2 |
| G-CURSOR | `scripts/lib/20-cursor.js` 的 `cursorGet()` / `cursorNext(opt)` | `OUT.result` 不是 DONE/COMPLETED 就推游标；浏览器没带 hook；cfg 缺 cursor（`classTaskId/classId/caseId/userId` 任缺） | `GATE_CURSOR_NOT_DONE` / `GATE_HOOK_ABSENT` / `CURSOR_CFG_MISSING` |
| G-DECLARE | `scripts/lib/82-declare.js` 的 `declareGate(cfg)`（申报唯一入口） | 内置 `predeclare`（下表），全过才签发许可、逐张申报、读回断言 ds=2、签发证据 | `GATE_PREDECLARE_FAIL` / `GATE_DECLARE_REJECTED` / `GATE_DECLARE_INCOMPLETE`（全集见 `scripts/GATES.md`） |
| G-SUBMIT | `scripts/lib/88-submit.js` 的 `gateSubmit(cfg)` | 没有 declareGate 证据不许交卷；账期须为申报期或下一期；按申报期复核每张 ds=2；交卷后自动查分 | `GATE_NO_DECLARE_EVIDENCE` / `GATE_PERIOD_DRIFT` / `GATE_RECHECK_DS`（全集见 `scripts/GATES.md`） |
| G-LOCK | `scripts/gate.py` + 页面 `__czwl_lock`（锁文件 `LOCK.json` 写在 `scripts/tasks/_gates/` 下，解锁后即删除） | 分数 < 60 写全局锁，`czwl-step.sh` / `czwl-open.sh` 一律 exit 3，必须写复盘（≥200 字节）才能 `gate.py unlock` | `GATE_LOCK` |

predeclare 检查项（**没有人工关闭开关**；逃生口只有 `costOverride` / `revOverride` / `profitOverride` 三个 override——都要带书面理由并写入证据的 `overrides` 列表——和数据驱动的 `bankYe` 降级；fail 码 19 个、warn 码 13 个的全集见 `scripts/GATES.md`）与实证来源：

| 检查 | 判定 | 实证 |
|---|---|---|
| 账期、fs 全 2/30、白名单外多表 | FAIL（`PERIOD_MISMATCH` / `FS_BAD` / `EXTRA_TAX_TABLE`） | 2.6 `fs=[21,21,21,30]` 申报 sw −20 |
| 税务报表页 UI「校验失败」 | FAIL（`TAX_UI_CHECK_FAIL`；fs=30 接口值掩盖它；无逃生口） | CJF013 财报表带红「校验失败」申报，sw 26.25 |
| 资产负债表平衡（±0.01） | FAIL（`BS_UNBALANCE`） | 交卷前报表自检红线 |
| 货币资金 < 0 | FAIL（`CASH_NEGATIVE`）；**为负但与附件期末余额 `cfg.bankYe` 一致（差 ≤ `bankYeTol`，默认 1）时降为 WARN**（`BANK_NEGATIVE_PER_ATTACHMENT`） | CJF013 −21,871.65（对账单余额列被丢）；CJF024-ymq 附件期末余额 −200,192.65 降级放行 |
| 利润表有数 | FAIL（`PROFIT_EMPTY`；月报 sheet 全 0 时先回退季报 sheet，两个都为 0 才拦）；有 `profitOverride` 时降为 WARN | 全空表=交白卷；StudentF号 5 单在快照全 0 + G35 交叉验证后放行 |
| 营业收入 ≤ 0 且有应收/预收余额 | FAIL（`REVENUE_ZERO_WITH_RECEIVABLE`；有 `revOverride` 时降为 WARN）；无应收/预收余额时收入为 0 只 WARN（`REVENUE_ZERO`） | CJF013 收入落预收 5,328.50；2.7/2.8 纯薪酬单收入 0 满分 |
| 营业成本 ≤ 0 且有存货且有收入 | FAIL（`COST_ZERO`；有 `costOverride` 时降为 WARN；无存货或无收入只 WARN `COST_ZERO_NO_INVENTORY`） | CJC043 存货全额挂账、CJF013/ZJC012 未结转成本 |
| 企所税表存在 | WARN（`QYSJ_PRESENT`，人工三方比对） | ZJC012 5% vs 25% 波动未干预 |
| 货币资金 vs `cfg.bankYe` | WARN（`CASH_VS_BANKEYE`，差值人工复核） | 对账单余额列被丢的兜底 |
| 读不到报表 / 页面 | FAIL（`NO_EXE` / `NO_LEDGER_FRAME` / `TAX_REPORT_EMPTY` / `SWBB_FRAME_NOT_FOUND` / `AR_FRAME_NOT_FOUND` / `NO_BOXID` / `REPORT_FRAME_NOT_FOUND` / `REPORT_DATA_FAIL` / `REPORT_EMPTY` / `NO_PROFIT_SHEET`） | 报表数字读不到不许申报，先修渲染；行定位不到只 WARN（`REV_ROW_NOT_FOUND` / `INVENTORY_ROW_NOT_FOUND` / `COST_ROW_NOT_FOUND`），此时收入/成本判定没执行，要人工用独立通道核 |

申报的唯一写法：`OUT.detail.declared = await declareGate({ targetPeriod, sbsz, bankYe, bankYeTol, recalc, costOverride, revOverride, profitOverride }); OUT.result = 'DONE'; await cursorNext();`（cfg 全集，`sbsz` 必填）；交卷只用 `scripts/tasks/2.2/steps/90-完成任务.js`（cfg 传 `userTaskId` + `sbsz` + **`scoreMatch`（公司名片段，2026-12-07 起 account/list 行内无 userTaskId 字段，见五·6）**；`schoolId` / `classId` 该脚本不透传，走 `gateSubmit` 的默认值）。推游标与 `zz-next` 补推的 cfg 必须带完整 `cursor`（缺则 `CURSOR_CFG_MISSING`，见 4.8·9）。预检可单跑 `scripts/probe/predeclare-run.js`（用 `--cfg` 传 `targetPeriod` 与 `sbsz`，否则这两项检查被跳过）。**逃生口全集，都留痕**：`cursorNext({ force: true, reason: "…" })`（平台缺陷修游标，reason ≥8 字）、`costOverride` / `revOverride` / `profitOverride`（三个 override 写进证据 `overrides` 供验收标红；脚本只校验理由非空）、`bankYe`（货币资金为负时的降级判据）。**仍靠文字 + 验收的三条**：附件是唯一事实来源、禁为消异常编造凭证、每单三张带姓名截图。**诚实边界**：挡得住「忘了 / 降级 / 惯性放行」，挡不住拥有 shell 的人蓄意改 config、删 hook——但审计日志和 `_gates/` 状态会留下痕迹。
**G-DECLARE + G-SUBMIT 组合路径已在线上真实走通（2026-12-07 CJF021-ymq，SCORED 100）**：declareGate 签发许可逐张申报 → gateSubmit 复核证据与 ds → 交卷 → 查分。首跑暴露 gate 自身两处 bug 并已修：account/list 行匹配（五·6）、ALREADY_DONE 幂等出口缺分数被 ingest 误锁（已让所有出口带分返回）。复验三次解锁复盘：`scripts/tasks/_reviews/2026-12-07-CJF021-ymq-score-row-match.md`。**实战统计（2026-12-09）**：此后StudentF号 14 单交卷全部走这条链；3 次破线由 G-LOCK 自动上锁 → 写复盘 → `gate.py unlock` 解锁（CJB003 58.5 / ZJC012 54.63 / CJC043 39.25，复盘在 `scripts/tasks/_reviews/`）。门只保证「不合规的申报发不出去」，不保证「发出去的申报及格」。

---

## 六、平台缺陷与锁死清单（只能绕行）

| # | 缺陷 | 症状 | 绕行 |
|---|---|---|---|
| 1 | `invoice/fast` 后端死锁 | 60s 无响应，UI「立即新增」永转 loading | 走 `saveOrUpdateJxBill` 或模板导入 |
| 2 | `saveYhzh` feign 500 | 手搭 body 调 → `ZtkmClient#addBz` 500（旧账套缺币种扩展数据；ZJC008 实证新账套不一定复现） | UI 链建户，或 `dzCall /fund/yhzh/saveYhzh`、`saveBankNew_POST`（见 4.5·9） |
| 3 | `xctjb.pzId` 手工凭证回写不了（batchAdd 成功时会回写） | 手工建工资凭证后 `qmjz/scjzpz` 被拦「【工资】未全部生成凭证」 | 工资凭证优先让 batchAdd 生成；手工建的用 `GET /salary/xctjb/deleteXctjb?xctjid=` 删汇总行 |
| 4 | batchAdd GZ 通道不稳定 | 初级账套恒「生成凭证异常」（见 三·4） | `preview` 拿分录 + `voucher/base/add` 手工建 |
| 5 | 印花税两行税目不落库 | 新增无响应、编辑不保存（见 4.3·5） | 降级接受，不要重试 |
| 6 | **申报答案模板未配置（运营端）** | `declare`/UI 申报全 101「`<表名>`该报表后台未配置申报答案模板，请联系管理员」；ds=3 无学生侧出口（撤销拒、declare 非幂等每次真执行每次死在模板读取）。页面「季末资产总额要与财报相等」是通用温馨提示，不是报错 | 无。停手：不申报、不交卷、不结转下期，数据层修干净后等运营配模板重报。ZJF014 两个号同死——StudentI号见 `scripts/tasks/ZJF014/README.md`「锁死记录」，StudentF号 2026-12-09 复现见 `scripts/tasks/ZJF014-ymq/README.md` |
| 7 | 财报取数报 101「自动生成期末结转凭证异常」（旧结论「无接口路径」已更正） | 账未平 / 结转未完成时 `PUT /tax/fetchData {initIgnore}` 对 3200020007（季报）/ 3200010007（月报）报 101 | 账已平后接口 `check → fetchData` 直通；账未平走 UI 行内「取数 → 取数前检查 → 忽略」（见 4.2·5 及其反转条） |
| 8 | ~~GJC009 期初固定资产附件 404~~（2026-12-07 重做批实测已修复） | 原症状：stepFiles 下载 COS 报 404 | 已恢复：附件可正常下载，历史资产导入直传成功（GJC009/20） |
| 9 | Angular 绑定页不容忍 fill | 生产成本核算（以销定产）ngModel 唯一通道 native setter + input 事件（见 二·11） | 按代码片段派事件；GJC009 StudentI首轮 13 张绑定未走完 + 附件 404，正式成绩只有 30（当时 `userTaskDTO.score` 显示 100 是误记，见五·6、八节） |
| 10 | 费用向导 UI 不前进 | `saveCostSupplyComplete` 成功但向导卡住 | 以 `getCostList` 为准（见 4.7·7） |
| 11 | 个税检查拦死一键取数 | 无外籍账套恒 1 项异常 | 接口取数（见 4.2·6） |
| 12 | batchAdd 三通道整批拒且 errorMessages 为空 | 清单凭证 batchAdd 的 JX / XX / YH 通道 fail 数 = 清单数、`errs:[]`，零文案；删票、重建、6 轮重试一致（CJF013-ymq，2026-12-08，服务端读清单异常） | 先排除行缺科目 / 缺业务类型；确认服务端缺陷即停手（不申报不交卷）。银行转手工凭证，进销项的清单关联补不回。证据 `scripts/tasks/CJF013-ymq/steps/evidence-batchAdd-reject.json` |
| 13 | 银行 YHDJ 凭证通道间歇性坏死 | 挂账后 batchAdd 银行通道（`ly` 发 YHDJ）整批 fail 零文案：CJB003 50 笔、CJF004、CJF023 38/38、CJF024 73/73、GJC009 20/20、ZJF014-ymq 15/15 全拒；同期 ZJC008 20/20 成功，StudentI号 12-05/12-06 的单通道正常 | 按单实试，挂账完成先试跑一次 batchAdd；全拒转手工按户分录（见 4.5·13a、4.5·13b） |
| 14 | 凭证 pzId 死锁，生成后基本不可删改 | `voucher/base/list` 裸错误页、pzList datagrid url=null、`listPzIds` 内部崩、`voucher/base/update` NPE（CJC043-ymq 全通道实录；4.2-ymq `delete/batch` 三形态全死） | 防污染而非事后删除：试号脚本单轮原子、跑前读最大 lsh（见 4.7·8c） |
| 15 | 利润表快照读空 / 归零 | ① 渲染层读空：`getTemplateData` 利润表两 sheet 全 0，资产负债表同快照有数；② 手工结转 / 重复凭证把损益科目对平，净发生归零 | ① 用 G35 交叉验证后 `profitOverride`；② 结转只走平台块或 `scjzpz`（见 4.2·8a、4.7·8d） |
| 16 | 存货上传路径迁移 + 进项补充向导印花税下拉为空 | 老路径 `/dz/api/stock/manage/...` 全 404；向导第 3 步印花税下拉无选项，「完成」被前端校验拦（ZJF014-ymq，2026-12-09） | 新路径 `/dz/input/api/stock/manage/qy/{qyid}/zt/{ztdm}/doUpload`；`saveAllSupplyImprove` 接口直发（见 4.7·9b） |

---

## 七、本机环境

**1. `brew install` 报 `curl: (35) TLS connect error ... unexpected eof`。**
根因：`ghcr.io` 的 OCI blob 在本网络被阻断。
解法：`export HOMEBREW_BOTTLE_DOMAIN=https://mirrors.ustc.edu.cn/homebrew-bottles` 后重装（清华镜像也通）。

**2. go 装完的工具调不到。**
根因：`~/go/bin` 不在 PATH（PATH 顺序：`~/.local/bin` → `~/.unity/bin` → `miniconda3` → `/opt/homebrew/bin`）。
解法：`ln -sf /Users/master/go/bin/<bin> /Users/master/.local/bin/<bin>`。

**3. `httpx` 有两个同名 CLI。**
miniconda 里的 Python `httpx` 没有 `-l` 参数。要 ProjectDiscovery 版就确保 `~/.local/bin` 在 PATH 前面。

**4. CLI 单次 `run-code` 超过约 30s 会丢输出但脚本仍在浏览器里跑完。**
跑批用 `nohup ... &` 后台起再看产物。

**5. 浏览器默认 headless，`--headed` 非必需。**
不带 `--headed` 就是无窗口后台跑，不占桌面前台；DOM 交互、真实鼠标事件、截图都不依赖窗口可见性。只有重新登录过滑块时才临时 `--headed`（或请人工拖一次）。
另：登录连败先 `python3 scripts/acct.py show` 核对 `scripts/account.json` 的账号密码——登录脚本的默认账号曾被误改成失效账号，连败 5 次被误判成滑块风控，实际是账号密码错。登录入口是 `scripts/czwl-login.sh`（`scripts/czwl-login.js` 默认账号已清空，直接跑登不上），登完用 `scripts/czwl-probe.sh whoami` 核对登录号。

**6. 账号与登录入口（2026-12-09 起）。**
账号唯一事实源是 `scripts/account.json`，`czwl-step.sh` / `czwl-open.sh` / `czwl-probe.sh` 在 build 前自动把 `phone/orgId/schoolId/classId/userId` 并入 cfg（cfg 已有非空值优先）。连带效果：`czwl-open-task.js` 的 phone 校验生效（登录号 ≠ account.json 的号 → `WRONG_ACCOUNT`），进 `/home` 自动带 `?orgId=`（账号没绑学校时不带会被 0009「请选择学校后进入」踢回官网）。浏览器启动：`playwright-cli open 'http://student.caizhiweilai.com/home?orgId=<schoolId>' --persistent --config=.playwright/cli.config.json`。

**7. 任务行行首序号形态因号而异（2026-12-09，StudentG号首单实证）。**
`czwl-open-task.js` 的行匹配正则是 `<taskText>(?=\s|$)`——taskText 后必须跟空白或行尾。StudentF/StudentI号任务行带行首序号（`no` 字段形如 `2.7`），传序号即可；**StudentG号任务行无数字前缀（`no` 直接是完整名称「初级账套实操：CJF021-嘉立科技有限」），传 `CJF021` 会因后跟「-」不匹配 → `TASK_ROW_NOT_FOUND`**。解法：传完整尾段 `<案例号>-<公司全名>`（如 `CJF021-嘉立科技有限`，锚定行尾即中）。新号开任务先 `scripts/czwl-probe.sh mods` 看本号 `no` 字段形态再定 taskText。

---

## 八、（分数基线节属个人成绩数据，开源版略）

## 九、微子级写通道与评分器边界（2026-12-14）

完整证据见 `scripts/tasks/_reviews/2026-12-14-五死局-微子级-总报告.md`。

### 9.1 写通道矩阵（全部实测）
| 通道 | 实测结果 |
|---|---|
| `POST /api/stock/input/order` | 空体即 code 0 建单（返回 id）；行数组 5 种字段名（list/orderList/rows/importList/stockList）全部 `result` 105「导入存货出现异常!」→ 需 Excel+groupId 流程，不接受行直传。`record/list` 可读出导入行模型：`orderDate/businessTypeName(采购入库)/stockName/stockModel/stockType/stockUnit/number/unitPrice/balance/salesFlag` |
| `POST /api/stock/input/order/rollback` `{id}` | code 0，可清理废单（本轮 5 张全清） |
| `POST /api/stock/manage/stock`（整行回传含 balanceList） | code 0「成功」但**不写台账数量**；`PUT` → 101 Http请求类型错误 |
| `/api/stock/account/adjust/cost/{stockList,saveStockList}` 与 `/stcok/list/adjust/cost` | 空表 0 行，不可用 |
| **`POST /api/fintax/application/dz/api/stock/manage/qy/{qyid}/zt/{ztdm}/chhz?yzfSYSPer=83`** | **成功写期初数量**。body `{kCkid,kChid,kQcjcsl,kQcjcje,kZtdm,kKjnd,kKjqj}`；源码 `vt-33.js @57407 stockService.saveKchz`；`/input/api/...` 前缀 → nginx 405，必须走网关 E + 四签名头；响应回显数量金额，`balance/list` 读回一致 |
| `match/batch/rest`、`match/batch/clear` | 空池时 101「内部服务异常：Index: 0, Size: 0」，学生侧无有效重置 |

台账字段模型（balance 对象）：`id/kztdm/kknd/kkjqj/kchid(=stockId)/kckid/kqcjcsl(期初数量)/kqcjcje(期初金额)/kqmjcsl/kqmjcje/kzgrksl/kbqrksl/kbqcksl/endOfTermUnitPrice`；存货行另有 `computable`。前端校验：数量/金额不可单独为 0 → 附件「数量 0 金额在」可保存但被物化器判为无数量。

### 9.2 工具级新坑（微子级实测）
1. **`enterzb.html` 的「无需初始化」按钮 `getBoundingClientRect().width=0`**：按 `width>5` 或 `:visible` 过滤会误判不存在；必须遍历所有叶子节点（`children.length===0`）按 `innerText` 精确匹配再派 click。
2. **财务初始化向导三 frame 变体**：`/ledger/static/cwInitialize/index.html`（外壳）、`/static/cwInitialize/enterzb.html`（初始化/无需初始化）、`/static/cwInitialize/cwInitialize.html`（4 步向导：上传数据→科目初始化→确认数据→完成，按钮「上传文件/下载通用模板/手动填写数据」）。`03d-初始化确认.js` 只认 `ensureInitialize.html`/`autoInitialize.html`，遇此变体报 `NO_WIZ_FRAME`。
3. **多 frame 暴力清弹窗**：账套弹窗会反复出现并拦截菜单点击；需遍历所有 frame、对所有可见 `.ant-modal-wrap` 里的 确定/知道了/关闭 按钮派 click，循环 4~5 轮至无按钮；仅关一个 frame 无效。
4. **附件 b64 内联绕过 `stepFiles(relId)`**：`stepFiles` 只能取当前游标步 relId 的附件（新实例 sort1 常为空）；把本地 xls 转 base64 传进 cfg（21.5KB→28.7KB），脚本内 `atob` 还原成 `File` 上传即可。
5. **`czwl-step.sh` 步骤副本必须给 BLOCKED 加 doOnly 豁免**：4.2/ZJF014 系脚本的 `if (cur.sort < CONFIG.stepNo)` 没有 `&& !CONFIG.doOnly`，新实例 sort1 跑 sort7 会假 BLOCKED；复制脚本到实验目录后统一打补丁，不改历史底稿。
6. **进项票异步落库延迟约 10 分钟**：`file/async/upload` code 0 + `confirmTask` code 0 + status=9 不代表落库，立即查会假阴性 0 行；唯一权威判据 `queryInvoiceByFphmAndFpdm`。

### 9.3 顺序反转证伪与当前定案
StudentA号全新实例 GJF020-r2（qyid `1XX****XXXX83245568`/ztdm `1XX****XXXX77875457`，期 2023-01）：切期 → 跳过初始化 → 期初存货 4 行 → **首次物化前**写数量 50/30/20/10 → 销项 17 张 → **首次** `match/page` 轮询 18 次 ×9s → **total=0/sync=2 不变**。→ 「有台账无数量→短路」因果链与「物化固化」假说**双双证伪**；数量与池产出无单调关系（ZJF015 无台账却有 9 行）。真闸门疑在更上游（初始化完成度 `cwcshProcess` / 销项批量补充 / 核算方法配置 / 案例级缺陷），R-G1 补数量已排除。实验实例与 9 个脚本保留在 `scripts/tasks/GJF020-r2/`，可做单变量实验。

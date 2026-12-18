# czwl-framework — 财智云实训平台自动化做账框架

对 `student.caizhiweilai.com`（财智云实训平台）学生端做单流程的自动化抽象：登录 → 开任务 → 逐步执行（pre/run/post 三段式）→ 平台门禁（申报/交卷/推游标三道硬闸）→ 查分回填。从 255 个真实任务实例、4400+ 步骤脚本中蒸馏出的通用层，与任何具体学生账号解耦。

> 仅用于学习与研究自动化工程结构（门禁设计、幂等守卫、接口逆向方法论）。使用请遵守所在平台服务条款，勿用于伪造学习记录等违反规则的场景。

## 架构

```
账号事实源 account.json（不随框架分发）
        │ acct.py merge ── 注入 phone/orgId/schoolId/classId/userId
        ▼
czwl-login.sh ──► 浏览器(persistent profile + gate initScript)
        │
czwl-open.sh ──► 班级→模块→任务行→注册→实训页
        │
czwl-step.sh <step.js> '<cfg JSON>'   ←── 唯一步骤入口（串行）
        │   ① gate.py assert-open（全局锁检查）
        │   ② acct.py merge（cfg 自动并入账号字段）
        │   ③ build.py（文本内联 lib + G-SRC 静态门，违规写法构建即失败）
        │   ④ playwright-cli run-code（执行）
        │   ⑤ gate.py ingest（证据落盘）
        ▼
步骤内部三段式：pre(断言前置) → run(接口优先/真实鼠标兜底) → post(读回断言)
        │
gate 体系（详见 docs/GATES.md）
  G-DECLARE  申报唯一入口 declareGate：内置 predeclare 自检（账期/税表状态/白名单/报表平衡/成本结转）
  G-SUBMIT   交卷唯一入口 gateSubmit：无证据拒绝交卷 + 查分 + <60 全局锁
  G-CURSOR   游标守卫：cursorGet 实读 sort，DONE 才许 cursorNext
  G-SRC      构建期静态门：禁用写法出现即构建失败
  G-LOCK     低于 60 分全局锁（复盘解锁）
  页面 hook   page-gate.js 在所有 frame 拦截未授权申报/交卷/推游标请求
```

## 目录（源布局即运行布局）

```
framework/
├── lib/          11 个通用 JS 库，build.py 按文件名序内联进步骤脚本
│   ├── 00-const  常量与解密 key
│   ├── 10-core   page/frame 定位、tab 管理、OUT 结果收集
│   ├── 20-cursor 游标读写守卫
│   ├── 30-ledger 账套 frame（qyid/ztdm/kjnd/kjqj）与账期切换
│   ├── 40-ui     antd/easyui 通用操作（弹窗/下拉/网格）
│   ├── 50-attach 附件下载与模板转换
│   ├── 60-flow   业务流程封装（菜单导航/模块关闭）
│   ├── 70-dzapi  账套接口调用（签名头+AES 响应解密）
│   ├── 80-predeclare 申报前自检清单
│   ├── 82-declare declareGate 申报门
│   └── 88-submit gateSubmit 交卷门
├── gate/         page-gate.js（页面级请求拦截 hook）+ 迁移/探针工具
├── bin/          acct.py / build.py / gate.py / czwl-*.sh / czwl-*.js
├── api/          906 个 umi 接口 + 261 个 old-api 方法契约表（api-map.json）
├── docs/         GATES.md 门禁体系 / PITFALLS.md 坑点手册 / PLAYBOOK-通用节.md
└── template-task/  任务底稿骨架（task.json + steps 模板）
```

部署：`framework/` 各子目录对应运行时 `scripts/` 下的同名位置（lib→scripts/lib，bin 内脚本→scripts/，gate→scripts/gate）。账号文件 `account.json` 结构见 `bin/acct.py` 顶部注释，凭据自备、勿入库。

## 核心设计原则（来自 2026-12-06 ~ 12-18 实战沉淀）

1. **首次申报是唯一评分机会**——所有门禁都为「断言不过就停在申报前」服务，禁止为推进跳过断言。
2. **单轮原子**——写操作脚本中途失败重跑会叠加脏数据（如凭证叠加建账不可删），试号类脚本必须一轮原子。
3. **UI 假阴性以接口为权威**——前端计数/渲染假象多发，逐票接口查询是唯一可信判据。
4. **平台行为只能绕行不能硬刚**——接口 404/死锁清单与绕行通道见 docs/PITFALLS.md 第六节。
5. **一切 id 全字符串**——超 JS 安全整数范围，`Number()` 会静默丢精度。
6. **每步读回断言写 OUT.detail**——final 报告与 gate 证据以落盘为准，不轻信转述。

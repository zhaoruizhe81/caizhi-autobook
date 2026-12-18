# 账套接口映射表

从平台前端 bundle 里静态解析出的接口清单，用来回答「这个功能调哪个接口、要传什么字段」，避免每次靠猜。

## 两套前端栈（关键前提）

财智云账套**不是单一 SPA**，混用了两套：

| 栈 | 覆盖页面 | 全局对象 | bundle |
|---|---|---|---|
| umi SPA | 进项/销项/费用/银行/薪酬等主流程（`/ledger/...`） | **`window.Api` 不存在**，service 在 webpack 模块作用域内 | `bundle/umi.b0a80f50.js` |
| jQuery + easyui 静态页 | 会计科目 `/static/subject/settings.html`、银行账号 `/static/system/bank.html`、结账、会计报表、税务报表 | `window.Api` 存在 | `bundle/old-api.min.js` |

所以在 umi 页面里 `Object.keys(window.Api)` 会拿到 `undefined`，不是页面坏了。要找静态页的接口契约，读 `old-api.min.js`。

## 产物

| 文件 | 内容 |
|---|---|
| `api-map.json` | umi 侧 906 个接口、159 个 controller。字段：`{baseUrl, files, total, endpoints:[{path,kind,paramVar,controller,source}], controllers}` |
| `api-old.json` | old-api 侧 261 个方法，45 个 controller。字段：`{total, methods:[{name,verb,controller,fn,argCount,args,fields:[{key,fromArg,argName}]}], byController}` |
| `extract.py` | 重新生成 `api-map.json` |
| `extract_oldapi.py` | 重新生成 `api-old.json` |
| `bundle/` | 下载的前端包（umi 主包、old-api、各类 chunk） |

`api-old.json` 的 `fields` 是**按位置参数还原的字段名**，这是它最大的价值。例如：

```json
{ "name": "getJtkm_POST", "controller": "gzKmController", "argCount": 3,
  "fields": [
    {"key": "qyId",   "fromArg": 1, "argName": "t"},
    {"key": "gzkmxz", "fromArg": 2, "argName": "n"},
    {"key": "kjnd",   "fromArg": 3, "argName": "r"} ] }
```

一眼看出 `getJtkm` 的第一个参数叫 `qyId`（大写 I），而同族的 `autoSetJtkm` 叫 `qyid`。这种同名不同大小写的坑，靠试错要很久，读这里一秒。

## 用法

```bash
# 按关键词找接口
jq -r '.methods[] | select(.fn|test("xctjb";"i")) | "\(.verb) \(.controller).\(.fn) args=\(.argCount)"' scripts/api/api-old.json

# 看某个接口要传哪些字段
jq -r '.methods[] | select(.fn=="saveGzXctjb") | .fields[] | "\(.key) ← 参数\(.fromArg)"' scripts/api/api-old.json

# umi 侧按 controller 找
jq -r '.controllers["salary-gzkm-controller"]' scripts/api/api-map.json
```

## 重新生成

```bash
python3 scripts/api/extract.py
python3 scripts/api/extract_oldapi.py
```

## umi 侧覆盖缺口

`api-map.json` 是从主包抽的，只在**未加载的路由 chunk** 里出现的接口会 MISS。已知 MISS：

`/tax/report`、`/tax/fetchData/oneKeyFetch`、`/invoice/getInvoiceList`、`/edu/tax/declare`、`/qmjz/scjzpz`、`/salary/gz/csh`

补法是打开对应页面再从 `document.querySelectorAll('script[src]')` 抓增量 chunk 下载解析。主包本身不含 async chunk 名（webpack runtime 动态拼接，`grep '.async.js' umi.js` 为 0 条）。

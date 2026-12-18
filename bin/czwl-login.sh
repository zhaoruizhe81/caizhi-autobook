#!/bin/bash
# 登录包装器：账号密码只来自 scripts/account.json
# 用法: czwl-login.sh [force]        force = 即使已是本号也退出重登
# 前置: 浏览器已用 .playwright/cli.config.json 打开（playwright-cli open ... --persistent --config=...）
set -u
cd "$(dirname "$0")/.."
[ "${1:-}" = force ] && CFG='{"force":true}' || CFG='{}'
CFG=$(python3 scripts/acct.py login-cfg "$CFG") || exit 2
python3 scripts/build.py --cfg "$CFG" scripts/czwl-login.js /tmp/czwl-login.gen.js || exit 2
perl -e 'alarm shift; exec @ARGV' 300 playwright-cli --raw run-code --filename=/tmp/czwl-login.gen.js

#!/bin/bash
# 只读探针包装器：账号字段并入 cfg → build 注入 → playwright-cli run-code
# 用法: czwl-probe.sh <whoami|mods|score> [cfg JSON] [超时秒=120]
#   whoami  当前登录的是谁（name/phone/userId/schoolId）
#   mods    模块任务清单（解锁/注册状态），默认查 初级/中级/高级
#   score   账套成绩（唯一正式口径 account/list）
set -u
cd "$(dirname "$0")/.."
P="${1:-}"; CFG="${2:-"{}"}"; T="${3:-120}"
case "$P" in
  whoami|mods|score) ;;
  *) echo "用法: czwl-probe.sh <whoami|mods|score> [cfg JSON] [超时秒]" >&2; exit 2 ;;
esac
CFG=$(python3 scripts/acct.py merge "$CFG") || exit 2
GEN="/tmp/czwl-probe-$P.gen.js"
python3 scripts/build.py --cfg "$CFG" "scripts/probe/acct-$P.js" "$GEN" || exit 2
perl -e 'alarm shift; exec @ARGV' "$T" playwright-cli --raw run-code --filename="$GEN"

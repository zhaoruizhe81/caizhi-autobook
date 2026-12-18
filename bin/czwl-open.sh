#!/bin/bash
# 开任务包装器：gate 锁检查 → build（注入 cfg）→ czwl-open-task.js
# 用法: czwl-open.sh '<cfg JSON>' [超时秒=300]
# 退出码: 3=全局锁（上一单低于 60 分未复盘）  2=构建失败  其余=脚本自身退出码
set -u
cd "$(dirname "$0")/.."
CFG="${1:-"{}"}"; T="${2:-300}"
GEN=/tmp/czwl-open.gen.js
python3 scripts/gate.py assert-open || exit 3
CFG=$(python3 scripts/acct.py merge "$CFG") || exit 2
python3 scripts/build.py --cfg "$CFG" scripts/czwl-open-task.js "$GEN" || exit 2
perl -e 'alarm shift; exec @ARGV' "$T" playwright-cli --raw run-code --filename="$GEN"

#!/bin/bash
# 单步骤执行器：gate 锁检查 → build.py（含 G-SRC 静态门）→ playwright-cli run-code → gate ingest
# 用法: czwl-step.sh <步骤.js> <cfg JSON> [超时秒=240]
# 退出码: 2=静态门拦下  3=全局锁  142=超时  其余=脚本自身退出码
set -u
cd "$(dirname "$0")/.."
JS="$1"; CFG="${2:-"{}"}"; T="${3:-240}"
GEN=/tmp/czwl-gen.js
OUTF="${CZWL_OUT:-/tmp/czwl-last.out}"
python3 scripts/gate.py assert-open || exit 3
CFG=$(python3 scripts/acct.py merge "$CFG") || exit 2
python3 scripts/build.py --cfg "$CFG" "$JS" "$GEN" || exit 2
perl -e 'alarm shift; exec @ARGV' "$T" playwright-cli --raw run-code --filename="$GEN" > "$OUTF" 2>&1
RC=$?
cat "$OUTF"
python3 scripts/gate.py ingest "$OUTF" || true
exit $RC

#!/usr/bin/env python3
"""CZWL gate —— 把文字红线变成硬门（静态门 + shell 层状态机）。

子命令:
  check-src <file>               静态门 G-SRC（build.py 构建时也会自动调用 src_check）
  assert-open                    全局锁检查：有 LOCK.json 或未闭环实例 → exit 3
  ingest <stdout文件>            从 run-code 输出提取 gate 证据/分数，落盘 tasks/_gates/
  status                         列出 tasks/_gates 状态
  unlock --review F --reason R   复盘后解锁：清页面 __czwl_lock + 删 LOCK.json（需浏览器开着）

门与文字红线的对照见 scripts/GATES.md。
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent          # scripts/
GATES = ROOT / 'tasks' / '_gates'
LOCK = GATES / 'LOCK.json'
UNLOCK_LOG = GATES / 'unlock-log.jsonl'
UNLOCK_PROBE = ROOT / 'gate' / 'unlock.probe.js'
MIN_SCORE = 60

RE_DONE = re.compile(r"""OUT\.result\s*=[^;\n]*['"](DONE|COMPLETED)['"]""")
RE_FORCE = re.compile(r'cursorNext\(\{.*?\}\)', re.S)
RE_GATE_ERR = re.compile(r'GATE_[A-Z_]+')


def now():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')


def write_json(p, obj):
    GATES.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=1))


def src_check(text):
    """静态门 G-SRC：只检查带 LIB 占位的步骤源码（内联前），返回错误列表。"""
    errs = []
    if '/*__CZWL_LIB__*/' not in text:
        return errs
    if 'DONE_PARTIAL' in text:
        errs.append('禁用结果值 DONE_PARTIAL：降级 = 失败。要么修到 DONE，要么 throw。')
    if re.search(r'tax/declare', text) and 'declareGate(' not in text:
        errs.append('申报只能走 declareGate(cfg)：强制 predeclare + hook 许可 + 读回断言 + 签发证据。禁止手写申报请求。')
    if 'usertask/complete/task' in text and 'gateSubmit(' not in text:
        errs.append('交卷只能走 gateSubmit(cfg)：申报证据校验 + 申报态复核 + 查分 + 低于 60 分全局锁。')
    if 'cursorNext(' in text:
        forced = [m.group(0) for m in RE_FORCE.finditer(text) if re.search(r'force\s*:\s*true', m.group(0))]
        if not RE_DONE.search(text) and not forced:
            errs.append('推游标前必须能设 OUT.result = DONE|COMPLETED（运行时 cursorNext 会拦）。'
                        '确属平台缺陷需要修游标：cursorNext({ force: true, reason: "<书面理由>" })。')
        for seg in forced:
            if not re.search(r'reason\s*:', seg):
                errs.append('cursorNext 的 force: true 必须带 reason: "<书面理由>"。')
    return errs


def cmd_check_src(path):
    errs = src_check(pathlib.Path(path).read_text())
    if errs:
        sys.stderr.write('[GATE] 源码未通过静态门：%s\n' % path)
        for e in errs:
            sys.stderr.write('  - %s\n' % e)
        return 2
    print('GATE_SRC_OK')
    return 0


def cmd_assert_open():
    GATES.mkdir(parents=True, exist_ok=True)
    if LOCK.exists():
        try:
            lk = json.loads(LOCK.read_text())
        except ValueError:
            lk = {}
        sys.stderr.write('[gate] GATE_LOCK 全局锁：%s 得分 %s（低于 %s 分）。\n'
                         % (lk.get('taskName') or lk.get('userTaskId'), lk.get('score'), MIN_SCORE))
        sys.stderr.write('       先写复盘（根因 + 守卫怎么补强），再解锁：\n')
        sys.stderr.write('       python3 scripts/gate.py unlock --review scripts/tasks/_reviews/<文件>.md --reason "<一句话>"\n')
        return 3
    for p in sorted(GATES.glob('*.json')):
        if p.name == 'LOCK.json':
            continue
        try:
            rec = json.loads(p.read_text())
        except ValueError:
            continue
        if rec.get('state') in ('SUBMITTED', 'LOCKED'):
            sys.stderr.write('[gate] 实例 %s 状态 %s 未闭环：%s\n' % (rec.get('userTaskId'), rec.get('state'), p))
            return 3
    print('GATE_OPEN')
    return 0


def cmd_ingest(path):
    try:
        t = pathlib.Path(path).read_text(errors='replace')
    except OSError as e:
        print('[gate] ingest 读不到输出文件：%s' % e)
        return 0
    codes = sorted(set(RE_GATE_ERR.findall(t)))
    if codes:
        print('[gate] 步骤被门拦下：%s（按报错里的修法处理，不许绕）' % ', '.join(codes))
    i, j = t.find('{'), t.rfind('}')
    if i < 0 or j <= i:
        return 0
    try:
        obj = json.loads(t[i:j + 1])
    except ValueError as e:
        print('[gate] ingest：输出不是完整 JSON（%s），不落盘' % e)
        return 0
    g = obj.get('gate') or {}
    dec = (g.get('declare') or {}).get('declared')
    sub = g.get('submit')
    ut = str((dec or {}).get('userTaskId') or (sub or {}).get('userTaskId') or '')
    if not ut:
        return 0
    rec_path = GATES / ('%s.json' % ut)
    rec = {}
    if rec_path.exists():
        try:
            rec = json.loads(rec_path.read_text())
        except ValueError:
            rec = {}
    rec.update({'userTaskId': ut, 'at': now()})
    if dec:
        rec['state'] = 'DECLARED'
        rec['evidence'] = {k: dec.get(k) for k in ('qyid', 'ztdm', 'kjnd', 'kjqj', 'sbsz', 'idempotent', 'at')}
        rec['overrides'] = ((dec.get('pd') or {}).get('overrides')) or []
    if sub:
        score = sub.get('score')
        locked = bool(sub.get('locked')) or score is None or float(score) < MIN_SCORE
        rec.update({'state': 'LOCKED' if locked else 'SCORED', 'score': score,
                    'cw': sub.get('cw'), 'sw': sub.get('sw'), 'taskName': sub.get('taskName') or rec.get('taskName') or ''})
        if locked:
            write_json(LOCK, {'userTaskId': ut, 'taskName': rec['taskName'], 'score': score,
                              'cw': sub.get('cw'), 'sw': sub.get('sw'), 'at': now(), 'min': MIN_SCORE})
    write_json(rec_path, rec)
    print('[gate] %s -> %s%s' % (ut, rec.get('state'), (' %s 分' % rec.get('score')) if sub else ''))
    return 0


def cmd_status():
    if not GATES.exists():
        print('GATES_DIR_MISSING %s' % GATES)
        return 0
    lk = json.loads(LOCK.read_text()) if LOCK.exists() else None
    print('LOCK: %s' % (json.dumps(lk, ensure_ascii=False) if lk else '无'))
    for p in sorted(GATES.glob('*.json')):
        if p.name == 'LOCK.json':
            continue
        try:
            r = json.loads(p.read_text())
        except ValueError:
            continue
        print('%s  %-9s  score=%s  cw=%s sw=%s  %s' % (r.get('userTaskId'), r.get('state'), r.get('score'),
                                                    r.get('cw'), r.get('sw'), r.get('taskName') or ''))


def cmd_unlock(review, reason):
    if not review or not pathlib.Path(review).is_file() or pathlib.Path(review).stat().st_size < 200:
        print('[gate] unlock 被拒：必须先写复盘文件（不少于 200 字节）：--review <复盘文件>')
        return 2
    if not reason or len(reason.strip()) < 8:
        print('[gate] unlock 被拒：--reason 至少 8 个字')
        return 2
    if not LOCK.exists():
        print('[gate] 没有全局锁，无需解锁')
        return 0
    try:
        r = subprocess.run(['playwright-cli', '--raw', 'run-code', '--filename', str(UNLOCK_PROBE)],
                           capture_output=True, text=True, timeout=240)
    except (OSError, subprocess.TimeoutExpired) as e:
        print('[gate] 解锁探针跑不起来：%s' % e)
        return 4
    out = (r.stdout or '') + (r.stderr or '')
    if r.returncode != 0 or '"ok":true' not in out.replace(' ', ''):
        print('[gate] 页面锁没清干净，全局锁保留。需要浏览器开着：\n'
              '       playwright-cli open http://student.caizhiweilai.com/home --persistent --config=.playwright/cli.config.json\n' + out[-400:])
        return 4
    lk = json.loads(LOCK.read_text()) if LOCK.exists() else {}
    rec_path = GATES / ('%s.json' % lk.get('userTaskId'))
    if rec_path.exists():
        try:
            rec = json.loads(rec_path.read_text())
            rec['state'] = 'REVIEWED'
            rec['review'] = {'file': str(review), 'reason': reason, 'at': now()}
            write_json(rec_path, rec)
        except ValueError:
            pass
    LOCK.unlink(missing_ok=True)
    with UNLOCK_LOG.open('a') as f:
        f.write(json.dumps({'at': now(), 'userTaskId': lk.get('userTaskId'), 'score': lk.get('score'),
                            'review': str(review), 'reason': reason}, ensure_ascii=False) + '\n')
    print('[gate] 已解锁：%s（复盘 %s）' % (lk.get('userTaskId'), review))
    return 0


def main():
    ap = argparse.ArgumentParser(description='CZWL gate')
    sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('check-src'); a.add_argument('file')
    sub.add_parser('assert-open')
    a = sub.add_parser('ingest'); a.add_argument('file')
    sub.add_parser('status')
    a = sub.add_parser('unlock'); a.add_argument('--review', required=True); a.add_argument('--reason', required=True)
    ns = ap.parse_args()
    if ns.cmd == 'check-src':
        sys.exit(cmd_check_src(ns.file))
    if ns.cmd == 'assert-open':
        sys.exit(cmd_assert_open())
    if ns.cmd == 'ingest':
        sys.exit(cmd_ingest(ns.file))
    if ns.cmd == 'status':
        sys.exit(cmd_status())
    if ns.cmd == 'unlock':
        sys.exit(cmd_unlock(ns.review, ns.reason))


if __name__ == '__main__':
    main()

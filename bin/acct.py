#!/usr/bin/env python3
"""当前操作账号（scripts/account.json）的读取工具。

用法:
  acct.py show                    脱敏打印账号档案
  acct.py get <key>               打印单个字段
  acct.py merge '<cfg JSON>'      把 phone/orgId/schoolId/classId/userId 并入 cfg（cfg 已有非空值优先）
  acct.py login-cfg '<cfg JSON>'  生成 czwl-login.js 的 cfg（phone/password + 输入 cfg 的其他键）

account.json 不存在、或 cfg 不是 JSON 对象时，merge / login-cfg 原样输出输入串，不阻断调用方。
"""
import json
import sys
from pathlib import Path

ACC = Path(__file__).resolve().parent / 'account.json'
MERGE_KEYS = ('phone', 'orgId', 'schoolId', 'classId', 'userId')


def load():
    try:
        return json.loads(ACC.read_text(encoding='utf-8'))
    except Exception:
        return None


def parse_obj(s):
    try:
        v = json.loads(s) if s else {}
    except Exception:
        return None
    return v if isinstance(v, dict) else None


def dumps(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def main(argv):
    cmd = argv[1] if len(argv) > 1 else 'show'
    acc = load()
    if cmd == 'show':
        if acc is None:
            print('account.json 不存在或不可解析: %s' % ACC)
            return 1
        hide = dict(acc)
        if hide.get('password'):
            hide['password'] = str(hide['password'])[:2] + '***'
        for k in sorted(hide):
            print('%-10s %s' % (k, hide[k]))
        return 0
    if cmd == 'get':
        if acc is None or len(argv) < 3 or argv[2] not in acc:
            return 1
        print(acc[argv[2]])
        return 0
    if cmd == 'merge':
        s = argv[2] if len(argv) > 2 else '{}'
        cfg = parse_obj(s)
        if cfg is None or acc is None:
            print(s)
            return 0
        for k in MERGE_KEYS:
            v = acc.get(k)
            if v in (None, ''):
                continue
            if cfg.get(k) in (None, ''):
                cfg[k] = v
        print(dumps(cfg))
        return 0
    if cmd == 'login-cfg':
        s = argv[2] if len(argv) > 2 else '{}'
        cfg = parse_obj(s)
        if cfg is None or acc is None:
            print(s)
            return 0
        out = {k: v for k, v in cfg.items() if k not in ('phone', 'password')}
        if acc.get('phone'):
            out['phone'] = acc['phone']
        if acc.get('password'):
            out['password'] = acc['password']
        print(dumps(out))
        return 0
    sys.stderr.write(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv))

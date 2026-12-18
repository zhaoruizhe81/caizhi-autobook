#!/usr/bin/env python3
"""解析 old-api.min.js（账套静态页的 window.Api 定义），抽出方法名 → 参数契约。

这个文件比 umi bundle 更有价值：它把每个接口的入参字段名和位置参数都写死在
`gzKmController.getJtkm({qyId:t, gzkmxz:n, kjnd:r})` 这种调用里，
所以能直接还原「第 1 个参数 = qyId」的对应关系，不用猜。

用法:
  python3 scripts/api/extract_oldapi.py [old-api.min.js] [-o scripts/api/api-old.json]
"""
import json
import pathlib
import re
import sys

MEMBER_RE = re.compile(r'(\w+)_(POST|GET)\s*:\s*function\s*\(([^)]*)\)\s*\{')
CTL_CALL_RE = re.compile(r'(\w+)\.(\w+Controller)\.(\w+)\s*\(\s*\{([^{}]*)\}')
ARG_OBJ_RE = re.compile(r'([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w$]*)')


def parse(path: pathlib.Path):
    s = path.read_text(encoding='utf-8', errors='ignore')
    rows = []
    for m in MEMBER_RE.finditer(s):
        name, verb, params = m.group(1), m.group(2), m.group(3)
        body = s[m.end():m.end() + 400]
        mc = CTL_CALL_RE.search(body)
        if not mc:
            continue
        _svc, ctl, fn, argstr = mc.group(1), mc.group(2), mc.group(3), mc.group(4)
        args = [a.strip() for a in params.split(',') if a.strip()]
        fields = []
        for fm in ARG_OBJ_RE.finditer(argstr):
            key, val = fm.group(1), fm.group(2)
            # val 是位置参数名，映射回它的序号
            try:
                idx = args.index(val)
            except ValueError:
                idx = None
            fields.append({'key': key, 'fromArg': idx, 'argName': val})
        rows.append({
            'name': name,
            'verb': verb,
            'controller': ctl.replace('Controller', ''),
            'fn': fn,
            'argCount': len(args),
            'args': args,
            'fields': fields,
        })
    return rows


def main():
    args = sys.argv[1:]
    src = pathlib.Path(args[0]) if args and not args[0].startswith('-') else pathlib.Path('scripts/api/bundle/old-api.min.js')
    out = pathlib.Path('scripts/api/api-old.json')
    if '-o' in args:
        out = pathlib.Path(args[args.index('-o') + 1])
    if not src.exists():
        sys.exit('missing %s' % src)

    rows = parse(src)
    data = {
        'source': src.name,
        'total': len(rows),
        'methods': rows,
        'byController': {},
    }
    for r in rows:
        data['byController'].setdefault(r['controller'], []).append(r['name'])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print('methods=%d controllers=%d -> %s' % (len(rows), len(data['byController']), out))


if __name__ == '__main__':
    main()

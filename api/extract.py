#!/usr/bin/env python3
"""从云账房 umi bundle 抽出全部后端接口，生成接口→controller 映射表。

用法:
  python3 scripts/api/extract.py [bundle 目录] [-o 输出 json]

输入目录里放下载好的 *.js（umi.b0a80f50.js 及按页面补抓的 *.async.js）。
每个文件会被扫描 r.<x>("<path>", <paramVar>, {}, {controllerName: <var>}) 形态的调用。

输出结构:
  {
    "baseUrl": "/api/fintax/application/dz",
    "endpoints": [
      {"path":"/salary/gzkm/autoSetJtkm","kind":"e","paramVar":"e.request",
       "controller":"gz-km-controller","source":"umi.b0a80f50.js"}
    ],
    "controllers": {"gz-km-controller": ["/salary/gzkm/autoSetJtkm", ...]}
  }
"""
import json
import pathlib
import re
import sys

BASE_URL = '/api/fintax/application/dz'

# r.e("/path", param, {}, {serverInfo: x, controllerName: el})
CALL_RE = re.compile(
    r'\br\.([a-z])\("(/[a-zA-Z0-9_/{}.\-]+)"\s*,\s*([A-Za-z0-9_.]+)')
# el="gz-km-controller"
CTL_ASSIGN_RE = re.compile(r'([A-Za-z_$][\w$]*)\s*=\s*"([a-z0-9][a-z0-9\-]*-(?:controller|service))"')
CTL_USE_RE = re.compile(r'controllerName\s*:\s*([A-Za-z_$][\w$]*)')


def scan(path: pathlib.Path):
    text = path.read_text(encoding='utf-8', errors='ignore')
    var2ctl = dict(CTL_ASSIGN_RE.findall(text))
    rows = []
    for m in CALL_RE.finditer(text):
        kind, url, pvar = m.group(1), m.group(2), m.group(3)
        tail = text[m.end():m.end() + 260]
        mu = CTL_USE_RE.search(tail)
        ctl = var2ctl.get(mu.group(1), '') if mu else ''
        rows.append({
            'path': url,
            'kind': kind,
            'paramVar': pvar,
            'controller': ctl,
            'source': path.name,
        })
    return rows


def main():
    args = sys.argv[1:]
    src = pathlib.Path(args[0]) if args and not args[0].startswith('-') else pathlib.Path('scripts/api/bundle')
    out = pathlib.Path('scripts/api/api-map.json')
    if '-o' in args:
        out = pathlib.Path(args[args.index('-o') + 1])

    files = sorted(src.glob('*.js'))
    if not files:
        sys.exit('no *.js in %s' % src)

    merged = {}
    for f in files:
        for r in scan(f):
            key = r['path']
            old = merged.get(key)
            # 同一 path 出现在多个 chunk 时，优先保留带 controller 的那条
            if not old or (not old['controller'] and r['controller']):
                merged[key] = r
            elif old['controller'] == r['controller'] and old['source'] != r['source']:
                old.setdefault('alsoIn', []).append(r['source'])

    endpoints = sorted(merged.values(), key=lambda x: x['path'])
    controllers = {}
    for e in endpoints:
        controllers.setdefault(e['controller'] or '(unknown)', []).append(e['path'])

    data = {
        'baseUrl': BASE_URL,
        'files': [f.name for f in files],
        'total': len(endpoints),
        'endpoints': endpoints,
        'controllers': controllers,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print('files=%d endpoints=%d controllers=%d -> %s'
          % (len(files), len(endpoints), len(controllers), out))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""预处理 run-code 脚本：内联 lib 片段 + 注入 CONFIG。

用法:
  build.py [--cfg '<json>'] [--cfg-file f.json] SRC.js [OUT.js]

- /*__CZWL_LIB__*/     -> scripts/lib/*.js 按文件名排序串联内联
- /*__CZWL_CONFIG__*/  -> "k": v, 条目（追加进步骤文件的 CONFIG 对象字面量，后键覆盖前键）
不传 OUT.js 则输出到 stdout。
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent


def cfg_entries(cfg):
    return '\n'.join(
        '%s: %s,' % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False))
        for k, v in cfg.items())


def main():
    args = sys.argv[1:]
    cfg = {}
    src = None
    out = None
    i = 0
    while i < len(args):
        if args[i] == '--cfg':
            cfg.update(json.loads(args[i + 1]))
            i += 2
        elif args[i] == '--cfg-file':
            cfg.update(json.loads(pathlib.Path(args[i + 1]).read_text()))
            i += 2
        elif src is None:
            src = pathlib.Path(args[i])
            i += 1
        elif out is None:
            out = pathlib.Path(args[i])
            i += 1
        else:
            sys.exit('too many args')
    if src is None:
        sys.exit('usage: build.py [--cfg JSON] [--cfg-file f.json] SRC.js [OUT.js]')

    text = src.read_text()
    # 静态门 G-SRC：内联前检查步骤源码，不过就不生成（exit 2）
    sys.path.insert(0, str(ROOT))
    from gate import src_check
    errs = src_check(text)
    if errs:
        sys.stderr.write('[GATE] 源码未通过静态门：%s\n' % src)
        for e in errs:
            sys.stderr.write('  - %s\n' % e)
        sys.stderr.write('  门的说明与逃生口见 scripts/GATES.md；撞门按提示修脚本，不许绕。\n')
        sys.exit(2)
    lib = sorted((ROOT / 'lib').glob('*.js'))
    libjs = '\n'.join('// ==== lib/%s ====\n%s' % (p.name, p.read_text()) for p in lib)
    text = text.replace('/*__CZWL_LIB__*/', libjs)
    text = text.replace('/*__CZWL_CONFIG__*/', cfg_entries(cfg))
    if out:
        out.write_text(text)
    else:
        sys.stdout.write(text)


if __name__ == '__main__':
    main()

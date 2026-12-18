#!/usr/bin/env python3
"""一次性迁移（gate 上线用，跑一次即可）：scripts/gate/migrate_once.py [--apply]

1. steps/ 下结果字面量 'DONE_PARTIAL' -> 'FAILED'（运行时 cursor 门保证 FAILED 推不了游标）
2. 「await cursorNext(); 下一行才设 OUT.result='DONE'」互换顺序（运行时门要求先 DONE 再 next）
每个改动文件跑 node --check。默认只预演，--apply 才落盘。打印统计。
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent   # scripts/
RE_NEXT = re.compile(r"^(\s*)await cursorNext\(\);\s*$")
RE_IF = re.compile(r"^(\s*)if \(.*\) await cursorNext\(\);\s*$")
RE_DONE = re.compile(r"^(\s*)OUT\.result = '(DONE|COMPLETED)';\s*$")


def migrate_text(t):
    """返回 (新文本, 替换数, 互换数, 条件式互换位置列表)。"""
    n_sub = t.count("'DONE_PARTIAL'")
    t = t.replace("'DONE_PARTIAL'", "'FAILED'")
    lines = t.split('\n')
    out, i, n_swap, conds = [], 0, 0, []
    while i < len(lines):
        ln = lines[i]
        m = RE_NEXT.match(ln) or RE_IF.match(ln)
        if m:
            j = i + 1
            while j < len(lines) and lines[j].strip() == '':
                j += 1
            d = RE_DONE.match(lines[j]) if j < len(lines) else None
            if d and d.group(1) == m.group(1):
                out.append(lines[j])
                if RE_IF.match(ln):
                    conds.append(i + 1)
                n_swap += 1
                for k in range(i + 1, j):
                    out.append(lines[k])
                i = j
                i += 1
                continue
        out.append(ln)
        i += 1
    return '\n'.join(out), n_sub, n_swap, conds


def main():
    apply = '--apply' in sys.argv
    files = n_sub = n_swap = 0
    conds = []
    bad = []
    for p in sorted((ROOT / 'tasks').glob('*/steps/*.js')):
        src = p.read_text()
        new, a, b, c = migrate_text(src)
        if new == src:
            continue
        files += 1; n_sub += a; n_swap += b
        conds += ['%s:%d' % (p.relative_to(ROOT.parent), k) for k in c]
        if apply:
            p.write_text(new)
            r = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
            if r.returncode != 0:
                bad.append('%s\n%s' % (p, r.stderr[:300]))
    print('%s 文件 %d 个：DONE_PARTIAL->FAILED %d 处，next/DONE 互换 %d 处' % ('已应用' if apply else '预演', files, n_sub, n_swap))
    if conds:
        print('条件式互换（需人工确认条件不依赖推进结果）：\n  ' + '\n  '.join(conds))
    for x in bad:
        print('SYNTAX_FAIL ' + x)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())

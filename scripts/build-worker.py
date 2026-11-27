#!/usr/bin/env python3
"""Собирает сайт (index.html, css/, js/) в один Cloudflare Worker: dist/worker.mjs.
Запуск из корня репозитория:  python3 scripts/build-worker.py  затем  npx wrangler deploy
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.js': 'application/javascript; charset=utf-8'}

files = {}
for top in ['index.html', 'css', 'js']:
    path = os.path.join(ROOT, top)
    walk = [(ROOT, [], [top])] if os.path.isfile(path) else os.walk(path)
    for dp, _, fs in walk:
        for f in fs:
            ext = os.path.splitext(f)[1]
            if ext not in TYPES:
                continue
            p = os.path.join(dp, f)
            rel = '/' + os.path.relpath(p, ROOT).replace(os.sep, '/')
            files[rel] = {'b': open(p, encoding='utf-8').read(), 't': TYPES[ext]}
files['/'] = files['/index.html']

src = 'const FILES = ' + json.dumps(files, ensure_ascii=False) + """;
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const f = FILES[url.pathname] || FILES['/'];
    const isHtml = f.t.startsWith('text/html');
    return new Response(f.b, { headers: {
      'content-type': f.t,
      'cache-control': isHtml ? 'public, max-age=300' : 'public, max-age=86400',
      'x-content-type-options': 'nosniff'
    }});
  }
};
"""
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', 'worker.mjs')
open(out, 'w', encoding='utf-8').write(src)
print('OK:', out, os.path.getsize(out), 'байт')

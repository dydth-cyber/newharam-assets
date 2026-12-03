import re, subprocess, os, sys
os.makedirs('dist', exist_ok=True)
r = subprocess.run(['npx','esbuild','src/main.js','--bundle','--minify','--format=iife','--target=es2020','--loader:.json=json','--outfile=dist/app.js','--legal-comments=none'],capture_output=True,text=True)
print(r.stdout[-500:], r.stderr[-2000:])
if r.returncode: sys.exit(1)
t = open('template.html').read()
css = re.search(r'<style>(.*?)</style>', t, re.S).group(1)
open('dist/style.css','w').write(css)
head = t.split('<style>')[0]
html = head + '<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<canvas id="c"></canvas>\n<script>window.NH_ASSET_BASE = window.NH_ASSET_BASE || "../";</script>\n<script src="app.js"></script>\n</body>\n</html>\n'
open('dist/index.html','w').write(html)
import time
open('dist/version.txt','w').write(time.strftime('%Y%m%d%H%M%S'))
print('app.js', os.path.getsize('dist/app.js')//1024, 'KB')

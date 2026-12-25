import sys,json,base64,http.server,threading,functools,time,os
from playwright.sync_api import sync_playwright
os.makedirs('out',exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='.'));threading.Thread(target=s.serve_forever,daemon=True).start()
open('i.html','w').write('<script type="importmap">{"imports":{"three":"./node_modules/three/build/three.module.js","three/addons/":"./node_modules/three/examples/jsm/"}}</script><script type="module" src="scene.js"></script>')
q=float(os.environ.get('Q','1'));J=json.load(open('jobs.json'));w=sys.argv[1:] or list(J)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n in w:
        j=J[n];g=b.new_page();g.on('console',lambda m:print('  ',m.text[:200]) if m.type in('error',) else None);g.on('pageerror',lambda e:print('ERR',e));g.goto(f'http://127.0.0.1:{s.server_address[1]}/i.html');g.wait_for_function('window.ok');t=time.time()
        o={**j['o'],'n':max(4,int(j['o'].get('n',32)*float(os.environ.get('N','1'))))};g.set_default_timeout(0);r=g.evaluate('([n,w,h,o])=>window.ready(n,w,h,o)',[j.get('s',n),int(j['w']*q),int(j['h']*q),o]);open(f'out/{n}.png','wb').write(base64.b64decode(r['png'].split(',')[1]));print(n,round(time.time()-t,1),'s',json.dumps(r['pr'],ensure_ascii=False),flush=True);g.close()

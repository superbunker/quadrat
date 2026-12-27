# Does a new build draw exactly what an old one did? python3 src/exact.py /full/path/old.html /full/path/new.html [seeds]
# Needs: pip install playwright && playwright install chromium
# Pictures of every style, relatives, bred children, every finish, and SVGs.
import sys,json
from playwright.sync_api import sync_playwright
N=int(sys.argv[3]) if len(sys.argv)>3 else 240
J=r'''N=>{const Q=Quadrat,H=d=>{let h=0;for(let i=0;i<d.length;i++)h=Math.imul(h,31)+(typeof d==='string'?d.charCodeAt(i):d[i])|0;return h},o=[];let ms=0;
for(let i=0;i<N;i++){let q={seed:'exact '+i,style:i%7?Q.STYLES[i%6]:undefined};if(i%4===1)q={seed:'exact '+i+' alt '+(i*37)};if(i%4===2)q={seed:Q.breed(Q.settle({seed:'exact '+(i-1)}),Q.settle({seed:'exact '+(i*3)}),i)};q.finish=i%3?'flat':Q.FINISHES[(i/3|0)%Q.FINISHES.length];const t=performance.now(),P=Q.plan(q);ms+=performance.now()-t;o.push(q.finish+' '+P.style+' '+q.seed+' '+H(Q.print(P,90).data)+(i%8?'':' svg '+H(Q.svg(q).replace(/<desc>.*?<\/desc>/s, ''))))}return [o,ms/N]}'''
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); g.on('pageerror',lambda e:print('ERR',e)); R=[]
    for f in sys.argv[1:3]: g.goto('file://'+f); r,ms=g.evaluate(J,N); R.append(r); print(f,'plan mean %.0f ms'%ms)
D=[(x,y) for x,y in zip(*R) if x!=y]; print('different:',len(D),'of',N); [print('  ',x[:110],'|',y[-24:]) for x,y in D[:8]]

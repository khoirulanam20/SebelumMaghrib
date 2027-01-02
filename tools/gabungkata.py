# selesaikan bentrokan per kata: python gabungkata.py  (di dalam repo yang sedang cherry-pick)
import subprocess as P,re,os,tempfile,sys
g=lambda *a:P.run(['git',*a],capture_output=True)
sisa=0
for f in g('diff','--name-only','--diff-filter=U').stdout.decode().split('\n'):
    if not f: continue
    d=tempfile.mkdtemp(); n=[]
    for k in (2,1,3):
        t=g('show',f':{k}:{f}').stdout.decode('utf-8').replace('\r\n','\n'); t=re.findall(r"\w+|\n|[^\w\n]",t)
        p=os.path.join(d,str(k)); open(p,'w',encoding='utf-8',newline='').write(''.join(('<NL>' if x=='\n' else x)+'\n' for x in t)); n.append(p)
    r=P.run(['git','merge-file','-p','--diff3',*n],capture_output=True); o=r.stdout.decode('utf-8')
    if r.returncode:
        sisa+=1; print('SISA',f,r.returncode)
        for m in re.finditer(r'<<<<<<< .*?\n(.*?)\|\|\|\|\|\|\| .*?\n(.*?)=======\n(.*?)>>>>>>> .*?\n',o,re.S):
            J=lambda s:s.replace('\n','').replace('<NL>','\n'); print('--- KITA:',J(m[1])[:700],'\n--- DASAR:',J(m[2])[:400],'\n--- MEREKA:',J(m[3])[:700])
        continue
    crlf=b'\r\n' in open(f,'rb').read(); o=''.join('\n' if x=='<NL>' else x for x in o.split('\n'))
    open(f,'w',encoding='utf-8',newline='').write(o.replace('\n','\r\n') if crlf else o); g('add',f); print('beres',f)
sys.exit(sisa)

# Copies the lesson code shown before each <LiveDemo> tag into docs/.vitepress/demos.
# Run it after changing the code in a lesson: python tools/extract-demos.py
import re,glob,os,shutil
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE=ROOT+'/docs/.vitepress/demos'
shutil.rmtree(SITE,1);os.makedirs(SITE)
n=0
for f in sorted(glob.glob(ROOT+'/docs/module-*/*.md')):
    t=open(f).read();L=re.search(r'lesson-(\d+)',f).group(1);files={}
    if '-58' in f: t=t.replace('<LiveDemo name="l58-1/App" />','',1)+'\n<LiveDemo name="l58-1/App" />\n'
    if int(L)<45: continue
    for m in re.finditer(r'```(?:tsx?|css)\n(?:// |/\* )src/([\w.]+)[^\n]*\n(.*?)```|<LiveDemo name="([\w-]+)/(\w+)" />',t,re.S):
        if m.group(1): files[m.group(1)]=m.group(2)
        else:
            assert m.group(4)+'.tsx' in files,(f,m.group(0));n+=1
            for root in (SITE,):
                d=f'{root}/{m.group(3)}';os.makedirs(d)
                for k,v in files.items():
                    if root==SITE:
                        if '.test.' in k: continue
                        v=re.sub(r'import "\./[\w.]+\.css";\n','',v)
                    open(f'{d}/{k}','w').write(v)
print(n,'demos')

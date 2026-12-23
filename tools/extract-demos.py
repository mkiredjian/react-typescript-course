# Copies the lesson code shown before each <LiveDemo> tag into docs/.vitepress/demos,
# and the code before each <DemoFrame> tag into frames/demos.
# Run it after changing the code in a lesson: python tools/extract-demos.py
import re,glob,os,shutil
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE=ROOT+'/docs/.vitepress/demos'
FRAMES=ROOT+'/frames/demos'
for d in (SITE,FRAMES): shutil.rmtree(d,1);os.makedirs(d)
def needed(files,entry):
    seen=set();todo=[entry]
    while todo:
        k=todo.pop()
        if k in seen: continue
        seen.add(k)
        for m in re.findall(r'(?:from |import |import\()"\./([\w.]+)"',files[k]):
            todo+=[c for c in (m,m+'.tsx',m+'.ts') if c in files]
    return {k:files[k] for k in seen}
n=0
shared={} # helpers of lessons 83 and 92 that later demos use again
for f in sorted(glob.glob(ROOT+'/docs/module-*/*.md'),key=lambda f:int(re.search(r'lesson-(\d+)',f).group(1))):
    t=open(f).read();L=re.search(r'lesson-(\d+)',f).group(1);files=dict(shared)
    # In project lessons the demo comes first and its code later
    for early in ('l58-1/App','l71-2/FocusTimer','l82-1/App','l91-1/CourseDemo','l103-1/ManagerDemo','l104-1/WeatherDemo','l112-1/BoardDemo','l122-1/CatalogPage'):
        tag=re.search(f'<(?:LiveDemo|DemoFrame) name="{early}"[^>]*/>',t)
        if tag: t=t.replace(tag.group(0),'',1)+'\n'+tag.group(0)
    if int(L)<45: continue
    for m in re.finditer(r'```(?:tsx?|s?css)\n(?:// |/\* )src/([\w.]+)[^\n]*\n(.*?)```|<(?:LiveDemo|(DemoFrame)) name="([\w-]+)/(\w+)"[^>]*/>',t,re.S):
        if m.group(1):
            files[m.group(1)]=m.group(2)
            if m.group(1) in ('AddressBar.tsx','DemoBrowser.tsx','server.ts','NetworkLog.tsx'): shared[m.group(1)]=m.group(2)
        else:
            assert m.group(5)+'.tsx' in files,(f,m.group(0));n+=1
            for root in (FRAMES if m.group(3) else SITE,):
                d=f'{root}/{m.group(4)}';os.makedirs(d)
                for k,v in needed(files,m.group(5)+".tsx").items():
                    if root in (SITE,FRAMES) and '.test.' in k: continue
                    if root==SITE:
                        v=re.sub(r'import "\./[\w.]+\.css";\n','',v)
                    open(f'{d}/{k}','w').write(v)
print(n,'demos')

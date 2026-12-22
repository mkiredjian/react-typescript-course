# Copies the lesson code shown before each <LiveDemo> tag into docs/.vitepress/demos.
# Run it after changing the code in a lesson: python tools/extract-demos.py
import re,glob,os,shutil
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE=ROOT+'/docs/.vitepress/demos'
shutil.rmtree(SITE,1);os.makedirs(SITE)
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
shared={} # helpers of lesson 83 that the demos of module 7 use again
for f in sorted(glob.glob(ROOT+'/docs/module-*/*.md')):
    t=open(f).read();L=re.search(r'lesson-(\d+)',f).group(1);files=dict(shared)
    # In project lessons the demo comes first and its code later
    for early in ('l58-1/App','l71-2/FocusTimer','l82-1/App','l91-1/CourseDemo'):
        tag=f'<LiveDemo name="{early}" />'
        if tag in t: t=t.replace(tag,'',1)+'\n'+tag
    if int(L)<45: continue
    for m in re.finditer(r'```(?:tsx?|css)\n(?:// |/\* )src/([\w.]+)[^\n]*\n(.*?)```|<LiveDemo name="([\w-]+)/(\w+)" />',t,re.S):
        if m.group(1):
            files[m.group(1)]=m.group(2)
            if m.group(1) in ('AddressBar.tsx','DemoBrowser.tsx'): shared[m.group(1)]=m.group(2)
        else:
            assert m.group(4)+'.tsx' in files,(f,m.group(0));n+=1
            for root in (SITE,):
                d=f'{root}/{m.group(3)}';os.makedirs(d)
                for k,v in needed(files,m.group(4)+".tsx").items():
                    if root==SITE:
                        if '.test.' in k: continue
                        v=re.sub(r'import "\./[\w.]+\.css";\n','',v)
                    open(f'{d}/{k}','w').write(v)
print(n,'demos')

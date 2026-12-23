# Copies the lesson code shown before each <LiveDemo> tag into docs/.vitepress/demos,
# and the code before each <DemoFrame> tag into frames/demos.
# Run it after changing the code in a lesson: python tools/extract-demos.py
import re,glob,os,shutil,posixpath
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
        for m in re.findall(r'(?:from |import |import\()"(\.\.?/[\w./-]+)"',files[k]):
            path=posixpath.normpath(posixpath.join(posixpath.dirname(k),m))
            todo+=[c for c in (path,path+'.tsx',path+'.ts',path+'/index.ts') if c in files]
    return {k:files[k] for k in seen}
n=0
shared={} # helpers of lessons 83 and 92 that later demos use again
for f in sorted(glob.glob(ROOT+'/docs/module-*/*.md'),key=lambda f:int(re.search(r'lesson-(\d+)',f).group(1))):
    t=open(f).read();L=re.search(r'lesson-(\d+)',f).group(1);
    # The lessons of a project continue with the files of the lesson before
    if int(L) not in (124,125,126,*range(135,143),*range(159,163),*range(164,168),*range(176,181)): files=dict(shared)
    if int(L)==163: base={}
    # Project 5 has three folders (src, server, shared), and takes over general files of Project 4
    if int(L)==175: files={f'src/{k}':v for k,v in base.items()}
    # In project lessons the demo comes first and its code later
    for early in ('l58-1/App','l71-2/FocusTimer','l82-1/App','l91-1/CourseDemo','l103-1/ManagerDemo','l104-1/WeatherDemo','l112-1/BoardDemo','l122-1/CatalogPage','l124-1/CatalogDemo','l125-1/CartDemo','l126-1/ShopDemo','l133-1/ApplicationForm','l138-1/TicketDemo','l145-1/BrokenApp','l145-2/App','l156-1/ReviewsDemo','l159-1/LoansDemo','l160-1/LibraryDemo','l162-1/LibraryApp','l164-1/AuthDemo','l165-1/TableDemo','l166-1/CrudDemo','l167-1/AdminDemo','l178-1/BoardsDemo','l179-1/TeamDemo'):
        tag=re.search(f'<(?:LiveDemo|DemoFrame) name="{early}"[^>]*/>',t)
        if tag and ' reuse' not in tag.group(0): t=t.replace(tag.group(0),'',1)+'\n'+tag.group(0)
    if int(L)<45: continue
    for m in re.finditer(r'```(?:tsx?|s?css)\n(?:// |/\* )((?:src|server|shared)/[\w./]+)[^\n]*\n(.*?)```|<(?:LiveDemo|(DemoFrame)) name="([\w-]+)/(\w+)"[^>]*/>',t,re.S):
        if m.group(1):
            name=m.group(1) if int(L)>=175 else m.group(1).removeprefix('src/')
            if int(L)<175 and not m.group(1).startswith('src/'): continue
            files[name]=m.group(2)
            if int(L)==163 and name.startswith(('ui/','lib/http','index.css')): base[name]=m.group(2)
            if name in ('AddressBar.tsx','DemoBrowser.tsx','server.ts','NetworkLog.tsx'): shared[name]=m.group(2)
        elif ' reuse' not in m.group(0): # reuse: shows a demo of another lesson
            if int(L)>=175: files[m.group(5)+'.tsx']=f'export {{ default }} from "./src/{m.group(5)}";\n'
            assert m.group(5)+'.tsx' in files,(f,m.group(0));n+=1
            for root in (FRAMES if m.group(3) else SITE,):
                d=f'{root}/{m.group(4)}';os.makedirs(d)
                for k,v in needed(files,m.group(5)+".tsx").items():
                    if root in (SITE,FRAMES) and '.test.' in k: continue
                    if root==SITE:
                        v=re.sub(r'import "\./[\w.]+\.css";\n','',v)
                    os.makedirs(posixpath.dirname(f'{d}/{k}'),exist_ok=True);open(f'{d}/{k}','w').write(v)
print(n,'demos')

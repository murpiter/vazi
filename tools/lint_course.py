"""Finds repeats, mixed alphabets and words missing from a Georgian word list. Usage, from tools/: lint_course.py WORD_LIST (one word per line)"""
import json,re,subprocess,sys,collections
ex=json.loads(subprocess.check_output(['node','dump_content.js']))
course=set(w for u in ex['units'] for w in u['words']); have=set()
dic=set(l.strip().split('/')[0] for l in open(sys.argv[1],encoding='utf8') if l.strip() and not l.strip().startswith('#'))
print('dic',len(dic),'have',len(have))
seen={};dup=[];unk=[];units=0;mixed=[];ruid=collections.defaultdict(list)
for f in 'abcd':
  for n,l in enumerate(open('course/'+f+'.txt',encoding='utf8'),1):
    l=l.rstrip('\n')
    for w in re.findall(r'\w+',l):
      if len({('L' if re.match('[a-zA-Z]',c) else 'C' if re.match('[а-яёА-ЯЁ]',c) else 'G' if 'ა'<=c<='ჰ' else 'x') for c in w}-{'x'})>1: mixed.append((f,n,w))
    if l.startswith('@'): units+=1; u=l.split('|')[1].strip()
    elif l.startswith('- '):
      for it in l.split(': ',1)[1].split('; '):
        if '=' not in it: print('BADSPLIT',f,n,it); continue
        ge,ru=it.split('=',1); ge=ge.strip()
        ru=ru.split(' # ')[0].strip().rstrip('.')
        if ge in have: dup.append((u,ge,'EXISTING'))
        elif ge in seen: dup.append((u,ge,seen[ge]))
        else: seen[ge]=u; ruid[ru].append(ge)
        for w in ge.split():
          if w not in dic: unk.append((u,w,ru))
print('units',units,'new unique',len(seen),'total',len(course))
print('MIXED',mixed); print('DUP',len(dup)); [print(' ',*d,sep=' | ') for d in dup]
print('SAME RU',[(k,v) for k,v in ruid.items() if len(v)>1])
print('UNKNOWN',len(unk)); print('; '.join(f'{w}={r}' for _,w,r in unk))

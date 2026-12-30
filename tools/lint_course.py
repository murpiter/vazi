import json,re,subprocess,sys,collections
D='/tmp/claude-0/s/607980288123/scratchpad/lex/'
ex=json.loads(subprocess.check_output(['node','dump_content.js']))
have=set(ex['words'])
dic=set(l.strip().split('/')[0] for l in open(D+'aff',encoding='utf8') if l.strip() and not l.strip().startswith('#'))
freq={l.split()[0]:int(l.split()[1]) for l in open(D+'freq_full.txt',encoding='utf8') if len(l.split())==2}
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
          if w not in dic and w not in freq: unk.append((u,w,ru))
print('units',units,'new unique',len(seen),'total',len(seen)+len(have))
print('MIXED',mixed); print('DUP',len(dup)); [print(' ',*d,sep=' | ') for d in dup]
print('SAME RU',[(k,v) for k,v in ruid.items() if len(v)>1])
print('UNKNOWN',len(unk)); print('; '.join(f'{w}={r}' for _,w,r in unk))

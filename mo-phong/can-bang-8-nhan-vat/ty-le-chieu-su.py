import json,sys
for f in sys.argv[1:]:
  rs=[json.loads(l) for l in open(f)]
  sp=pw=w=ps=po=0
  for r in rs:
    i=0 if r['me']=='su' else 1;d=r['dg']['s'][i];sp+=d['sp'];pw+=sum(v for k,v in d['won'].items() if k.startswith('mine') and k.endswith('*'))
    w+=r['score'][i]>r['score'][1-i];ps+=r['score'][i];po+=r['score'][1-i]
  print(f.split('/')[-1],len(rs),'trận, Su thắng',w,f'({w/len(rs)*100:.0f}%) điểm {ps/(ps+po)*100:.1f}%, chiêu',sp,'thành điểm ngay',pw,f'({pw/max(1,sp)*100:.0f}%)')

import json,sys
import numpy as np
D=json.load(open(sys.argv[1]));SIGN=('nghiengTruoc','nghiengBen','dauBen','dauTruoc','lechTamBen')
ds=sorted({d for k in D for m in D[k]['m'].values() for d in m})
print(' '*14,' '.join(f'{d:>12s}' for d in ds));n={d:sum(len(D[k]['m']['goiP'].get(d,{'v':[]})['v']) for k in D) for d in ds};T=sum(n.values());print(f"{'% khung':14s}",' '.join(f'{n[d]/T*100:12.1f}' for d in ds))
for t in sys.argv[2].split(','):
    r=[]
    for d in ds:
        v=np.concatenate([np.array(D[k]['m'][t][d]['v'],float) for k in D if d in D[k]['m'].get(t,{})] or [np.zeros(1)]);a=v
        r.append(f"{np.percentile(a,1):.0f}/{np.percentile(a,50):.0f}/{np.percentile(a,99):.0f}" if t in SIGN else f"{np.percentile(a,50):.0f}/{np.percentile(a,95):.0f}/{np.percentile(a,99.5):.0f}")
    print(f'{t:14s}',' '.join(f'{x:>12s}' for x in r))

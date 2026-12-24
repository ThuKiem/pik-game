import json,sys
import numpy as np
D=json.load(open(sys.argv[1]));N={'moon':'Moon','lyn':'Hân','kens':'Hưng','truu':'Trung','minh':'Minh','lan':'Lan','su':'Su','ian':'Lynh','mrpick':'Pick'}
ks=[k for k in N if k in D]
SIGN=('nghiengTruoc','nghiengBen','dauBen','dauTruoc','lechTamBen')
def in_(t,q,ds=None):
    r=[]
    for k in ks:
        m=D[k]['m'].get(t,{});v=np.concatenate([np.array(L['v'],float) for d,L in m.items() if not ds or d in ds] or [np.zeros(1)]);a=np.abs(v) if t in SIGN else v;r.append(np.percentile(a,q) if q<100 else a.max())
    return r
print(' '*26,' '.join(f'{N[k]:>6s}' for k in ks))
for t in sys.argv[2].split(',') if len(sys.argv)>2 else sorted({t for k in ks for t in D[k]['m']}):
    for q in(50,95,99.5):print(f'{t:14s} p{q:<5}     ',' '.join(f'{x:6.0f}' for x in in_(t,q)))
# tỷ lệ khung hình đâm xuyên quá 2 cm
print('--- % khung chìm quá 2 cm (và quá 4 cm)')
for t in('tayPThan','tayTThan','khuyuThan','tayDau','tayDui','votThan','votDau','votDui','votTayT','chanChan','tocVai','datChim'):
    r=[]
    for k in ks:
        v=np.concatenate([np.array(L['v'],float) for L in D[k]['m'].get(t,{}).values()] or [np.zeros(1)]);r.append(f'{(v>2).mean()*100:4.1f}/{(v>4).mean()*100:3.1f}')
    print(f'{t:12s}',' '.join(f'{x:>9s}' for x in r))

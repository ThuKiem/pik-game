import json,sys,math,collections
NAME={'truu':'Trung','moon':'Moon','lyn':'Hân','su':'Su','ian':'Lynh','kens':'Hưng','minh':'Minh','lan':'Lan'}
ORDER=['truu','moon','lyn','su','ian','kens','minh','lan']
def load(f):
    return [json.loads(l) for l in open(f) if l.strip()]
def summary(rs,label):
    ch=[c for c in ORDER if any(r['me']==c or r['ai']==c for r in rs)]
    W=collections.Counter();G=collections.Counter();PT=collections.Counter();PA=collections.Counter()
    pw=collections.Counter();pg=collections.Counter()
    seat={c:[0,0,0,0] for c in ch}  # human wins, human games, ai wins, ai games
    notover=0
    for r in rs:
        if not r['over']: notover+=1; continue
        a,b=r['me'],r['ai'];sa,sb=r['score']
        wa=sa>sb
        for c,w,s,o in ((a,wa,sa,sb),(b,not wa,sb,sa)):
            W[c]+=w;G[c]+=1;PT[c]+=s;PA[c]+=s+o
        pw[(a,b)]+=wa;pg[(a,b)]+=1;pw[(b,a)]+=(not wa);pg[(b,a)]+=1
        seat[a][0]+=wa;seat[a][1]+=1;seat[b][2]+=(not wa);seat[b][3]+=1
    print(f'## {label}: {sum(G.values())//2} trận, {notover} trận không xong, người giả lập thắng {sum(s[0] for s in seat.values())}/{sum(s[1] for s in seat.values())}')
    print('| Nhân vật | Trận | Thắng % | ±95% | Điểm % | Thắng khi ở ghế người | Thắng khi ở ghế máy |')
    print('|---|---|---|---|---|---|---|')
    rows=[]
    for c in ch:
        p=W[c]/G[c];ci=1.96*math.sqrt(p*(1-p)/G[c])
        rows.append((p,c,ci))
    for p,c,ci in sorted(rows,reverse=True):
        s=seat[c]
        print(f'| {NAME[c]} | {G[c]} | {p*100:.0f} | {ci*100:.0f} | {PT[c]/PA[c]*100:.1f} | {s[0]/max(1,s[1])*100:.0f} | {s[2]/max(1,s[3])*100:.0f} |')
    print()
    print('Bảng cặp (tỉ lệ thắng % của hàng trước cột):')
    print('| | '+' | '.join(NAME[c] for c in ch)+' |')
    print('|---'*(len(ch)+1)+'|')
    for a in ch:
        print(f'| {NAME[a]} | '+' | '.join('—' if a==b else (f"{pw[(a,b)]/pg[(a,b)]*100:.0f}" if pg[(a,b)] else '') for b in ch)+' |')
    print()
    return {c:W[c]/G[c] for c in ch}
if __name__=='__main__':
    for f in sys.argv[1:]:
        summary(load(f),f)

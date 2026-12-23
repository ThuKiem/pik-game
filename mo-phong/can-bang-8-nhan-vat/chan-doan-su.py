import json,sys,collections
def side(r,c):  # index of char c in dg.s
    return 0 if r['me']==c else 1
for f in sys.argv[1:]:
    rs=[json.loads(l) for l in open(f)]
    K=[collections.Counter(),collections.Counter()];Wn=[collections.Counter(),collections.Counter()];sp=[0,0];pts=[0,0];w=0
    for r in rs:
        i=side(r,'su');o=1-i;d=r['dg']['s']
        for j,x in ((0,i),(1,o)):
            K[j].update(d[x]['k']);Wn[j].update(d[x]['won']);sp[j]+=d[x]['sp'];pts[j]+=r['score'][x]
        w+=r['score'][i]>r['score'][o]
    print('==',f,len(rs),'trận; Su thắng',w,'; điểm Su/đối thủ',pts)
    for nm,j in (('Su',0),('Đối thủ',1)):
        tk=sum(K[j].values())
        print(nm,'cú:',{k:round(v/tk*100,1) for k,v in K[j].most_common()},'tổng',tk,'chiêu',sp[j])
        tw=sum(Wn[j].values())
        print('  ăn điểm do:',[(k,round(v/tw*100,1)) for k,v in Wn[j].most_common(8)])

#!/bin/bash
# moc.sh <thư mục site> <đích>: chép site, thêm móc đo mỗi khung
rm -rf $2; cp -r $1 $2
python3 - $2 <<'P'
import sys
p=sys.argv[1]+'/index.html';s=open(p,encoding='utf8').read()
a="const P=makeAthlete(0),AI=makeAthlete(1),ATH=[P,AI];";assert s.count(a)==1
s=s.replace(a,a+"window.__x={sync,scene,R,THREE,data,P,AI,ATH,loadCharacter,cam,CH,dauTick,play,ONCE,setAthChar:(...a)=>setAthChar(...a),postIK:(...a)=>postIK(...a),postIK2:(...a)=>postIK2(...a),get B(){return B},get state(){return state},get now(){return now},get server(){return SV()},get FETCH(){return FETCH}};")
import re
s,n=re.subn(r"\}\n if\(window\.__film\)",lambda m:";if(window.__do)window.__do(A,dt)}\n if(window.__film)",s);assert n==1,n
open(p,'w',encoding='utf8').write(s)
P

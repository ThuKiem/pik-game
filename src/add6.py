import sys
p=sys.argv[1]
from khoa_ban_cu import chan;chan(p)
s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:60],s.count(a));s=s.replace(a,b)
# 1. CH entries (glb paths set by caller via placeholders)
i=s.index("su:{name:'Su',age:'6 tuổi',h:1.16,file:");j=s.index("}}",i)+1
s=s[:j]+",ian:{name:'Ian',age:'15 tuổi',h:1.60,file:'IAN_GLB'},kens:{name:'Kens',age:'17 tuổi',h:1.70,file:'KENS_GLB'}"+s[j:]
# 2. TRAIT entries
rep("note:'Nhỏ nhất, bỏ nhỏ khéo'}};","note:'Nhỏ nhất, bỏ nhỏ khéo'},\n ian:{reach:.97,speed:1.04,power:.96,win:1.15,bar:[58,84,55],sp:'speedup',spName:'Speed Up',spDesc:'Đầy Hứng khởi thì cú Tấn công kế tiếp ở gần lưới là quả tăng tốc bất ngờ vào khoảng trống bên kia, rất khó chặn.',note:'Nhanh, khéo, hay tăng tốc bất ngờ'},\n kens:{reach:1.08,speed:1.07,power:1.06,win:1,bar:[74,76,76],sp:'rocket',spName:'Rocket Drive',spDesc:'Đầy Hứng khởi thì cú Tấn công kế tiếp là quả Drive xoáy lên rất nhanh, cắm sát vạch cuối.',note:'Toàn diện, ép bóng mạnh từ cuối sân'}};")
# 3. AI uses its special
rep("if(sp==='thunder'&&r<.7)intent='tan';","if((sp==='thunder'||sp==='rocket'||(sp==='speedup'&&Math.abs(A.holder.position.z)<K+1.5))&&r<.7)intent='tan';")
# 4. special shot effects
rep("  else if(sp==='lowdink'&&(kind==='dink'||kind==='drop')){special=sp;","  else if(sp==='speedup'&&(kind==='drive'||kind==='smash')&&Math.abs(Bc.z)<K+1.5){special=sp;tx=clamp(-Math.sign(O2.holder.position.x||1)*W*.36,-W/2+.3,W/2-.3);T=Math.max(.3,T*.86);w=30}\n  else if(sp==='rocket'&&kind==='drive'){special=sp;tz=o*(L/2-.45);T*=.74;w=110}\n  else if(sp==='lowdink'&&(kind==='dink'||kind==='drop')){special=sp;")
# 5. ball colors
rep("lowdink:0xffb3e6}","lowdink:0xffb3e6,speedup:0xc8a0ff,rocket:0xff6a3d}")
# 6. opponent row scrolls with 5+ choices
rep(".opp{display:flex;gap:8px}",".opp{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}")
rep(".opp button{flex:1;",".opp button{flex:1 0 auto;")
open(p,'w').write(s)
print('ok')

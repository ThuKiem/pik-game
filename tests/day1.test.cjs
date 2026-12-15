const test=require('node:test');
const assert=require('node:assert/strict');
const {game,V3}=require('./v77.cjs');
const {match,scenario}=require('./sim.cjs');

test('Đôi Chuẩn: chỉ một lượt đầu, sau đó hai người lần lượt giao',()=>{
  const g=game({dbl:true});
  g.point(1,'test');
  assert.deepEqual([g.server,g.DB.num,...g.score],[1,1,0,0]);
  const first=g.DB.sv;
  g.point(1,'test');
  assert.equal(g.DB.sv,first);
  assert.notEqual(g.DB.right[1],first);
  g.point(0,'test');
  assert.equal(g.DB.num,2);
  assert.notEqual(g.DB.sv,first);
  g.point(0,'test');
  assert.deepEqual([g.server,g.DB.num,...g.score],[0,1,0,1]);
});

for(const dbl of [false,true])for(const rules of ['std','fast']){
  test('10–10, phải hơn hai điểm: '+rules+' '+(dbl?'đôi':'đơn'),()=>{
    const g=game({rules,dbl,score:[10,10]});
    g.point(0,'test');
    assert.equal(g.state,'point');
    g.point(1,'test');
    assert.deepEqual(g.score,[11,rules==='fast'?11:10]);
    assert.equal(g.server,1);
    for(let i=0;i<(rules==='fast'?2:3);i++)g.point(1,'test');
    assert.deepEqual(g.score,[11,13]);
    assert.equal(g.state,'over');
  });
}

function serve(){
  const g=game({dbl:true});
  Object.assign(g.B,{hits:1,last:0});
  g.ATH[0].serveX=1;
  return g;
}
test('Giao chéo hợp lệ, nảy hai lần mất pha',()=>{
  const g=serve();
  g.onBounce(new V3(-1,0,-4));
  assert.equal(g.state,'rally');
  g.onBounce(new V3(-1,0,-5));
  assert.deepEqual(g.score,[1,0]);
});
test('Giao cùng ô, trên vạch bếp hoặc quá biên đều lỗi',()=>{
  for(const [x,z] of [[1,-5],[-1,-2.13],[-3.2,-4],[-1,-7]]){
    const g=serve();
    g.onBounce(new V3(x,0,z));
    assert.equal(g.stats.faults['Giao hỏng'],1);
    assert.equal(g.server,1);
  }
});
test('Đôi: đồng đội không được nhận giao thay người đứng chéo',()=>{
  const g=serve();
  g.B.bounces=1;
  const wrong=g.ATH.find(a=>a.idx===1&&a!==g.RCV());
  assert.ok(g.fault(wrong));
  assert.deepEqual(g.score,[1,0]);
});
test('Bếp: cấm vô lê bên trong nhưng cho phép sau nảy',()=>{
  for(const bounces of [0,1]){
    const g=game();
    Object.assign(g.B,{hits:4,bounces});
    g.ATH[1].holder.position.z=-2;
    g.fault(g.ATH[1]);
    assert.equal(g.state,bounces?'rally':'point');
  }
});
test('Vật lý: bóng thấp bị lưới cản, bóng cao đi qua',()=>{
  const g=game();
  for(const y of [.5,1.5]){
    const s={p:new V3(0,y,.1),v:new V3(0,0,-10)};
    g.phys(s,.03);
    assert.equal(!!s.netted,y<1);
    assert.equal(s.p.z>0,y<1);
  }
});
test('Vật lý: nảy giảm tốc và giảm xoáy',()=>{
  const g=game(),s={p:new V3(0,.04,3),v:new V3(1,-3,0),w:50};
  g.phys(s,1/240);
  assert.ok(s.v.y>0&&s.v.y<3&&s.v.x<1);
  assert.equal(s.w,20);
  assert.equal(s.p.y,g.BR);
});
test('Vật lý: giải quỹ đạo theo hai hướng với ba mức xoáy',()=>{
  const g=game();
  for(const sign of [-1,1])for(const spin of [-20,0,60]){
    const p=new V3(0,1,sign*5),z=-sign*4;
    const r=g.flight(p,g.aimShot(p,1,z,1.2,spin),spin);
    assert.ok(Math.hypot(r.p.x-1,r.p.z-z)<.08);
    assert.ok(r.netY>.89);
  }
});
test('AI không vô lê hai cú đầu kể cả khi ở sát lưới',()=>{
  const g=game({diff:'pro'}),a=g.ATH[1];
  a.holder.position.z=-2.6;
  const strokes=[];
  for(const hits of [1,2,3]){
    const p=new V3(0,1,5);
    const plan=g.predict(a,false,{hits,t0:0,st:{p,v:g.aimShot(p,0,-5,1,0),w:0}});
    strokes.push(plan?.n);
  }
  assert.ok(strokes.slice(0,2).every(n=>['forehand','backhand','dink'].includes(n)));
  assert.ok(['volley','bvolley','smash'].includes(strokes[2]));
});
test('AI đổi lựa chọn giao theo độ khó và đổi Dink/Drop theo vị trí',()=>{
  for(const [diff,k] of [['easy','giu'],['mid','tan'],['hard','bat'],['pro','bat']]){
    const g=game({diff,random:()=>.95});
    assert.equal(g.aiServe(),k);
    for(const [z,kind] of [[2.5,'dink'],[5,'drop']])
      assert.equal(g.chooseKind(g.ATH[0],'giu','forehand',{z}),kind);
  }
});
test('Ma trận 960 trận thường chia đều 16 nhóm, 40 trận đặc biệt',()=>{
  const groups=new Map(),seeds=new Set();
  for(let i=0;i<1000;i++){
    const c=scenario(i);
    seeds.add(c.seed);
    const key=c.special==='regular'?[c.diff,c.dbl,c.rules,c.server].join('/'):c.special;
    groups.set(key,(groups.get(key)||0)+1);
  }
  assert.equal(seeds.size,1000);
  assert.equal(groups.size,36);
  for(const [k,n] of groups)assert.equal(n,k.includes('/')?30:10);
});
test('Tái hiện trận bằng mã, kiểm tổng pha và điểm',()=>{
  for(const id of [0,430,959,960,970,980,990]){
    const r=match(scenario(id));
    assert.deepEqual(r,match(scenario(id)));
    assert.equal(r.kinds.serve,r.rallies);
    assert.equal(Object.values(r.faults).reduce((a,b)=>a+b,0),r.rallies);
    if(r.rules==='fast')assert.equal(r.score[0]+r.score[1],r.rallies);
  }
});

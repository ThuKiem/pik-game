// Trang thử tạm: không gọi máy chủ thật, dữ liệu giả, không cần WebGL.
(()=>{
 const W=WebGL2RenderingContext,nums={};for(const k of Object.getOwnPropertyNames(W))if(typeof W[k]==='number')nums[k]=W[k];
 const old=HTMLCanvasElement.prototype.getContext;
 const mk=canvas=>{const f={
  canvas,drawingBufferWidth:300,drawingBufferHeight:150,drawingBufferColorSpace:'srgb',
  getContextAttributes:()=>({alpha:false,antialias:true,depth:true,stencil:false}),
  getExtension:()=>null,getSupportedExtensions:()=>[],isContextLost:()=>false,getError:()=>0,
  getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),
  getParameter:p=>p===nums.VERSION?'WebGL 2.0':p===nums.SHADING_LANGUAGE_VERSION?'WebGL GLSL ES 3.00':p===nums.VIEWPORT||p===nums.SCISSOR_BOX?new Int32Array([0,0,300,150]):p===nums.MAX_VIEWPORT_DIMS?new Int32Array([4096,4096]):[nums.MAX_TEXTURE_SIZE,nums.MAX_CUBE_MAP_TEXTURE_SIZE,nums.MAX_VERTEX_UNIFORM_VECTORS,nums.MAX_FRAGMENT_UNIFORM_VECTORS].includes(p)?4096:16,
  getProgramParameter:(o,p)=>p===nums.ACTIVE_UNIFORMS||p===nums.ACTIVE_ATTRIBUTES?0:true,getShaderParameter:()=>true,
  getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',getShaderSource:()=>'',getAttribLocation:()=>-1,getUniformLocation:()=>null,getUniformBlockIndex:()=>0,
  checkFramebufferStatus:()=>nums.FRAMEBUFFER_COMPLETE};
  return new Proxy(f,{get:(t,k)=>k in t?t[k]:k in nums?nums[k]:/^(create|fence)/.test(String(k))?()=>({}):()=>{},set:(t,k,v)=>(t[k]=v,true)})};
 const ctx=new WeakMap();
 HTMLCanvasElement.prototype.getContext=function(t,...a){if(!/^webgl/.test(t))return old.call(this,t,...a);if(!ctx.has(this))ctx.set(this,mk(this));return ctx.get(this)};
 if(navigator.serviceWorker)navigator.serviceWorker.register=()=>new Promise(()=>{});
 const q=new URLSearchParams(location.search),guest=q.has('khach'),me=q.get('nv')||'moon';
 localStorage.clear();sessionStorage.clear();
 localStorage.setItem('pik3d',JSON.stringify({name:'Thử',sound:false,assist:true,learned:true,me,ai:me==='truu'?'moon':'truu'}));
 if(!guest)localStorage.setItem('pik_acc',JSON.stringify({at:'thu:a',rt:'thu',exp:4e9,uid:'thu-a',email:'thu@pik.test',prov:'email',meta:{}}));
 const D=864e5,now=Date.now(),inv={'vot-la-dua':{permanent:true},'giay-trang-tinh':{permanent:true},'bo-san-co-co-dien':{permanent:true},'vet-lua':{expiresAt:now+20*D,rentPaid:10},'giay-de-neon':{expiresAt:now+2*D,rentPaid:10},'pock':{expiresAt:now-D,rentPaid:10}};
 localStorage.setItem('pik_items',JSON.stringify(['vot-song','vot-nham','giay-bam','bang-tay','bong-sang']));
 localStorage.setItem('pik_equip',JSON.stringify({vot:'vot-nham',bong:null,giay:'giay-bam',ao:null,pk:['bang-tay'],...(q.has('khongbo')?{cosmetics:{owner:'thu-a',v:1,byCharacter:{[me]:{vot:'vot-la-dua'}}}}:{outfits:{owner:'thu-a',byCharacter:{[me]:'bo-san-co-co-dien'}},cosmetics:{owner:'thu-a',v:1,byCharacter:{[me]:{vot:'vot-la-dua',giay:'giay-trang-tinh'}},sets:{[me]:[{name:'Đi biển',items:{bo:'bo-san-co-co-dien',vot:'vot-la-dua'}},null,null]}}})}));
 if(q.has('maucu'))localStorage.setItem('pik_looks',JSON.stringify({[me]:{shirt:'#2b59c3',bottom:'#f27a1f',shoes:'#ffffff'}}));
 const real=window.fetch.bind(window);let stars=+q.get('sao')||1250,rev=1,cat;
 window.fetch=async(u,o={})=>{
  const url=new URL(typeof u==='string'?u:u.url||u,location.origin+'/');
  if(url.origin===location.origin)return real(u,o);
  if(!/supabase\.co$/.test(url.hostname))throw TypeError('chặn');
  cat??=await import('/shop-catalog.mjs');const b=o.body?JSON.parse(o.body):{},fn=(url.pathname.match(/rpc\/(\w+)/)||[])[1],deals=cat.dailyIds(Date.now());
  const row=(id,e)=>({id,permanent:!!e.permanent,expiresAt:e.permanent?null:e.expiresAt,active:!!e.permanent||e.expiresAt>Date.now(),rentPaid:e.rentPaid||0,left:Math.max(0,cat.catalog.find(x=>x.id===id).buy-(e.rentPaid||0))});
  const item=cat.catalog.find(x=>x.id===b.p_item),J=x=>new Response(JSON.stringify(x),{status:200,headers:{'content-type':'application/json'}});
  if(fn==='pik_shop_state')return J({now:Date.now(),deals:{ids:deals,pct:20,endsAt:Date.now()+D},catalog:cat.catalog,wallet:{stars,rev},inventory:Object.entries(inv).map(([i,e])=>row(i,e)),inv_rev:rev,legacy:{item:[],color:[]}});
  if(fn==='pik_wallet_open')return J({stars,rev,owned:{item:[],color:[]}});
  if(fn==='pik_shop_quote')return J({item:item.id,term:b.p_term,...(cat.quote(item,b.p_term,Date.now(),deals,inv[item.id])||{owned:true})});
  if(fn==='pik_shop_buy'){const p=cat.quote(item,b.p_term,Date.now(),deals,inv[item.id]);if(stars<p.cost)return J({ok:false,reason:'short',need:p.cost-stars,wallet:{stars,rev}});stars-=p.cost;rev++;inv[item.id]={permanent:p.permanent,expiresAt:p.expiresAt,rentPaid:(inv[item.id]?.rentPaid||0)+p.cost};return J({ok:true,cost:p.cost,permanent:p.permanent,entry:row(item.id,inv[item.id]),inv_rev:rev,wallet:{stars,rev}})}
  if(fn==='pik_rewards_state'){const d=(await import('/rewards-api.mjs')).demoState();return J({...d,demo:false,wallet:{stars,rev}})}
  if(fn==='pik_ranked_me')return J({mmr:1184,tier:'Silver',next_tier:{name:'Gold',min_mmr:1250},season:{name:'Mùa 1',ends_at:new Date(now+26*D).toISOString()},season_stats:{won:6,played:11,stars:90},ranked_won:6,ranked_played:11,stars:{balance:stars,rev,match_today:40,match_cap:200},eligible:{verified:true,played:5,need_played:3},history:[]});
  if(url.pathname.endsWith('/pik_profile'))return J([]);
  return J({});
 };
 window.__fakeStars=n=>stars=n;window.__loi=[];addEventListener('error',e=>__loi.push(e.message));addEventListener('unhandledrejection',e=>__loi.push(String(e.reason&&e.reason.stack||e.reason)));
})();

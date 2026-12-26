(()=>{ // máy chủ Giải nhóm giả
const now=Date.now(),iso=d=>new Date(now+d).toISOString();
const N8=[['Hà Phương','moon'],['Chi','su'],['Dũng Nguyễn Văn','kens'],['Mỹ Linh','lyn'],['Trung','truu'],['Ngọc Ánh','lan'],['Minh Đức','minh'],['Máy 1','ian',1],['Bảo','mrpick'],['Quỳnh','su'],['Tài','kens'],['Phát','minh'],['Hải','ian'],['Vy','lyn'],['Khoa','truu'],['Lam','lan']];
const PL=n=>N8.slice(0,n).map(([name,ch,bot],slot)=>({slot,name,ch,bot:!!bot,av:slot===2?'v1-f12-s3-h12-c6-e12-m12-a09-t8-b8':null,here:null,ready:slot%3!==1,seen:iso(slot===3?-3e5:-2e3)}));
const G=(code,n,o={})=>({code,name:'Kèo tối thứ Sáu của nhóm Đà Nẵng',cfg:{fmt:'ko',max:n,to:11,court:'park',diff:'mid',bots:true,rules:'fast',tb:'mini',...o.cfg},state:'play',draw:[...Array(n).keys()],champ:null,ver:1,sv:3,owner_slot:0,owner_pend:null,updated:iso(-1e6),players:PL(n),matches:[],bao:[],moc:[],vang:[],han:{},nhat_ky:[],...o,...(o.cfg?{cfg:{fmt:'ko',max:n,to:11,court:'park',diff:'mid',bots:true,rules:'fast',tb:'mini',...o.cfg}}:{})});
const m=(k,a,b,sa,sb,by='play',ly=null)=>({k,a,b,sa,sb,by,ly}),b=(k,s,a,bb,sa,sb,kieu='play')=>({k,s,a,b:bb,sa,sb,kieu,luc:iso(-5000)});
window.__gnGia={G,m,b,iso,PL};
const f=window.fetch;window.__gnT={};
window.fetch=async(u,o)=>{const x=String(u?.url||u);if(!/\/rpc\/gt_/.test(x))return f(u,o);
 const a=JSON.parse(o.body||'{}'),T=window.__gnT;if(window.__gnLoi)throw new TypeError('Failed to fetch');
 const r=x.endsWith('gt_list')?(a.p_codes||[]).map(c=>T[c]).filter(Boolean):T[a.p_code]||null;return new Response(JSON.stringify(r),{status:200,headers:{'Content-Type':'application/json'}})};
})();

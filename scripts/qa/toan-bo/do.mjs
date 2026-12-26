// phép đo thêm, chạy sau doMan
export function them(goc,an){
 const W=innerWidth,H=innerHeight,kq=[],g=[...document.querySelectorAll(goc)].filter(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2&&!e.closest('[hidden]')});
 const ten=e=>{const c=typeof e.className==='string'?e.className.trim().split(/\s+/)[0]:'',p=e.id?null:e.parentElement?.closest('[id]');return (p?'#'+p.id+' ':'')+(e.id?'#'+e.id:e.tagName.toLowerCase()+(c?'.'+c:''))+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,22)+'"'};
 const ghi=(loai,e,so)=>kq.push({loai,ai:typeof e==='string'?e:ten(e),so});
 const hien=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(r.width<2||r.height<2||c.visibility==='hidden')return false;if(e.checkVisibility)return e.checkVisibility({opacityProperty:true,visibilityProperty:true});return true};
 const all=g.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(e=>!e.closest('svg')&&hien(e));
 // thanh cuộn chiếm chỗ
 const de=document.documentElement;if(innerWidth-de.clientWidth>1)ghi('THANH-CUON','trang',innerWidth-de.clientWidth);
 for(const e of all){const c=getComputedStyle(e);if(!/auto|scroll/.test(c.overflowX+c.overflowY))continue;const v=e.offsetWidth-e.clientWidth-parseFloat(c.borderLeftWidth)-parseFloat(c.borderRightWidth),h=e.offsetHeight-e.clientHeight-parseFloat(c.borderTopWidth)-parseFloat(c.borderBottomWidth);if(v>2)ghi('THANH-CUON',e,Math.round(v));if(h>2)ghi('THANH-CUON-NGANG',e,Math.round(h));if(/auto|scroll/.test(c.overflowX)&&e.scrollWidth>e.clientWidth+2)ghi('PHAI-VUOT-NGANG',e,e.scrollWidth-e.clientWidth)}
 // ảnh méo
 for(const e of all)if(e.tagName==='IMG'&&e.complete&&e.naturalWidth&&getComputedStyle(e).objectFit==='fill'){const r=e.getBoundingClientRect(),t=(e.clientWidth/e.clientHeight)/(e.naturalWidth/e.naturalHeight);if((t>1.04||t<.96)&&r.width>8)ghi('ANH-MEO',e,t.toFixed(2))}
 for(const e of all)if(e.tagName==='IMG'&&e.complete&&!e.naturalWidth&&e.getAttribute('src'))ghi('ANH-HONG',e,e.getAttribute('src').slice(0,60));
 // nút, ô có nội dung tràn khung
 for(const e of all){if(!e.matches('button,a,.gd-vien,.gd-chip,.card,.tile'))continue;const c=getComputedStyle(e);if(c.display==='inline')continue;if(e.scrollWidth>e.clientWidth+2&&c.overflowX!=='auto')ghi('TRAN-O',e,'+'+(e.scrollWidth-e.clientWidth)+'n');if(e.scrollHeight>e.clientHeight+3&&!/auto|scroll/.test(c.overflowY))ghi('TRAN-O',e,'+'+(e.scrollHeight-e.clientHeight)+'d')}
 // nút đè nút
 const nut=all.filter(e=>e.matches('button,input,select,a[href],summary')&&getComputedStyle(e).pointerEvents!=='none');
 for(let i=0;i<nut.length;i++)for(let j=i+1;j<nut.length;j++){const a=nut[i],b=nut[j];if(a.contains(b)||b.contains(a))continue;const p=a.getBoundingClientRect(),q=b.getBoundingClientRect(),x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(x>2&&y>2){const cx=(Math.min(p.right,q.right)+Math.max(p.left,q.left))/2,cy=(Math.min(p.bottom,q.bottom)+Math.max(p.top,q.top))/2,t=document.elementFromPoint(cx,cy);if(t&&(a.contains(t)||b.contains(t)))ghi('NUT-DE',a,'với '+ten(b)+' '+Math.round(x)+'x'+Math.round(y))}}
 return kq}
// trước khi cuộn: nút chính thấy ngay không, khối giữa có lệch, cỡ chữ và phần phủ
export function dau(goc){
 const W=innerWidth,H=innerHeight,kq=[],G=[...document.querySelectorAll(goc)].filter(e=>e.getBoundingClientRect().width>2&&!e.closest('[hidden]'));if(!G.length)return{kq,m:null};
 const g=G[0],hien=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().height>2;
 const ten=e=>(e.id?'#'+e.id:'.'+String(e.className).split(' ')[0])+' "'+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,22)+'"';
 for(const e of g.querySelectorAll('.cta,.ybtn,.gd-btn.primary,.sp-cta,.wt-go')){if(!hien(e))continue;const r=e.getBoundingClientRect();if(r.bottom>H+1||r.top<0||r.right>W+1||r.left<-1)kq.push({loai:'NUT-CHINH-KHUAT',ai:ten(e),so:Math.round(r.bottom-H)})}
 const k=g.querySelector(':scope>.col,:scope>.panel,:scope>.gd-shell,:scope>.p,:scope>.duoWrap');
 let phu=null;if(k){const r=k.getBoundingClientRect(),l=(r.left+r.right-W)/2;if(Math.abs(l)>3)kq.push({loai:'LECH-GIUA',ai:ten(k),so:Math.round(l)});phu=[+(r.width/W).toFixed(2),+(Math.min(r.height,9*H)/H).toFixed(2)]}
 // cỡ chữ
 const cs=[];const w=document.createTreeWalker(g,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.data.trim()||!hien(n.parentElement))continue;const q=document.createRange();q.selectNodeContents(n);const r=q.getBoundingClientRect();if(r.bottom<0||r.top>H||r.width<2)continue;let z=1;const e=n.parentElement;const f=parseFloat(getComputedStyle(e).fontSize)*(e.currentCSSZoom||1);cs.push([f,n.data.trim().length])}
 cs.sort((a,b)=>a[0]-b[0]);const t=cs.reduce((s,x)=>s+x[1],0);let a=0,med=0;for(const x of cs){a+=x[1];if(a>=t/2){med=x[0];break}}
 return{kq,m:{med:+med.toFixed(1),min:cs.length?+cs[0][0].toFixed(1):0,phu,cao:+(g.scrollHeight/g.clientHeight).toFixed(2)}}}

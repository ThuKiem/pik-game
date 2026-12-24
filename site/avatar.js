// Mã v1 giữ nguyên ID khi thứ tự trong danh mục thay đổi.
window.PikAvatar = (() => {
  const art = window.PikArt
  const colors = {
    s:['ffe3ca','ffcb9e','eaa275','b87552','844932'],
    c:['353769','73483e','b44d32','efb958','c2c7e4','e779ad','7753c5','1bb8c4'],
    t:['263466','147e85','dd454b','f7ad25','823eb7','3f6ded','f17fab','dddff0'],
    b:['0cddd7','729bff','ffd054','ff9285','cdaaef','9dea88','ffacd4','bfcdee']
  }
  const groups = ['fs','hc','e','m','a','t','b']
  const labels = ['Mặt','Tóc','Mắt','Miệng','Phụ kiện','Áo','Nền']
  const keys = groups.join('').split('')
  const ids = Object.fromEntries(keys.map(k=>[k,colors[k]?colors[k].map((_,i)=>i+1):Object.keys(art[k]).map(Number)]))
  ids.a.unshift(0)
  const initial = {f:1,s:1,h:1,c:1,e:1,m:1,a:4,t:1,b:1}
  const encode = v => 'v1-'+keys.map(k=>k+String(v[k]).padStart(k==='h'?2:1,'0')).join('-')
  function decode(code) {
    if(typeof code!=='string'||code.length>64)return null
    const items=code.split('-'),v={}
    for(const [i,k] of keys.entries()){
      v[k]=Number(items[i+1]?.slice(1))
      if(!ids[k].includes(v[k]))return null
    }
    return encode(v)===code?v:null
  }
  function random(v,locks=new Set()){
    const next={...v}
    groups.forEach((group,i)=>{
      if(!locks.has(i))for(const k of group)next[k]=ids[k][Math.floor(Math.random()*ids[k].length)]
    })
    return next
  }
  function gradient(name,k,v){
    const hex=colors[k][v[k]-1]
    const tint=n=>'#'+hex.match(/../g).map(c=>Math.round(n<0?parseInt(c,16)*(1+n):parseInt(c,16)*(1-n)+255*n).toString(16).padStart(2,'0')).join('')
    const stops=k==='s'?[.02,.21,.12,-.12]:[.04,.33,0,-.48]
    return '<linearGradient id="'+name+'" x2="0" y2="1">'+stops.map((n,i)=>'<stop offset="'+[0,.32,.56,1][i]+'" stop-color="'+tint(n)+'"/>').join('')+'</linearGradient>'
  }
  const cache=new Map()
  function draw(v,mode=''){
    const key=mode+encode(v)
    if(cache.has(key))return cache.get(key)
    const layers=mode==='h'?'rh':mode==='a'&&v.a?'a':'rfthema'
    const bg=mode?'#486494':('#'+colors.b[v.b-1])
    const defs=gradient('hair','c',v)+gradient('skin','s',v)+gradient('shirt','t',v)
    // Mũ phủ phần đỉnh đầu, kể cả tóc dựng.
    const cutout='<clipPath id="back"><path fill-rule="evenodd" clip-rule="evenodd" d="M0 0H512V512H0Z M147 195Q256 76 365 195L388 512H124Z"/></clipPath>'
    const cap='<clipPath id="cap"><path d="M0 190Q256 96 512 190V512H0Z"/></clipPath>'
    const body=[...layers].map(k=>{
      const layer=art[k][k==='r'?v.h:k==='t'?1:v[k]]||''
      if(mode==='h'&&k==='r')return '<g clip-path="url(#back)">'+layer+'</g>'
      return v.a===3&&(k==='r'||k==='h')?'<g clip-path="url(#cap)">'+layer+'</g>':layer
    }).join('')
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>'+defs+(mode==='h'?cutout:'')+(v.a===3?cap:'')+'</defs><rect width="512" height="512" fill="'+bg+'"/>'+body+'</svg>'
    const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    if(cache.size>=64)cache.delete(cache.keys().next().value)
    cache.set(key,src)
    return src
  }
  function image(code,fallback){
    const v=decode(code)
    return v?draw(v):fallback
  }
  function edit(code,save){
    let v=decode(code)||{...initial},previous,tab=1
    const locks=new Set()
    const d=document.createElement('dialog')
    d.className='pik-editor scr sp-sub'
    d.setAttribute('aria-label','Tạo hình đại diện')
    d.innerHTML=`<header><button aria-label="Quay lại">‹</button><strong>Tạo hình đại diện</strong><i>PIK!</i></header>
      <main><img alt="Hình xem trước"><div class="pa-tools"><button><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" style="vertical-align:-2px;margin-right:8px"><rect x="1" y="1" width="18" height="18" rx="4" fill="white"/><path d="M5 5h3v3H5zM12 5h3v3h-3zM8.5 8.5h3v3h-3zM5 12h3v3H5zM12 12h3v3h-3z" fill="#10213f"/></svg>Ngẫu nhiên</button><button aria-label="Hoàn tác">↶</button></div>
      <nav>${labels.map(l=>'<button>'+l+'</button>').join('')}</nav>
      <section><div class="pa-row"><b></b><button></button></div><div class="pa-grid"></div><div class="pa-palette"></div></section></main>
      <footer><button class="cta">Lưu thay đổi</button></footer>`
    document.body.append(d)
    const q=s=>d.querySelector(s)
    const [back,shuffle,undo]=d.querySelectorAll('button')
    const lock=q('.pa-row button')
    function change(next){previous=v;v=next;render()}
    back.onclick=()=>d.close()
    shuffle.onclick=()=>change(random(v,locks))
    undo.onclick=()=>{v=previous;previous=null;render()}
    lock.onclick=()=>{if(locks.has(tab))locks.delete(tab);else locks.add(tab);render()}
    q('footer button').onclick=()=>{save(encode(v));d.close()}
    d.onclose=()=>d.remove()
    // Khi rời màn Tài khoản (phím quay lại của ứng dụng), bỏ bản nháp.
    const account=document.getElementById('acc')
    if(account){
      const observer=new MutationObserver(()=>{if(account.hidden)d.close()})
      observer.observe(account,{attributes:true,attributeFilter:['hidden']})
      d.addEventListener('close',()=>observer.disconnect())
    }
    const tabs=[...d.querySelectorAll('nav button')]
    tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render()})
    function render(){
      q('main img').src=draw(v)
      undo.disabled=!previous
      shuffle.disabled=locks.size===groups.length
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
      lock.textContent=locks.has(tab)?'🔒 Mở khóa':'🔓 Khóa'
      lock.setAttribute('aria-pressed',locks.has(tab))
      const group=groups[tab]
      q('.pa-row b').textContent=['Khuôn mặt','Kiểu tóc','Kiểu mắt','Miệng','Phụ kiện','Màu áo','Màu nền'][tab]
      q('.pa-grid').replaceChildren()
      q('.pa-palette').replaceChildren()
      for(const k of group){
        const area=q(colors[k]?'.pa-palette':'.pa-grid')
        if(group.length===2&&colors[k])area.innerHTML='<b>'+(k==='s'?'Màu da':'Màu tóc')+'</b>'
        for(const id of ids[k]){
          const b=document.createElement('button')
          b.setAttribute('aria-pressed',id===v[k])
          b.setAttribute('aria-label',(colors[k]?'Màu ':'')+labels[tab]+' '+id)
          if(colors[k])b.style.backgroundColor='#'+colors[k][id-1]
          else if(!id){b.textContent='Không';b.setAttribute('aria-label','Không đeo')}
          else{
            const img=new Image()
            img.alt=''
            img.src=draw({...v,[k]:id,a:k==='a'?id:0},k)
            b.append(img)
          }
          b.onclick=()=>change({...v,[k]:id})
          area.append(b)
        }
      }
    }
    render()
    d.showModal()
  }
  return {encode,decode,image,edit,random,initial,ids}
})()

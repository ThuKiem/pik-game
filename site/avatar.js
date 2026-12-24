// Mã v1 giữ nguyên ID khi thứ tự trong danh mục thay đổi.
window.PikAvatar = (() => {
  const art = window.PikArt
  const colors = {
    s:['ffe3ca','ffcb9e','dea88c','a37765','734f48'],
    c:['332a28','654334','a65032','d8a766','a5a3a4','cc7980','795391','289693'],
    t:['263466','147e85','dd454b','f7ad25','823eb7','3f6ded','f17fab','dddff0'],
    b:['0cddd7','729bff','ffd054','ff9285','cdaaef','9dea88','ffacd4','bfcdee']
  }
  const icons=[
  "M5 8Q5 2 12 2T19 8V13Q19 19 12 22Q5 19 5 13ZM8 10h1m6 0h1M10 16Q12 18 14 16",
  "M2 14Q2 6 7 5L5 3Q11 2 13 4L17 2L16 5Q23 7 22 16L19 13L18 20L15 11L9 15L11 10L6 13L5 21Z",
  "M1 12Q12 -3 23 12Q12 27 1 12ZM16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0",
  "M2 6Q12 9 22 6Q19 19 12 19T2 6Z",
  "M2 9H10V12Q10 17 6 17T2 12ZM14 9H22V12Q22 17 18 17T14 12ZM10 11H14",
  "M8 3Q12 10 16 3L23 7L20 13L17 11V21H7V11L4 13L1 7Z",
  "M2 3H22V21H2ZM3 16L9 10L14 15L17 12L21 16M16 7h1"
]
  const groups = ['fs','hc','e','m','a','t','b']
  const labels = ['Mặt','Tóc','Mắt','Miệng','Phụ kiện','Áo','Nền']
  const keys = groups.join('').split('')
  const ids = Object.fromEntries(keys.map(k=>[k,colors[k]?colors[k].map((_,i)=>i+1):Object.keys(art[k]).map(Number)]))
  ids.a.unshift(0)
  const initial = {f:1,s:1,h:1,c:1,e:2,m:2,a:0,t:1,b:1}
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
  // Vị trí mắt, miệng và tỷ lệ mắt theo từng khuôn mặt. Giữ f1, f2 cho hai mẫu đầu.
  const fit=[null,[225,307,.96],[229,310,.95],[236,308,1.06],[238,312,1.05],
    [227,313,.94],[225,310,.97],[224,310,.94],[230,312,.94],[224,310,.94],[231,312,.95]]
  const faces=[3,1,5,7,9,4,2,6,8,10]
  const age=id=>(faces.indexOf(id)%5+1)*10
  // Viền cổ áo tính theo mẫu 256 px, dùng chung khi đổi màu da và áo.
  const collars=[null,
    'M0 170H82L85 202C91 260 167 260 172 202L176 170H256',
    'M0 172H52L61 228L73 256H101L82 218L107 256H180L163 220L180 256H207L195 232L207 172H256',
    'M0 165H90L97 200C102 239 155 239 159 200L163 165H256',
    'M0 170H93L96 207Q128 266 159 207L161 170H256',
    'M0 160H73L78 202C85 266 172 266 180 202L183 160H256',
    'M0 180H84L91 230Q95 247 112 256H143Q162 248 174 230L180 180H256',
    'M0 150H79L82 198L130 242L176 197L178 150H256',
    'M0 170H81L82 205Q98 240 131 251Q163 235 173 205L177 170H256',
    'M0 158H81L84 200L112 256H143L176 199L177 158H256',
    'M0 168H87L91 211Q123 242 161 211L168 168H256'
  ]
  // Tô lại từng kênh theo độ sáng gốc để giữ nét mực và vùng bắt sáng.
  function tint(id,hex,mid){
    const channels=hex.match(/../g).map((c,i)=>{
      const v=parseInt(c,16)/255
      const values=[0,v*mid,v,v+(1-v)*.6,1].join(' ')
      return '<feFunc'+'RGB'[i]+' type="table" tableValues="'+values+'"/>'
    }).join('')
    return '<filter id="'+id+'" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+channels+'</feComponentTransfer></filter>'
  }
  function paint(id,body){
    return id?'<g filter="url(#'+id+')">'+body+'</g>':body
  }
  // Gợi ý cho từng mốc tuổi. Chọn một mặt riêng vẫn giữ nguyên các mảnh khác.
  function preset(id){
    const [h,c,e,m]=[
      [],[1,1,2,2],[11,2,1,1],[2,1,6,4],[5,1,1,2],[9,1,4,3],
      [12,1,3,1],[6,2,4,2],[13,2,3,2],[7,1,5,3],[8,5,3,2]
    ][id]
    return {f:id,h,c,e,m,a:0}
  }
  const cache=new Map()
  function draw(v,mode=''){
    const key=mode==='h'?['h',v.h,v.c,v.a].join('-'):mode+encode(v)
    if(cache.has(key))return cache.get(key)
    const hairOnly=mode==='h',accessoryOnly=mode==='a'&&v.a
    const bg=mode?'#385986':('#'+colors.b[v.b-1])
    const hair=v.c===1?'':'hair',shirt=v.t===1?'':'shirt'
    const defs=[
      hair?tint(hair,colors.c[v.c-1],.72):'',
      '<pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="3.2" fill="#00325e" opacity=".22"/></pattern>',
      '<clipPath id="cap"><path d="M0 230L77 176Q256 114 435 176L512 230V512H0Z"/></clipPath>',
      '<clipPath id="jersey"><path transform="scale(2)" d="'+collars[v.f]+'V256H0Z"/></clipPath>',
      '<linearGradient id="glow" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#12264c" stop-opacity=".09"/></linearGradient>'
    ]
    const back=art.r[v.h],front=art.h[v.h],gear=art.a[v.a]||''
    if(v.s!==1){
      const skin=colors.s[v.s-1].match(/../g).map(c=>parseInt(c,16)/255)
      const scale=skin.map((n,i)=>[0,1,2].map(j=>i===j?n:0).join(' ')+' 0 0').join(' ')
      defs.push('<filter id="skin" color-interpolation-filters="sRGB"><feColorMatrix values="'+scale+' 0 0 0 1 0"/></filter>')
    }
    if(shirt)defs.push(tint(shirt,colors.t[v.t-1],.65))
    const [eyeY,mouthY,eyeScale]=fit[v.f]
    const at=(y,scale,body)=>'<g transform="translate(256 '+y+') scale('+scale+') translate(-256 0)">'+body+'</g>'
    const eyes=at(eyeY,eyeScale,'<g transform="translate(0 -226)">'+art.e[v.e]+'</g>')
    const details=age(v.f)<40?'':at(eyeY,1,
      '<g stroke="#6d2d2d" fill="none" stroke-width="2" opacity="'+(age(v.f)===50 ? .25 : .14)+'">'+
      '<path d="M167 17q24 15 52 4M345 17q-24 15-52 4M161 3l-15 5m17 0-12 9M351 3l15 5m-17 0 12 9"/>'+
      (age(v.f)===50?'<path d="M200 63q-11 13-10 30M312 63q11 13 10 30M176 27q19 6 28 3M336 27q-19 6-28 3"/>':'')+'</g>')
    const lip=v.f%2===0&&age(v.f)>10?at(mouthY+5,.9,'<ellipse cx="256" cy="0" rx="34" ry="8" fill="#ce4647" opacity=".28"/>'):''
    const mouth=at(mouthY,v.f%2 ? .98 : .86,'<g transform="translate(0 '+(v.m===1?-315:-340)+')">'+art.m[v.m]+'</g>')
    const face=art.f[v.f]
    const head=paint(v.s===1?'':'skin',face)
    const top=shirt||v.s!==1?'<g clip-path="url(#jersey)">'+paint(shirt,face)+'</g>':''
    const clip=s=>v.a===3?'<g clip-path="url(#cap)">'+s+'</g>':s
    const glasses=v.a===1||v.a===2?at(eyeY,1,'<g transform="translate(0 -257)">'+gear+'</g>'):''
    const height=[0,275,290,512,435,395,390,300,284,280,315,427,460,315,262,430,311][v.h]
    const thumb='<g transform="translate(256 256) scale('+Math.min(1.18,470/height)+') translate(-256 -'+height/2+')">'+front+'</g>'
    const body=hairOnly?paint(hair,thumb)+(v.a===4?gear:''):accessoryOnly?gear:
      paint(hair,clip(back))+head+top+art.t[1]+details+eyes+lip+mouth+paint(hair,clip(front))+glasses+(v.a>=3?gear:'')
    const decor=mode?'':'<path fill="url(#dots)" d="M0 180L200 512H0ZM512 179L297 512H512Z"/>'
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>'+defs.join('')+'</defs><rect width="512" height="512" fill="'+bg+'"/><rect width="512" height="512" fill="url(#glow)"/>'+decor+body+'</svg>'
    const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    if(cache.size>=30)cache.delete(cache.keys().next().value)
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
    const pageOf=id=>Math.floor(ids.h.indexOf(id)/8)
    let page=pageOf(v.h)
    const d=document.createElement('dialog')
    d.className='pik-editor scr sp-sub'
    d.setAttribute('aria-label','Tạo hình đại diện')
    d.innerHTML=`<header><button aria-label="Quay lại">‹</button><strong>Tạo hình đại diện</strong><i>PIK!</i></header>
      <main><div class="pa-speed" aria-hidden="true"></div><img alt="Hình xem trước"><div class="pa-tools"><button><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" style="vertical-align:-2px;margin-right:8px"><rect x="1" y="1" width="18" height="18" rx="4" fill="white"/><path d="M5 5h3v3H5zM12 5h3v3h-3zM8.5 8.5h3v3h-3zM5 12h3v3H5zM12 12h3v3h-3z" fill="#10213f"/></svg>Ngẫu nhiên</button><button aria-label="Hoàn tác">↶</button></div>
      <nav>${labels.map((l,i)=>'<button><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+l+'</button>').join('')}</nav>
      <section><div class="pa-row"><b></b><div class="pa-pages"><button aria-label="Trang tóc trước">‹</button><span></span><button aria-label="Trang tóc sau">›</button></div><button class="pa-lock"></button></div><label class="pa-full"><input type="checkbox" checked> Dùng cả tóc, mắt và miệng của mẫu</label><div class="pa-grid"></div><div class="pa-palette"></div></section></main>
      <footer><button class="cta">Lưu thay đổi</button></footer>`
    document.body.append(d)
    const q=s=>d.querySelector(s)
    const [back,shuffle,undo]=d.querySelectorAll('button')
    const lock=q('.pa-lock')
    const pages=Math.ceil(ids.h.length/8)
    function flip(delta){page=(page+delta+pages)%pages;render()}
    q('.pa-pages button').onclick=()=>flip(-1)
    q('.pa-pages button:last-child').onclick=()=>flip(1)
    let down
    const grid=q('.pa-grid')
    grid.ontouchstart=e=>{down=e.touches[0].clientX}
    grid.ontouchend=e=>{
      const dx=e.changedTouches[0].clientX-down
      if(tab===1&&Math.abs(dx)>50)flip(dx<0?1:-1)
    }
    function change(next){if(next.h!==v.h)page=pageOf(next.h);previous=v;v=next;render()}
    back.onclick=()=>d.close()
    shuffle.onclick=()=>change(random(v,locks))
    undo.onclick=()=>{v=previous;page=pageOf(v.h);previous=null;render()}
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
      q('.pa-full').hidden=tab!==0
      q('.pa-pages').hidden=tab!==1||pages===1
      q('.pa-pages span').textContent=(page+1)+' / '+pages
      q('.pa-grid').replaceChildren()
      q('.pa-grid').classList.toggle('pa-faces',tab===0)
      q('.pa-palette').replaceChildren()
      for(const k of group){
        const area=q(colors[k]?'.pa-palette':'.pa-grid')
        if(group.length===2&&colors[k])area.innerHTML='<b>'+(k==='s'?'Màu da':'Màu tóc')+'</b>'
        for(const id of k==='f'?faces:k==='h'?ids.h.slice(page*8,page*8+8):ids[k]){
          const b=document.createElement('button')
          b.setAttribute('aria-pressed',id===v[k])
          b.setAttribute('aria-label',(colors[k]?'Màu ':'')+labels[tab]+' '+id)
          if(colors[k]){
            b.style.backgroundColor='#'+colors[k][id-1]
            if(k==='c')b.className='pa-strand'
            if(id===1&&k!=='b'){
              b.setAttribute('aria-label','Màu gốc')
              b.title='Màu gốc'
              if(k!=='s')b.textContent='↺'
            }
          }
          else if(!id){b.textContent='Không';b.setAttribute('aria-label','Không đeo')}
          else{
            const img=new Image()
            img.alt=''
            img.src=draw({...v,[k]:id,a:k==='a'?id:k==='h'&&v.a===4&&id===v.h?4:0,...(k==='f'?preset(id):{})},k)
            b.append(img)
            if(k==='f')b.setAttribute('aria-label','Mẫu '+(faces.indexOf(id)+1))
          }
          b.onclick=()=>{
            const next={...v,[k]:id}
            if(k==='f'&&q('.pa-full input').checked){
              const sample=preset(id)
              for(const i of [1,2,3]){
                if(!locks.has(i))for(const key of groups[i])next[key]=sample[key]
              }
            }
            change(next)
          }
          area.append(b)
        }
      }
    }
    render()
    d.showModal()
  }
  return {encode,decode,image,edit,random,initial,ids}
})()

// Hình đại diện PIK! ghép từ các lớp vẽ trên cùng một khuôn đầu nên mọi tóc, mắt, miệng dùng được cho mọi khuôn mặt.
// Mã v1 giữ nguyên ID khi thứ tự trong danh mục thay đổi. Không gọi mạng, không cần máy chủ.
window.PikAvatar = (() => {
  const art = window.PikArt
  // Mỗi màu là một thang: nét mực, vùng tối, màu chính, vùng sáng, điểm bắt sáng.
  const ramps = {
    c:['17151a,25232a,3a373f,8a8590,f4f1f6','1a1211,33241f,523c31,a1826c,f6e6d8','2a1510,5a3422,87522f,d09762,ffe9cc','35100e,74291c,b34c2c,ef9260,ffe4ca',
      '3b2413,9a6a33,dba85c,f9dc9c,fff9e6','2b2b33,6b6d78,a5a8b3,dfe2ea,ffffff','3c1626,a3486c,e27fa1,ffc4d5,fff3f7','0b2433,0f6c7d,27a9ad,8ae9dd,f2fffb'],
    t:['0b1026,1a254d,2d4180,7a92d4,ffffff','082430,0d7a82,23b5b3,8fe9e2,ffffff','2a0d16,962231,dc4650,ff9a98,ffffff','2e1508,b9541d,f38c38,ffc188,ffffff',
      '15240a,5f9417,a5da2c,e0fb90,ffffff','1a0f33,55349b,8558d6,c4a6fb,ffffff','33230a,c98d12,fac53a,ffe794,ffffff','2a3044,aab6cc,eef2fa,ffffff,ffffff']
  }
  const colors = {
    s:['ffddc4','fccfa8','f0b98c','d89b6a','a26c4a'],
    c:ramps.c.map(r=>r.split(',')[2]), t:ramps.t.map(r=>r.split(',')[2]),
    b:['17c9c6','1a2c5b','a9e02f','ff9a3c','8c6bea','3f86f2','ff8fb6','ffcf45']
  }
  const icons=[
    'M5 9Q5 2 12 2T19 9V13Q19 19 12 22Q5 19 5 13ZM9 10v1m6-1v1M9 15Q12 18 15 15',
    'M4 14Q2 3 12 3T20 14L18 19Q18 11 14 9Q11 12 6 11Q6 15 6 19Z',
    'M2 12Q12 1 22 12Q12 23 2 12ZM15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0',
    'M3 8Q12 11 21 8Q19 18 12 18T3 8Z',
    'M2 9H10V12Q10 16 6 16T2 12ZM14 9H22V12Q22 16 18 16T14 12ZM10 10H14',
    'M8 3Q12 8 16 3L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
    'M3 4H21V20H3ZM3 16L9 11L14 15L17 13L21 16'
  ]
  const groups = ['fs','hc','e','m','a','t','b']
  const labels = ['Mặt','Tóc','Mắt','Miệng','Phụ kiện','Áo','Nền']
  const titles = ['Khuôn mặt','Kiểu tóc','Đôi mắt','Nụ cười','Phụ kiện','Màu áo','Nền']
  const keys = groups.join('').split('')
  const wide = 'fhema'
  const ids = Object.fromEntries(keys.map(k=>[k,colors[k]?colors[k].map((_,i)=>i+1):Object.keys(art[k]).map(Number)]))
  ids.a.unshift(0)
  // Bộ gợi ý của từng khuôn mặt: da, tóc, màu tóc, mắt, miệng.
  const presets = {1:[2,1,1,1,1],2:[1,2,2,2,2],3:[2,3,1,3,3],4:[1,4,1,4,4],5:[1,5,3,5,5],6:[3,6,1,6,6],
    7:[2,7,2,7,7],8:[3,8,1,8,8],9:[1,9,2,9,9],10:[2,10,1,10,10],11:[2,11,1,11,11],12:[3,12,6,12,12]}
  const preset = id => {const [s,h,c,e,m]=presets[id];return {f:id,s,h,c,e,m}}
  const initial = {...preset(3),a:0,t:1,b:1}
  const encode = v => 'v1-'+keys.map(k=>k+String(v[k]).padStart(wide.includes(k)?2:1,'0')).join('-')
  function decode(code) {
    if(typeof code!=='string'||code.length>64)return null
    const items=code.split('-'),v={}
    for(const [i,k] of keys.entries()){
      v[k]=Number(items[i+1]?.slice(1))
      if(!ids[k].includes(v[k]))return null
    }
    return encode(v)===code?v:null
  }
  const pick = list => list[Math.floor(Math.random()*list.length)]
  // Ngẫu nhiên nghiêng về bộ hài hòa: phần lớn không đeo phụ kiện, tóc màu tự nhiên, áo khác màu nền.
  function random(v,locks=new Set()){
    const next={...v}
    groups.forEach((group,i)=>{
      if(!locks.has(i))for(const k of group)next[k]=pick(ids[k])
    })
    if(!locks.has(1)&&Math.random()<.7)next.c=pick([1,1,2,2,3,4])
    if(!locks.has(4)&&Math.random()<.5)next.a=0
    const clash={1:2,2:1,3:5,4:4,5:6,6:1,7:3,8:7}
    if(!locks.has(5))while(clash[next.b]===next.t)next.t=pick(ids.t)
    return next
  }
  const rgb = hex => hex.match(/../g).map(c=>parseInt(c,16)/255)
  // Mảnh tóc và áo là ảnh xám, tô bằng thang màu nên nét mực và vùng bắt sáng luôn sắc.
  function tint(id,ramp){
    const stops=ramp.split(',').map(rgb)
    return '<filter id="'+id+'" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feComponentTransfer>'+
      [0,1,2].map(i=>'<feFunc'+'RGB'[i]+' type="table" tableValues="'+stops.map(s=>s[i].toFixed(3)).join(' ')+'"/>').join('')+'</feComponentTransfer></filter>'
  }
  const ball=(x,y,r,o)=>'<g transform="translate('+x+' '+y+') scale('+r/40+')" opacity="'+o+'"><circle r="40" fill="#f3ff8a"/><g fill="#5d8a00" opacity=".55"><circle r="6"/><circle cx="19" cy="-9" r="5.5"/><circle cx="-17" cy="-13" r="5.5"/><circle cx="3" cy="-24" r="5"/><circle cx="14" cy="17" r="5.5"/><circle cx="-12" cy="17" r="5.5"/><circle cx="-29" cy="4" r="4"/><circle cx="31" cy="8" r="4"/></g></g>'
  const slash=(c,o)=>'<path fill="'+c+'" opacity="'+o+'" d="M-20 392L532 92V142L-20 442ZM-20 462L532 162V176L-20 476ZM-20 250L532 -50V-14L-20 286Z"/>'
  const rays='<path fill="#fff" opacity=".2" d="'+Array.from({length:12},(_,i)=>{const p=a=>(256+520*Math.cos(a)).toFixed(0)+' '+(250+520*Math.sin(a)).toFixed(0),a=i*Math.PI/6;return 'M256 250L'+p(a)+'L'+p(a+.26)+'Z'}).join('')+'"/>'
  const decor=[
    slash('#fff',.3),slash('#c4ff37',.95),ball(74,120,46,.95)+ball(452,214,30,.9)+ball(410,66,20,.85),rays,
    '<path fill="url(#dots)" d="M0 0H512V512H0Z"/>',
    // sân pickleball: vạch bếp và vạch giữa chỉ ở ô giao
    '<g fill="none" stroke="#fff" stroke-width="7" opacity=".6"><path d="M120 60H392L520 470H-8Z"/><path d="M88 164H424M256 164V470"/></g>',
    slash('#fff',.34),rays+ball(430,110,38,.9)
  ]
  // Khung cắt hình hoàn chỉnh: đầu to ngang ảnh nhân vật trong site/av/ (Trung 25/12). Nền vẽ theo cả khung nên không bị cắt theo.
  const KHUNG=[51,34,410,410]
  const cache=new Map()
  // view: '' hình đầy đủ; 'f' 'h' 'a' ô chọn cả khuôn mặt; 'e' 'm' ô chọn phóng to đúng bộ phận.
  function draw(v,view=''){
    const key=view+encode(v)
    if(cache.has(key))return cache.get(key)
    const [eyeY,mouthY]=art.k.f[v.f],cap=art.k.a[v.a]
    const skin=rgb(colors.s[v.s-1]),base=rgb(colors.s[0])
    const move=(y,body)=>'<g transform="translate(0 '+y.toFixed(1)+')">'+body+'</g>'
    const defs=[
      tint('toc',ramps.c[v.c-1]),tint('ao',ramps.t[v.t-1]),
      '<clipPath id="dau"><path d="'+art.k.h[v.h]+'"/></clipPath>',
      cap?'<clipPath id="mu"><path d="'+cap+'"/></clipPath>':'',
      v.s>1?'<filter id="da" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="'+skin.map((n,i)=>[0,1,2].map(j=>i===j?(n/base[i]).toFixed(3):0).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0"/></filter>':'',
      '<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="11" cy="11" r="5" fill="#fff" opacity=".28"/></pattern>',
      '<radialGradient id="glow" cx=".5" cy=".38" r=".75"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#06142f" stop-opacity=".3"/></radialGradient>'
    ]
    const under=body=>cap?'<g clip-path="url(#mu)">'+body+'</g>':body
    const hair=body=>under('<g filter="url(#toc)">'+body+'</g>')
    const gear=art.a[v.a]||'',glasses=v.a>0&&v.a<=5
    const worn=!gear?'':glasses?move(eyeY-(v.a===5?240:256),gear):gear
    // Mũ và băng đổ bóng nhẹ xuống trán, vẽ trước mắt để mắt luôn sáng. Băng đô, tai nghe, hoa không đổ bóng.
    const cast=art.k.s[v.a]||(v.a>9?'':cap?'M140 212Q256 150 372 212V226Q256 166 140 226Z':'M140 238C166 158 346 158 372 238V252C346 174 166 174 140 252Z')
    const shade=gear&&!glasses&&cast?'<g clip-path="url(#tran)"><path fill="#7c3320" opacity=".26" d="'+cast+'"/></g>':''
    if(shade)defs.push('<clipPath id="tran"><path d="M151 120H361V262Q256 300 151 262Z"/></clipPath>')
    // Mặt dưới vành nón rộng nằm sau tóc và đầu.
    const body=(art.g[v.a]||'')+hair(art.r[v.h])+
      '<g'+(v.s>1?' filter="url(#da)"':'')+'><g clip-path="url(#dau)">'+art.f[v.f]+art.o[v.h]+'</g></g>'+
      '<g filter="url(#ao)">'+art.t[v.f]+'</g>'+shade+
      move(eyeY-240,art.e[v.e])+move(mouthY-360,art.m[v.m])+
      hair(art.h[v.h])+worn
    const box=view==='e'?[148,eyeY-62,216,130]:view==='m'?[176,mouthY-52,160,96]:view==='f'||view==='h'?[56,16,400,400]:view==='a'?(art.g[v.a]&&v.a!==10?[16,16,480,480]:[96,20,320,320]):KHUNG
    const flat=view&&view!=='b'
    const back=flat?'<rect width="512" height="512" fill="#33578a"/>':'<g transform="translate('+KHUNG[0]+' '+KHUNG[1]+') scale('+KHUNG[2]/512+')"><rect width="512" height="512" fill="#'+colors.b[v.b-1]+'"/><rect width="512" height="512" fill="url(#glow)"/>'+decor[v.b-1]+'</g>'
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.map(n=>Math.round(n)).join(' ')+'"><defs>'+defs.join('')+'</defs>'+back+body+'</svg>'
    const src='data:image/svg+xml;charset=utf-8,'+svg.replace(/[%#<>"\n]/g,encodeURIComponent)
    if(cache.size>=48)cache.delete(cache.keys().next().value)
    cache.set(key,src)
    return src
  }
  function image(code,fallback){
    const v=decode(code)
    return v?draw(v):fallback
  }
  function edit(code,save){
    let v=decode(code)||{...initial},tab=0
    const history=[],locks=new Set()
    const svg=(path,extra='')=>'<svg aria-hidden="true" viewBox="0 0 24 24"'+extra+'><path d="'+path+'"/></svg>'
    const lockIcon=on=>svg('M5 11H19V21H5ZM8 11V8Q8 3 12 3T16 '+(on?'8V11':'7'))
    const d=document.createElement('dialog')
    d.className='pik-editor'
    d.setAttribute('aria-label','Tạo hình đại diện')
    d.innerHTML=`<header><button class="pa-back" aria-label="Quay lại">${svg('M15 5L8 12L15 19')}</button><strong>Tạo hình đại diện</strong></header>
      <div class="pa-stage"><button class="pa-side pa-random">${svg('M4 4H20V20H4ZM8.5 8.5v.01M15.5 8.5v.01M12 12v.01M8.5 15.5v.01M15.5 15.5v.01')}<span>Ngẫu nhiên</span></button><img class="pa-view" alt="Hình xem trước"><button class="pa-side pa-undo">${svg('M9 5L4 10L9 15M4 10H14Q20 10 20 15T14 20H10')}<span>Hoàn tác</span></button></div>
      <nav>${labels.map((l,i)=>'<button>'+svg(icons[i])+'<span>'+l+'</span></button>').join('')}</nav>
      <section><div class="pa-row"><b></b><button class="pa-lock"></button></div><label class="pa-full"><input type="checkbox" checked><span>Dùng cả tóc, mắt, miệng của mẫu</span></label><div class="pa-palette"></div><div class="pa-grid"></div></section>
      <footer><button class="cta">Lưu thay đổi</button></footer>`
    document.body.append(d)
    const q=s=>d.querySelector(s)
    const section=q('section'),lock=q('.pa-lock'),undo=q('.pa-undo'),shuffle=q('.pa-random')
    function change(next){
      if(encode(next)===encode(v))return
      history.push(v);if(history.length>30)history.shift()
      v=next;render()
    }
    q('.pa-back').onclick=()=>d.close()
    shuffle.onclick=()=>change(random(v,locks))
    undo.onclick=()=>{if(history.length){v=history.pop();render()}}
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
    tabs.forEach((b,i)=>b.onclick=()=>{tab=i;section.scrollTop=0;render()})
    const full=()=>q('.pa-full input').checked
    // Bộ mẫu không đụng tới phần đã khóa.
    function choose(k,id){
      const next={...v,[k]:id}
      if(k==='f'&&full()){
        const sample=preset(id)
        next.s=sample.s
        for(const i of [1,2,3])if(!locks.has(i))for(const key of groups[i])next[key]=sample[key]
      }
      return next
    }
    let later=[]
    function flush(){
      const list=later
      const step=()=>{
        if(list!==later||!d.isConnected)return
        for(const paint of list.splice(0,3))paint()
        if(list.length)requestAnimationFrame(step)
      }
      if(list.length)requestAnimationFrame(step)
    }
    function option(k,id,at){
      const b=document.createElement('button')
      b.setAttribute('aria-pressed',id===v[k])
      if(k!=='b'&&colors[k]){
        b.setAttribute('aria-label',({s:'Màu da ',c:'Màu tóc ',t:'Màu áo '})[k]+id)
        b.style.setProperty('--mau','#'+colors[k][id-1])
        if(k==='c')b.className='pa-strand'
      }else if(k==='a'&&!id){b.className='pa-none';b.textContent='Không đeo'}
      else{
        const img=new Image()
        img.alt='';img.decoding='async'
        // Ô đầu vẽ ngay, ô khuất bên dưới vẽ ở các khung hình sau để máy yếu mở thẻ không khựng.
        const sample=k==='a'||k==='b'?{...v,[k]:id}:{...choose(k,id),a:0}
        const paint=()=>{img.src=draw(sample,k)}
        if(at<12||cache.has(k+encode(sample)))paint();else later.push(paint)
        b.append(img)
        b.setAttribute('aria-label',titles[groups.findIndex(g=>g.includes(k))]+' '+id)
      }
      b.onclick=()=>change(choose(k,id))
      return b
    }
    function render(){
      q('.pa-view').src=draw(v)
      undo.disabled=!history.length
      shuffle.disabled=locks.size===groups.length
      tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',i===tab);b.classList.toggle('pa-locked',locks.has(i))})
      const on=locks.has(tab)
      lock.innerHTML=lockIcon(on)+(on?'Đã khóa':'Khóa')
      lock.setAttribute('aria-pressed',on)
      lock.setAttribute('aria-label',(on?'Mở khóa ':'Giữ nguyên khi ngẫu nhiên: ')+labels[tab])
      q('.pa-row b').textContent=titles[tab]
      q('.pa-full').hidden=tab!==0
      const grid=q('.pa-grid'),palette=q('.pa-palette')
      later=[]
      grid.replaceChildren();palette.replaceChildren()
      grid.dataset.k=groups[tab][0]
      for(const k of groups[tab]){
        const area=colors[k]&&k!=='b'?palette:grid
        if(groups[tab].length>1&&area===palette)palette.innerHTML='<b>'+(k==='s'?'Màu da':'Màu tóc')+'</b>'
        ids[k].forEach((id,at)=>area.append(option(k,id,at)))
      }
      flush()
    }
    render()
    d.showModal()
  }
  return {encode,decode,image,edit,random,initial,ids,preset}
})()

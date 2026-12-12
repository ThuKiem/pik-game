// ---- chọn sân (bước 9) ----
// Trận thường, Thử thách ngày và bài tập dùng sân đã chọn (prefs.court); trận giải dùng sân của vòng (TOUR_COURT).
{const m=HASH.match(/court=(\w+)/);if(m&&COURTS_INFO[m[1]])prefs.court=m[1]}
const myCourt=()=>COURTS_INFO[prefs.court]?prefs.court:'park';
onHook('start',()=>{let k=myCourt();if(T2.playing){const t=tourOf(T2.lvl);if(t&&TOUR_COURT[t.round])k=TOUR_COURT[t.round]}setVenue(k)});
{const f=startDrill;startDrill=async id=>{setVenue(myCourt());return f(id)}}
function courtUI(){$('courtN').textContent=COURTS_INFO[myCourt()].name}
function renderCourtPick(){const L=$('cpL');L.innerHTML='';
 for(const[k,v]of Object.entries(COURTS_INFO)){const b=document.createElement('button');b.setAttribute('aria-pressed',k===myCourt());
  b.innerHTML=`<img alt="" src="courts/${k}.jpg"><span><b>${v.ic} ${v.name}</b><small>${v.sub}</small></span>`;
  b.onclick=()=>{prefs.court=k;savePrefs();courtUI();$('courtPick').hidden=true};L.append(b)}}
$('bCourt').onclick=()=>{renderCourtPick();$('courtPick').hidden=false};$('cpX').onclick=()=>{$('courtPick').hidden=true};
courtUI();

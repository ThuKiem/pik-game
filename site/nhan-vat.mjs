// Chín nhân vật: tên, tệp mô hình, chỉ số, chiêu. Tách từ index.html (M2, FIX-197), không đổi số liệu.
// Mã (moon, truu…) nằm trong dữ liệu người chơi, không đổi. Bảng mã và tên: docs/bang-ma-ten.md
export const CH={moon:{name:'Moon',age:'22 tuổi',h:1.62,file:'moon.glb'},
 truu:{name:'Trung',age:'25 tuổi',h:1.75,file:'truu.glb'},
 lyn:{name:'Hân',age:'10 tuổi',h:1.38,file:'lyn.glb'},
 su:{name:'Su',age:'6 tuổi',h:1.16,file:'su.glb'},
 ian:{name:'Lynh',age:'15 tuổi',h:1.60,file:'ian.glb'},
 kens:{name:'Hưng',age:'17 tuổi',h:1.70,file:'kens.glb'},
 minh:{name:'Minh',age:'34 tuổi',h:1.72,file:'minh.glb'},
 lan:{name:'Lan',age:'35 tuổi',h:1.64,file:'lan.glb'},
 camille:{name:'Camille',age:'45 tuổi',h:1.80,file:'camille.glb'}};
// character traits (plan: reach, run speed, power, and one special shot each)
export const TRAIT={
 truu:{reach:1.12,speed:1.0,power:1.12,win:1,bar:[90,60,90],sp:'thunder',spName:'Thunder Smash',spDesc:'Đầy Hứng khởi: cú Tấn công kế tiếp nhanh hơn 30%.',note:'Tay dài, đánh mạnh nhất'},
 moon:{reach:1.0,speed:1.03,power:1.0,win:1.4,bar:[65,72,65],sp:'perfect',spName:'Perfect Shot',spDesc:'Dễ Chuẩn hơn. Đầy Hứng khởi: Tấn công hoặc Lob rơi đúng góc xa.',note:'Nhanh, dễ Chuẩn'},
 lyn:{reach:.90,speed:1.05,power:.93,win:1,vreflex:.75,bar:[54,92,45],sp:'flash',spName:'Flash Volley',spDesc:'Phản xạ lưới nhanh. Đầy Hứng khởi: cú gần lưới cắm chéo góc.',note:'Chạy rất nhanh, vô lê giỏi'},
 su:{reach:.92,speed:1.16,power:.86,win:1,bar:[35,78,32],sp:'lowdink',spName:'Net Dink',spDesc:'Đầy Hứng khởi: cú Dink sát lưới, nảy thấp, đôi khi không đỡ nổi.',note:'Nhỏ nhất, bỏ nhỏ khéo'},
 ian:{reach:.97,speed:1.04,power:.96,win:1.15,bar:[58,84,55],sp:'speedup',spName:'Speed Up',spDesc:'Đầy Hứng khởi: Tấn công gần lưới tăng tốc vào chỗ trống.',note:'Nhanh, khéo, hay tăng tốc bất ngờ'},
 kens:{reach:1.08,speed:1.07,power:1.06,win:1,bar:[74,76,76],sp:'rocket',spName:'Rocket Drive',spDesc:'Đầy Hứng khởi: cú Drive kế tiếp rất nhanh, cắm sát vạch cuối.',note:'Toàn diện, ép bóng mạnh từ cuối sân'},
 // Minh, Lan (Trung duyệt 21/12): chỉ số chốt sau mô phỏng scripts/mo-phong-nhan-vat.mjs (Khó, đấu hai chiều với 6 nhân vật cũ): Minh 51% điểm, Lan 50%
 minh:{reach:1.07,speed:1.0,power:1.0,win:1.15,bar:[80,60,64],sp:'ironwall',spName:'Iron Wall',spDesc:'Đầy Hứng khởi: cú chặn gần lưới đẩy bóng sâu cuối sân.',note:'Phòng thủ chắc, chặn lưới vững'},
 lan:{reach:1.03,speed:1.0,power:1.01,win:1.2,bar:[72,62,68],sp:'ernie',spName:'Ernie',spDesc:'Đầy Hứng khởi: Volley sát lưới cắm góc, không kịp thì chéo sân.',note:'Khéo léo, đánh góc từ lưới'},
 // Camille (Trung chốt 25/12/2026: thay Mr.Pick trong danh sách chọn): chỉ số đã hạ cho gần ngang tám người kia, số đo ở docs/nhan-vat-an.md. Chiêu riêng Ribbon Spin (26/12/2026) nằm ở móc 'hit' cạnh bongManh trong index.html.
 camille:{reach:1.03,speed:1.0,power:.98,win:1.15,bar:[72,62,60],sp:'ribbon',spName:'Ribbon Spin',spDesc:'Đầy Hứng khởi: Dink, Drop xoáy ngang, nảy xong lượn ra biên.',note:'Bỏ nhỏ, đánh góc rất hiểm'}};

// ==== CÔNG TẮC MỞ NHÂN VẬT ẨN ====
// Serene, Ren, Marcus, Luiza đã có đủ đồ 2D, 3D và ảnh cầm cúp (26/12/2026). Ghi mã vào đây là mở, ví dụ ['serene','marcus']. Các bước còn lại: docs/nhan-vat-an.md, mục Mở một nhân vật.
export const MO=[];
/** Chín người gốc, không bao giờ đổi: máy tự chọn người theo hạt giống chung giữa nhiều máy (Giải nhóm, đấu mạng) và bộ thẻ sưu tập đếm theo danh sách này, để mở thêm người không làm đổi trận đang dở. */
export const NV_GOC=Object.keys(CH);
// Ai cũng chọn được. Mọi máy cùng một danh sách này, kể cả máy còn giữ Mr.Pick.
export const NV=[...NV_GOC,...MO];
// Mr.Pick thôi nằm trong danh sách từ 26/12/2026. Người đang dùng thì giữ (giuCu). Dữ liệu cũ, giải đang dở, máy khác gửi tới vẫn có mã này.
export const NV_CU=['mrpick'];
// Danh sách lúc Mr.Pick còn trong đội: các giải World Tour lập trước ngày đó dựng lại đối thủ theo danh sách này.
export const NV_TRUOC=['moon','truu','lyn','su','ian','kens','minh','lan','mrpick'];

// ---- Nhân vật ẩn: chỉ gặp ở giải đấu, người chơi chưa chọn được. Để dành cho đợt ra mắt nhân vật mới.
// Ghi vào CH và TRAIT ở dạng không liệt kê: Object.keys/entries(CH) vẫn là chín người, nên màn chọn, Cúp, Luyện tập, Giải nhóm,
// đấu mạng không đổi. CH[mã] và TRAIT[mã] vẫn đọc được để dựng trận.
// Dữ liệu từ ngoài (đã lưu, đấu mạng) phải hỏi chonDuoc(mã), không hỏi CH[mã]. an:1 là tệp nằm riêng ở site/an/, không tải trước.
// Chỉ số đặt cao hơn chín người; số đo và cân lại khi ra mắt: docs/nhan-vat-an.md.
const themAn=(bang,them)=>{for(const k in them)Object.defineProperty(bang,k,{value:them[k],enumerable:false,configurable:true})};
themAn(CH,{
 serene:{name:'Serene',age:'28 tuổi',h:1.66,file:'an/serene.glb',an:1},
 ren:{name:'Ren',age:'20 tuổi',h:1.74,file:'an/ren.glb',an:1},
 'camille-ck':{...CH.camille,file:'an/camille-ck.glb',an:1}, // Camille mặc đầm mận chín: chỉ còn ở giải Paris vào từ trước 26/12/2026
 marcus:{name:'Marcus',age:'31 tuổi',h:1.94,file:'an/marcus.glb',an:1},
 luiza:{name:'Luiza',age:'24 tuổi',h:1.78,file:'an/luiza.glb',an:1},
 mrpick:{name:'Mr.Pick',age:'52 tuổi',h:1.71,file:'an/mrpick.glb',an:1}});
themAn(TRAIT,{
 // Mr.Pick (mẫu 09, Trung duyệt): bộ E-20 của docs/mr-pick.md, đo lại bằng mô hình thật (D-20 đo bằng bản sao Minh thì hơi yếu). Soft Reset: đỡ Drive, Smash hoặc Speed Up bằng Dink, Drop thì bóng bay chậm hơn 20%, xoáy ngược, rơi êm vào bếp.
 mrpick:{reach:1.10,speed:1.02,power:1.01,win:1.40,bar:[86,65,68],sp:'softreset',spName:'Soft Reset',spDesc:'Đầy Hứng khởi: đỡ Drive, Smash thành Dink, Drop êm vào bếp.',note:'Điềm tĩnh, hóa giải bóng mạnh'}});
const chieu=k=>({sp:TRAIT[k].sp,spName:TRAIT[k].spName,spDesc:TRAIT[k].spDesc}); // bản đầu dùng lại chiêu có sẵn
themAn(TRAIT,{
 serene:{reach:1.06,speed:1.08,power:1.02,win:1.25,vreflex:.78,bar:[80,82,68],...chieu('lyn'),note:'Bắt vô lê, chặn lưới rất nhanh'},
 ren:{reach:1.13,speed:1.13,power:1.04,win:1.5,bar:[82,86,64],...chieu('mrpick'),note:'Bền bỉ, gần như không tự hỏng'},
 'camille-ck':TRAIT.camille,
 marcus:{reach:1.17,speed:1.04,power:1.15,win:1.25,bar:[94,62,94],...chieu('truu'),note:'Giao mạnh, đập uy lực'},
 luiza:{reach:1.11,speed:1.16,power:1.08,win:1.35,bar:[80,92,75],...chieu('ian'),note:'Chạy rất nhanh, phản công gắt'}});
/** Mã hợp lệ cho người chơi thật: dữ liệu đã lưu, máy khác gửi tới. Mr.Pick vẫn hợp lệ vì có người còn giữ. */
export const chonDuoc=k=>coTrongDs(k)||NV_CU.includes(k);
/** Có trong danh sách chọn trên máy này không: chín người, người đã mở, thêm Mr.Pick với người còn giữ. */
export const coTrongDs=k=>typeof k==='string'&&Object.prototype.propertyIsEnumerable.call(CH,k);
/** Thư mục tệp của một nhân vật: 'an/' hoặc ''. */
export const nha=k=>typeof k==='string'&&Object.hasOwn(CH,k)&&CH[k].an?'an/':'';
// nha: chặng World Tour là sân nhà. Không có nha: khách mời lưu động. ck: mã mặc ở trận chung kết.
export const AN={
 serene:{nha:'singapore-open',que:'Singapore'},ren:{nha:'tokyo-masters',que:'Tokyo'},
 luiza:{nha:'paris-invitational',que:'Paris'},marcus:{nha:'world-finals',que:'New York'},mrpick:{que:'Việt Nam'}};
// Giải Paris vào từ trước 26/12/2026 có thể đã chốt Camille là chủ nhà: vẫn đọc được, không bốc mới.
Object.defineProperty(AN,'camille',{value:{nha:'paris-invitational',que:'Paris',ck:'camille-ck'},enumerable:false});
// Chỉ số và chiêu riêng lúc ra mắt, đã đo cho ngang chín người (docs/nhan-vat-an.md, mục Chỉ số lúc ra mắt). Chưa mở thì họ vẫn đánh theo TRAIT ở trên.
export const TRAIT_MO={
 serene:{reach:1.0,speed:1.05,power:.97,win:1.2,bar:[65,82,56],sp:'orchid',spName:'Orchid Drop',spDesc:'Đầy Hứng khởi: vô lê êm sát lưới, bóng nảy xong gần như đứng lại.',note:'Bắt vô lê, chặn lưới rất nhanh'},
 ren:{reach:1.02,speed:1.02,power:.96,win:1.15,bar:[70,74,54],sp:'wind',spName:'Second Wind',spDesc:'Đầy Hứng khởi: bóng sắp chạm lưới được nâng qua, rơi sâu trong sân.',note:'Bền bỉ, rất ít khi tự hỏng'},
 marcus:{reach:1.12,speed:.96,power:1.10,win:1,bar:[90,48,88],sp:'titan',spName:'Titan Slam',spDesc:'Đầy Hứng khởi: cú giao hoặc Smash kế tiếp nện rất mạnh, nảy vọt.',note:'Giao mạnh, đập uy lực'},
 luiza:{reach:1.0,speed:1.10,power:1.0,win:1,bar:[65,92,65],sp:'samba',spName:'Samba Counter',spDesc:'Đầy Hứng khởi: đỡ Drive, Smash là trả ngay cú nhanh hơn.',note:'Chạy rất nhanh, phản công gắt'}};
// Người đã mở: hiện ra trong CH, TRAIT và thôi là khách bất ngờ. Tệp vẫn ở an/, giải đang dở đã chốt gặp họ thì vẫn gặp.
for(const k of MO){
 Object.defineProperty(CH,k,{value:CH[k],enumerable:true,configurable:true});Object.defineProperty(TRAIT,k,{value:TRAIT_MO[k],enumerable:true,configurable:true});
 Object.defineProperty(AN,k,{value:AN[k],enumerable:false,configurable:true});
}
/** Người đang dùng Mr.Pick giữ lại: hiện trong danh sách chọn như trước và thôi là khách bất ngờ. Gọi lúc mở trang, trước khi đọc nhân vật đã lưu. */
export function giuCu(k){
 if(!NV_CU.includes(k))return false;
 for(const bang of[CH,TRAIT])Object.defineProperty(bang,k,{value:bang[k],enumerable:true,configurable:true});
 Object.defineProperty(AN,k,{value:AN[k],enumerable:false,configurable:true});
 return true;
}
/** Ai còn giữ Mr.Pick: đang chọn, đã được giữ từ trước, hoặc sổ sự nghiệp / World Tour trên máy này có trận đánh bằng Mr.Pick. */
export function dangGiu(prefs,store){
 return NV_CU.filter(k=>{
  if(prefs?.me===k||Array.isArray(prefs?.giu)&&prefs.giu.includes(k))return true;
  try{for(let i=0;i<store.length;i++){
   const ma=store.key(i);
   if(/^pik_sn_v1:/.test(ma)){const s=JSON.parse(store.getItem(ma));if(s?.mo?.['choi-'+k]||Object.values(s?.may||{}).some(m=>m?.[k]>0))return true}
   else if(/^pik_wt_v1:/.test(ma)){const s=JSON.parse(store.getItem(ma));if(s?.mas?.[k]?.m>0||Object.values(s?.run||{}).some(r=>r?.char===k))return true}
  }}catch{}
  return false;
 });
}
// Cúp mức Khó: 10% mỗi giải mới, một người, ở Bán kết (chặng 4) hoặc Chung kết (chặng 5). Khách lưu động (Mr.Pick) hiếm nhất, bằng nửa mỗi người kia.
export const AN_CUP={tiLe:.10,vong:[4,5]};
export function anChoCup(lvl,random=Math.random){
 if(lvl!=='hard'||random()>=AN_CUP.tiLe)return null;
 const ds=Object.keys(AN).flatMap(k=>AN[k].nha?[k,k]:[k]);
 return{ma:ds[Math.floor(random()*ds.length)],r:AN_CUP.vong[random()<.5?0:1]};
}

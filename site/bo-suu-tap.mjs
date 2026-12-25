import {bo,tongBo} from './su-nghiep.mjs'
import {CH} from './nhan-vat.mjs'
import {KHOA} from './hoc-vien.mjs'
import {SEASON} from './world-tour.mjs'
import {CATALOG} from './world-tour-rewards.mjs'
import {quaTour} from './do-tour.mjs'

// Thứ tự trong từng bộ theo danh mục ID, không phụ thuộc vào bản dịch.
export const danhMuc={
 hoChieu:['Hộ chiếu World Tour','ho-chieu','Vòng quanh thế giới','Mỗi chặng World Tour có quà riêng để mang về.'],
 cup:['Tủ cúp','tu-cup','Vua Giải đấu','Vô địch cả giải đơn và đôi ở ba mức.'],
 doiHinh:['Đội hình','doi-hinh','Huấn luyện viên','Mỗi nhân vật có 3 nấc thẻ ở mốc 5, 15 và 50 trận thắng.'],
 dauSan:['Dấu sân','dau-san','Khách quen mọi sân','Thắng một trận trên mỗi sân.'],
 kyNang:['Kỹ năng','ky-nang','Bậc thầy kỹ thuật','Mỗi khoa cần đủ 6 bài đạt Bạc trở lên.'],
 khoanhKhac:['Khoảnh khắc','khoanh-khac','Người của khoảnh khắc','Ghi lại những pha bóng và trận đấu đáng nhớ.'],
 keVot:['Kệ vợt','ke-vot','Nhà sưu tầm','Vợt đặc biệt nhận từ các giải.'],
 gioiOi:['Giời ơi đất hỡi','gioi-oi','Thánh tấu hài','Thua đau hay đánh hỏng vẫn có thứ mang về khoe.']
}
const kk=[
 ['Đường dài','Một pha bóng 50 chạm',50],
 ['Nhịp vàng','10 cú Chuẩn liên tiếp, từ mức Vừa',10],
 ['Tay êm','15 cú Dink liên tiếp không hỏng',15],
 ['Búa tạ','Thắng 5 pha bằng Smash trong một trận',5],
 ['Tường thép','Thắng 5 pha bằng vô lê trong một trận',5],
 ['Giao bóng ăn điểm','3 quả giao ăn điểm trực tiếp trong một trận, từ mức Vừa',3,'giao-bong-an-diem'],
 ['Tuyệt kỹ','Thắng 3 pha bằng cú đặc biệt trong một trận',3],
 ['Thoát hiểm','Thắng sau khi máy lên 10 điểm trước',1],
 ['Đa phong cách','Thắng bằng đủ 4 lối chơi',4],
 ['Bộ đôi ăn ý','Thắng 10 trận đôi với cùng một đồng đội',10,'bo-doi-an-y'],
 ['Nghẹt thở','Thắng chung kết với cách biệt đúng 2 điểm',1,null,'Chung kết nào mà không thót tim?'],
 ['Trận sạch','Thắng từ mức Vừa, không lỗi bếp, không giao hỏng',1,null,'Sạch từ đầu tới cuối.']
]
const hai=[
 ["gioi-oi/nam-cham-hut-bong.webp","Nam châm hút bóng","Bị bóng trúng người 5 lần, cộng dồn","Sân rộng 82 mét vuông, bóng chỉ mê mỗi bạn.","Đứng đâu bóng cũng tìm tới.","Số nhọ"],
 ["gioi-oi/mo-tiec-som.webp","Mở tiệc sớm","Dẫn 10–5 hoặc hơn rồi vẫn thua","Bánh kem đặt rồi, giờ hủy không kịp.","Đừng vội gọi bánh kem.","Số nhọ"],
 ["gioi-oi/trung-ngong.webp","Trứng ngỗng","Thua 0–11","Mang về luộc, đủ cả nhà ăn.","Tròn trịa, không một điểm.","Số nhọ"],
 ["gioi-oi/oan-gia-ngo-hep.webp","Oan gia ngõ hẹp","Thua cùng một nhân vật 5 trận liền","Kiếp trước chắc bạn còn nợ người ta.","Có người cứ gặp là bạn thua.","Số nhọ"],
 ["gioi-oi/tho-va-luoi.webp","Thợ vá lưới","Đánh vào lưới 20 lần trong một trận","Lưới thủng chỗ nào, bạn thuộc lòng chỗ đó.","Bạn và cái lưới thân nhau quá.","Vụng về có nghề"],
 ["gioi-oi/bep-truong.webp","Bếp trưởng","Phạm lỗi vùng bếp 3 lần trong một trận","Đam mê nấu nướng, lỡ cầm nhầm vợt.","Vào bếp hơi nhiều.","Vụng về có nghề"],
 ["gioi-oi/tuong-dai.webp","Tượng đài","Để bóng nảy hai lần 8 lần trong một trận đơn","Phường đang xin kinh phí xây bệ.","Đứng đẹp thì đẹp, mà bóng nảy mất rồi.","Vụng về có nghề"],
 ["gioi-oi/khai-mac-dai-dong.webp","Khai mạc dài dòng","Quá 10 giây chưa giao, 3 lần trong một trận","Kính thưa quý vị đại biểu, kính thưa trái bóng…","Cả sân đang chờ bạn giao bóng.","Vụng về có nghề"],
 ["gioi-oi/moi-co.webp","Mỏi cổ","Thắng khi hơn nửa số cú của bạn là Lob","Đối thủ xin số phòng khám xương khớp.","Cứ cho bóng lên trời.","Thắng kiểu gì vậy"],
 ["gioi-oi/di-nhe-noi-khe.webp","Đi nhẹ nói khẽ","Thắng từ mức Vừa, không đánh cú Smash hay Drive nào","Êm như đi học về trễ, sợ mẹ biết.","Thắng mà không ai nghe tiếng.","Thắng kiểu gì vậy"],
 ["gioi-oi/troi-do.webp","Trời độ","Thắng từ mức Vừa khi cú lệch nhịp nhiều hơn cú Chuẩn","Không hiểu sao thắng. Đừng hỏi, cứ nhận.","Đánh lệch nhịp mà vẫn thắng.","Thắng kiểu gì vậy"],
 ["gioi-oi/xin-loi-lo-tay.webp","Xin lỗi, lỡ tay","Thắng 5 pha vì bóng trúng người đối thủ, cộng dồn","Em tưởng chỗ đó trống.","Bóng đi lạc vào người ta.","Thắng kiểu gì vậy"],
 ["gioi-oi/khach-moi-danh-du.webp","Khách mời danh dự","Thắng trận đôi mà mọi pha thắng trực tiếp đều của đồng đội","Bạn có mặt là quý lắm rồi.","Cứ để đồng đội lo.","Đánh đôi éo le"],
 ["gioi-oi/ganh-cong-lung.webp","Gánh còng lưng","Thắng trận đôi khi bạn đánh từ 70% số cú của đội","Đồng đội gửi lời cảm ơn từ ghế đá.","Đồng đội đang ngắm cảnh.","Đánh đôi éo le"],
 ["gioi-oi/cua-ai-nguoi-nay-do.webp","Của ai người nấy đỡ","3 lỗi đỡ giao sai người, cộng dồn","“Của anh!” “Của em!” Cuối cùng là của đội bạn.","Hai người nhìn nhau, bóng rơi ở giữa.","Đánh đôi éo le"],
 ["gioi-oi/thay-ban-nhu-thay-vo.webp","Thay bạn như thay vớ","Thắng trận đôi với đủ 8 đồng đội","Chung tình với mỗi chiến thắng.","Mỗi trận một đồng đội.","Đánh đôi éo le"],
 ["gioi-oi/huan-luyen-vien-ghe-nhua.webp","Huấn luyện viên ghế nhựa","Xem trọn 5 trận máy đấu máy","Tay cầm ly trà đá, miệng chỉ đạo cả hai bên.","Ngồi xem cũng là một môn.","Ngoài sân"],
 ["gioi-oi/hoi-duong-sinh.webp","Hội dưỡng sinh","Thắng một trận từ 5 tới 6 giờ sáng","Đánh xong vẫn kịp tô phở đầu tiên.","Dậy sớm hơn gà.","Ngoài sân"],
 ["gioi-oi/tuan-loc-di-lac.webp","Tuần lộc đi lạc","Đeo Vớ Tuần Lộc thắng một trận vào tháng 6, 7 hoặc 8","Nóng 39 độ, vẫn giữ tinh thần lễ hội.","Đi đôi vớ này nhầm mùa.","Ngoài sân"],
 ["gioi-oi/tho-cat-toc-tap-su.webp","Thợ cắt tóc tập sự","Bấm đổi hình đại diện ngẫu nhiên 50 lần trong một lần mở","Cuối cùng vẫn chọn kiểu đầu tiên.","Đổi kiểu tóc tới khi mỏi tay.","Ngoài sân"]
]
const san={park:'cong-vien',hall:'hall',lantern:'lantern',ciputra:'cipu',hanoi:'ha-noi',singapore:'singapore',tokyo:'tokyo',paris:'paris',danang:'da-nang',hcm:'tp-hcm',newyork:'new-york'}
const muc={easy:'Dễ',mid:'Vừa',hard:'Khó'}

const noi=Object.fromEntries(SEASON.events.map(e=>[e.id,e.place]))
const chang=Object.fromEntries(CATALOG.map(x=>[x.id,noi[x.eventId]||'Cả mùa giải']))
const qua=Object.fromEntries(quaTour.map(x=>[x.id,x]))
// Năm vợt còn chờ mở (PR #272). Mở cây nào thì bỏ cây đó khỏi đây và thêm hình ở items/o/.
export const sapCo={'vot-legend':'Vợt LEGEND','vot-phuong-hoang':'Vợt Phượng Hoàng','vot-thu-khoa':'Vợt Thủ Khoa','vot-ba-muoi-ngay':'Vợt Ba Mươi Ngày','vot-trang-luoi':'Vợt Trắng Lưới'}

function noiDung(k,id,i,courts){
 if(k==='hoChieu'||k==='keVot'){
  if(sapCo[id])return {ten:sapCo[id],dk:'Cây vợt này sắp ra mắt.',sap:true,anh:null}
  const x=qua[id]||{name:'Vợt vàng',cach:'Vô địch Giải Khó'}
  return {ten:x.name,dk:x.cach,nhom:k==='hoChieu'?chang[id]:undefined,anh:'items/o/'+id+'.webp'}
 }
 if(k==='khoanhKhac'){
  const [ten,dk,n,file,goi]=kk[i]
  return {ten,dk,n,goi,anh:'su-nghiep/khoanh-khac/'+(file||id)+'.webp'}
 }
 if(k==='gioiOi'){
  const [file,ten,dk,cau,goi,nhom]=hai[i]
  return {ten,dk,cau,goi,nhom,anh:'su-nghiep/'+file}
 }
 if(k==='cup'){
  const [loai,lv]=id.split('-'),d=loai==='doi'?'Đôi':'Đơn'
  return {ten:muc[lv]+' · '+d,dk:'Vô địch Giải '+muc[lv]+' khi đánh '+d.toLowerCase(),anh:'su-nghiep/bia/tu-cup.webp'}
 }
 if(k==='doiHinh'){
  const [key,n]=id.split('-'),ten=CH[key].name
  return {key,n:+n,ten,dk:'Thắng '+n+' trận với '+ten,anh:'av/'+key+'.png'}
 }
 if(k==='kyNang'){
  const khoa=KHOA[id.slice(5)]
  return {ten:khoa.ten,dk:'Đạt Bạc trở lên ở cả 6 bài '+khoa.ten,n:khoa.bai.length,anh:'hoc-vien/huy-bac.webp'}
 }
 const key=id.slice(4),ten=courts[key].name
 return {ten,dk:'Thắng một trận ở sân '+ten,anh:'san/'+san[key]+'-back-doc.webp'}
}

export function tapHop(p,courts,keys=Object.keys(danhMuc)){
 const nhom=keys.map(k=>{
  const [ten,file,hieu,dk]=danhMuc[k]
  const ds=bo[k].map((id,i)=>{
   const co=!!p.mo[id],a=noiDung(k,id,i,courts)
   if(!co&&a.goi){
    const hai=k==='gioiOi'
    return {id,co,an:true,nhom:a.nhom,ten:hai?a.ten:'Ô bí mật',anh:hai?a.anh:null,goi:a.goi}
   }
   const n=a.n||1,v=co?n:Math.min(n,p.tienTrinh[a.key||id]||0)
   return {...a,id,co,v,n,ngay:p.mo[id]}
  })
  const {co,tong}=tongBo(p.mo,[k])
  return {k,ten,hieu,dk,ds,co,tong,du:co===tong,anh:'su-nghiep/bia/'+file+'.webp'}
 })
 return {...tongBo(p.mo,keys),nhom}
}

// Một ô theo mã, dùng cho món ghim. Mã nhận từ máy khác phải qua đây, không có thì bỏ.
export function oTheoMa(id,courts){
 const k=Object.keys(danhMuc).find(k=>bo[k].includes(id))
 if(!k||sapCo[id])return null
 const a=noiDung(k,id,bo[k].indexOf(id),courts)
 const ten=k==='cup'?'Cúp '+a.ten:k==='doiHinh'?a.ten+' · '+a.n+' trận':k==='dauSan'?'Sân '+a.ten:a.ten
 return {k,id,ten,anh:a.anh}
}

// Chỉ xét ô vừa mở ở lần chốt trận này. Các ô hài mở cùng lúc đều vẫn có trong bộ.
export function sauTran(tap,moi=[]){
 const ds=tap.nhom.flatMap(b=>b.ds.filter(x=>x.co&&moi.includes(x.id)).map(x=>({...x,k:b.k})))
 const hai=ds.find(x=>x.k==='gioiOi')
 const chon=hai||ds.find(x=>x.k==='khoanhKhac')||ds[0]
 return chon&&{...chon,them:ds.length-1}
}

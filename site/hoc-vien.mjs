// Học viện PIK!: nội dung khoa, luật từng bài, chấm huy chương, trình độ và nhận xét.
// Không dùng DOM hay THREE để chạy được trong kiểm thử (src/hoc-vien.test.mjs). Phần nối trận và màn hình ở site/index.html.
// Tọa độ sân (mét): người chơi ở z > 0, HLV ở z < 0, x dương là bên phải người chơi. Sân 6,1 × 13,41 m, bếp 2,13 m mỗi bên.
export const W=6.1,L=13.41,K=2.13,LUOI=.86;
export const CAO=.6; // cú dink "thấp": đỉnh lưới + 60 cm
export const MUC=['easy','mid','hard','pro'];
export const HUY=['','Đã học','Đồng','Bạc','Vàng'];
export const CAN={2:1,3:2,4:3}; // số lượt đạt để có Đồng (Vừa), Bạc (Khó), Vàng (Pro)

// HLV khó dần theo mức: x là độ rộng đưa bóng, T thời gian bay, w xoáy, than tỉ lệ đánh vào thân, loi tỉ lệ HLV tự hỏng trong bài thi, met phần hỏng thêm mỗi mét phải chạy
const HLV={
 easy:{x:.8,T:1.24,w:-8,rong:.8,than:0,loi:.2,met:.16},
 mid:{x:1.2,T:1.1,w:-15,rong:1.2,than:0,loi:.12,met:.13},
 hard:{x:1.6,T:.98,w:-20,rong:1.6,than:.12,loi:.07,met:.11},
 pro:{x:1.9,T:.92,w:-28,rong:1.95,than:.2,loi:.045,met:.095}};

const BEP=[-W/2,W/2,-K,0];
const ben=(s,m)=>s>0?[m,W/2,-K,0]:[-W/2,-m,-K,0];
const SAN=[-W/2,W/2,-L/2,0],sau=m=>[-W/2,W/2,-L/2,-m],SATLUOI=[.3,K+.35],CUOI=[0,L/2-.55],HLUOI=[-.2,-(K+.35)],HCUOI=[0,-(L/2-.8)];
// các kiểu bóng HLV đưa: x độ rộng (nhân với độ rộng của mức), z chỗ rơi, T thời gian bay [Dễ, Vừa, Khó, Pro], w xoáy
const BONG={
 sau:{x:.85,z:[L/2-1.7,L/2-1.1],T:[1.45,1.3,1.08,.96],w:18},
 epsau:{x:1,z:[L/2-1.1,L/2-.6],T:[1.4,1.22,1,.88],w:35},
 giua:{x:.85,z:[L/2-3.1,L/2-2.4],T:[1.42,1.28,1.05,.92],w:12},
 thap:{x:.85,z:[L/2-3.2,L/2-2.5],T:[1.4,1.27,1.14,1.04],w:-24},
 nong:{x:.9,z:[K+.9,K+1.5],T:[1.5,1.36,1.2,1.1],w:0},
 cao:{x:.7,z:[K+1.7,K+2.4],T:[1.9,1.75,1.6,1.5],w:0},
 dink:{x:1,z:[K*.45,K*.8],T:[1.24,1.1,.98,.92],w:-15}};
const trong=(p,z)=>p.x>=z[0]-.03&&p.x<=z[1]+.03&&p.z>=z[2]-.03&&p.z<=z[3]+.03;

export const KHOA={
 dink:{id:'dink',ten:'Dink',vi:'Bỏ nhỏ',hlv:'su',icon:'dink',
  gioi:'Đánh nhẹ cho bóng rơi vào bếp, buộc đối thủ đánh từ dưới lên.',loi:'Giữ bóng thấp trước, rồi hãy nghĩ tới góc.',
  bai:[
   {id:'dink-1',so:1,ten:'Dink thẳng',ngan:'{can} trong 10 bóng rơi vào bếp',kieu:'le',tong:10,can:[7,8,9,10],
    may:'Đưa từng quả dink vào bếp của bạn.',ban:'Đứng sau vạch bếp, đánh Dink {lúc}.',dat:'{can} trong 10 quả rơi vào bếp đối diện.',noi:'Dink nhẹ vào bếp đối diện.'},
   {id:'dink-2',so:2,ten:'Dink chéo sát biên',ngan:'{can} trong 10 bóng rơi vào dải sát biên',kieu:'le',tong:10,can:[6,7,8,9],
    may:'Đưa bóng lần lượt sang hai bên.',ban:'Trượt ngón về phía ô vàng, đánh Dink {lúc}.',dat:'{can} trong 10 quả rơi vào ô vàng sát biên, trong bếp.',noi:'Trượt ngón về phía ô vàng.'},
   {id:'dink-3',so:3,ten:'Giằng bóng',ngan:'Một chuỗi {can} cú, bóng luôn thấp',kieu:'giang',luot:[5,5,4,3],can:[8,12,18,25],
    may:'Dink trả liên tục, càng lâu càng kéo rộng.',ban:'Giữ bóng trong bếp và thấp, chờ nhịp rồi đánh Dink {lúc}.',dat:'Một chuỗi {can} cú liền, không cú nào cao quá 60 cm trên mép lưới. Bạn có {luot} lượt.',noi:'Giữ bóng thấp, không vội.'},
   {id:'dink-4',so:4,ten:'Đổi hướng',ngan:'{can} trong 16 cú vào đúng bên',kieu:'huong',tong:16,can:[9,11,13,15],
    may:'Dink trả liên tục.',ban:'Mỗi cú một ô vàng, trái rồi phải. Trượt ngón theo ô vàng.',dat:'{can} trong 16 cú rơi vào ô vàng.',noi:'Nhìn ô vàng, đổi hướng từng cú.'},
   {id:'dink-5',so:5,ten:'Chờ bóng cao',ngan:'{can} trong 10 lần tấn công đúng lúc',kieu:'cho',tong:10,can:[5,6,7,8],
    may:'Dink thấp, rồi bất ngờ để lộ một quả cao.',ban:'Bóng thấp thì Dink. Bóng cao thì Drive để thành Smash.',dat:'{can} trong 10 lần: giữ dink cho tới khi có bóng cao rồi tấn công vào sân.',noi:'Thấp thì Dink, cao thì Drive.'},
   {id:'dink-6',so:6,ten:'Thi khoa',ngan:'Đấu dink với HLV, chạm {can}',kieu:'thi',can:[5,5,5,5],thi:true,
    may:'Đấu dink thật. HLV chạy càng xa càng dễ hỏng.',ban:'Bóng phải rơi trong bếp. Kéo HLV sang hai bên để ép lỗi.',dat:'Được {can} điểm trước HLV.',noi:'Kéo HLV sang hai bên.'}]}};
// Bài của các khoa khác khai báo bằng dữ liệu: vt, hv chỗ đứng của bạn và HLV; nap kiểu bóng; nut các cú được dùng; vung ô vàng; cao trần trên mép lưới (mét).
// le: từng quả · chon: mỗi quả một tình huống (bien), phải chọn đúng cú · phoi: chuỗi cú (buoc) với HLV đánh trả · dau: đấu điểm với HLV
const LE={kieu:'le',tong:10};
KHOA.drop={id:'drop',ten:'Drop',vi:'Thả bóng',hlv:'moon',icon:'drop',gioi:'Từ cuối sân, thả bóng rơi êm vào bếp để có thời gian lên lưới.',loi:'Đừng vội đánh mạnh. Thả êm rồi tiến lên.',bai:[
 {id:'drop-1',so:1,ten:'Thả từ cuối sân',...LE,can:[6,7,8,9],vt:CUOI,hv:HLUOI,nap:'sau',nut:['drop'],vung:()=>BEP,ngan:'{can} trong 10 bóng rơi vào bếp',
  may:'Đứng ở lưới, đánh sâu về cuối sân.',ban:'Đứng cuối sân, đánh Drop {lúc}.',dat:'{can} trong 10 quả rơi vào bếp đối diện.',noi:'Thả bóng êm vào bếp.'},
 {id:'drop-2',so:2,ten:'Thả vào hai góc',...LE,can:[6,7,8,9],vt:CUOI,hv:HLUOI,nap:'sau',nut:['drop'],vungs:[ben(-1,.8),ben(1,.8)],ngan:'{can} trong 10 bóng vào đúng góc',
  may:'Đánh sâu về cuối sân.',ban:'Trượt ngón về phía ô vàng, đánh Drop {lúc}.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Thả vào góc có ô vàng.'},
 {id:'drop-3',so:3,ten:'Thả khi bị ép sâu',...LE,can:[6,7,8,9],vt:CUOI,hv:HLUOI,nap:'epsau',nut:['drop'],vung:()=>BEP,ngan:'{can} trong 10 bóng khi HLV ép sát vạch',
  may:'Đánh nhanh, sát vạch cuối sân.',ban:'Lùi lại, chờ bóng hạ xuống rồi Drop {lúc}.',dat:'{can} trong 10 quả rơi vào bếp.',noi:'Bóng sâu và nhanh, giữ bình tĩnh.'},
 {id:'drop-4',so:4,ten:'Thả từ giữa sân',...LE,can:[6,7,8,9],vt:[0,L/2-2.2],hv:HLUOI,nap:'thap',nut:['drop'],vungs:[BEP,ben(-1,.4),ben(1,.4)],ngan:'{can} trong 10 bóng đưa pha bóng về thế cân bằng',
  may:'Đánh thấp vào chỗ bạn đang đứng giữa sân.',ban:'Đánh Drop {lúc} vào ô vàng để hãm nhịp, còn gọi là reset.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Hãm nhịp, thả bóng về bếp.'},
 {id:'drop-5',so:5,ten:'Thả rồi lên lưới',kieu:'phoi',tong:8,can:[4,5,6,7],vt:CUOI,hv:HLUOI,nap:'sau',buoc:[{nut:['drop'],vung:()=>BEP,noi:'Thả bóng vào bếp'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Lên lưới, Dink!'}],ngan:'{can} trong 8 lượt Drop rồi Dink',
  may:'Đánh sâu, rồi dink trả khi bạn lên lưới.',ban:'Cú một Drop vào bếp. Nhân vật tiến lên, cú hai Dink {lúc}.',dat:'{can} trong 8 lượt cả hai cú đều vào bếp.',noi:'Drop, tiến lên, rồi Dink.'},
 {id:'drop-6',so:6,ten:'Thi khoa',thi:true,kieu:'phoi',tong:10,can:[5,6,7,8],vt:CUOI,hv:HLUOI,nap:'epsau',buoc:[{nut:['drop'],vung:()=>BEP,noi:'Thả bóng vào bếp'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Dink!'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Dink thêm một cú'}],ngan:'{can} trong 10 lượt cú thứ ba',
  may:'Ép bạn sát vạch cuối, rồi dink trả hai cú.',ban:'Drop, tiến lên, rồi Dink hai cú liền.',dat:'{can} trong 10 lượt cả ba cú đều vào bếp.',noi:'Drop, rồi hai cú Dink.'}]};
const GIUA=[0,L/2-1.5],THAN=[-.95,.95,-L/2,-K];
KHOA.drive={id:'drive',ten:'Drive',vi:'Đánh mạnh',hlv:'truu',icon:'drive',gioi:'Đánh mạnh, thấp qua lưới để ép đối thủ đỡ vội.',loi:'Mạnh thôi chưa đủ. Bóng phải thấp và đúng chỗ.',bai:[
 {id:'drive-1',so:1,ten:'Drive thấp',...LE,can:[7,8,9,10],vt:GIUA,hv:HCUOI,nap:'giua',nut:['drive'],vung:()=>SAN,cao:.75,ngan:'{can} trong 10 bóng thấp và trong sân',
  may:'Đưa bóng tới giữa sân.',ban:'Đánh Drive {lúc}.',dat:'{can} trong 10 quả vào sân, không cao quá 75 cm trên mép lưới.',noi:'Drive thấp qua lưới.'},
 {id:'drive-2',so:2,ten:'Dọc biên và vào thân',...LE,can:[5,7,8,9],vt:GIUA,hv:HCUOI,nap:'giua',nut:['drive'],vungs:[[-W/2,-1.1,-L/2,-K],THAN,[1.1,W/2,-L/2,-K]],ngan:'{can} trong 10 bóng vào đúng dải',
  may:'Đưa bóng tới giữa sân.',ban:'Ngắm dải vàng: trượt trái, phải, hoặc trượt nhẹ về giữa. Đánh Drive {lúc}.',dat:'{can} trong 10 quả rơi vào dải vàng.',noi:'Drive vào dải vàng.'},
 {id:'drive-3',so:3,ten:'Drive khi đang chạy',...LE,can:[7,8,9,10],vt:GIUA,hv:HCUOI,nap:'giua',xa:true,nut:['drive'],vung:()=>SAN,ngan:'{can} trong 10 bóng khi bị kéo hai bên',
  may:'Kéo bạn lần lượt sang hai biên.',ban:'Chạy tới bóng, rồi Drive {lúc}.',dat:'{can} trong 10 quả vào sân.',noi:'Chạy tới bóng trước, đánh sau.'},
 {id:'drive-4',so:4,ten:'Drive hay Drop?',kieu:'chon',tong:10,can:[6,7,8,9],vt:GIUA,hv:HLUOI,bien:[{nap:'nong',nut:['drive'],vung:()=>SAN,sai:'Bóng ngắn nên Drive'},{nap:'epsau',nut:['drop'],vung:()=>BEP,sai:'Bóng sâu nên Drop'}],nut:['drive','drop'],ngan:'{can} trong 10 lần chọn đúng cú',
  may:'Lúc đánh ngắn, lúc đánh sát vạch cuối.',ban:'Bóng ngắn và bổng thì Drive. Bóng sâu thì Drop vào bếp.',dat:'{can} trong 10 lần chọn đúng cú và đánh vào sân.',noi:'Ngắn thì Drive, sâu thì Drop.'},
 {id:'drive-5',so:5,ten:'Drive rồi kết thúc',kieu:'phoi',tong:8,can:[4,5,6,7],vt:GIUA,hv:HLUOI,nap:'giua',buoc:[{nut:['drive'],vung:()=>SAN,noi:'Drive!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}],ngan:'{can} trong 8 lượt Drive rồi Smash',
  may:'Đỡ cú Drive thành một quả bổng.',ban:'Drive để ép, rồi lên đập quả bổng bằng nút Drive.',dat:'{can} trong 8 lượt cả hai cú đều vào sân.',noi:'Drive, rồi đập quả bổng.'},
 {id:'drive-6',so:6,ten:'Thi khoa',thi:true,kieu:'dau',can:[5,5,5,5],vt:GIUA,hv:HLUOI,nap:'giua',tra:['giua','sau'],nut:['drive','drop'],vung:()=>SAN,ngan:'Phá hàng thủ HLV, chạm {can}',
  may:'Đứng lưới và đỡ mọi quả vào tầm. HLV chạy càng xa càng dễ hỏng.',ban:'Dùng Drive và Drop, đổi hướng để ép lỗi.',dat:'Được {can} điểm trước HLV.',noi:'Đổi hướng, ép HLV phải với.'}]};
const NUASAU=sau(3.2);
KHOA.slice={id:'slice',ten:'Slice',vi:'Cắt xoáy',hlv:'ian',icon:'slice',nam:true,gioi:'Cắt bóng xoáy ngược, bay thấp và nảy ít, để đổi nhịp.',loi:'Cắt nhẹ dưới bóng. Đối thủ sẽ phải cúi xuống.',bai:[
 {id:'slice-1',so:1,ten:'Cắt an toàn',...LE,can:[7,8,9,10],vt:GIUA,hv:HCUOI,nap:'giua',nut:['slice'],vung:()=>SAN,ngan:'{can} trong 10 bóng cắt vào sân',
  may:'Đưa bóng tới giữa sân.',ban:'Đánh Slice {lúc}.',dat:'{can} trong 10 quả vào sân.',noi:'Cắt bóng vào sân.'},
 {id:'slice-2',so:2,ten:'Cắt sâu hai bên',...LE,can:[5,7,8,9],vt:GIUA,hv:HCUOI,nap:'giua',nut:['slice'],vungs:[[-W/2,-.5,-L/2,-2.9],[.5,W/2,-L/2,-2.9]],ngan:'{can} trong 10 bóng sâu, đúng bên',
  may:'Đưa bóng tới giữa sân.',ban:'Trượt ngón theo ô vàng, đánh Slice {lúc}.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Cắt sâu về phía ô vàng.'},
 {id:'slice-3',so:3,ten:'Cắt bóng nảy thấp',...LE,can:[7,8,9,10],vt:GIUA,hv:HCUOI,nap:'thap',nut:['slice'],vung:()=>sau(K),ngan:'{can} trong 10 bóng nảy thấp',
  may:'Đánh xoáy cho bóng nảy thấp.',ban:'Bóng thấp khó Drive. Đánh Slice {lúc} qua khỏi bếp.',dat:'{can} trong 10 quả rơi sau vạch bếp.',noi:'Bóng thấp, cắt cho qua bếp.'},
 {id:'slice-4',so:4,ten:'Xen Slice và Drive',kieu:'chon',tong:12,can:[7,9,10,11],vt:GIUA,hv:HCUOI,bien:[{nap:'giua',nut:['slice'],vung:()=>SAN,lenh:'SLICE',sai:'Lệnh là Slice'},{nap:'giua',nut:['drive'],vung:()=>SAN,lenh:'DRIVE',sai:'Lệnh là Drive'}],nut:['slice','drive'],ngan:'{can} trong 12 lệnh đánh đúng',
  may:'Gọi tên cú ngay khi đưa bóng.',ban:'Nghe lệnh, chọn Slice hoặc Drive, đánh {lúc}.',dat:'{can} trong 12 quả đúng lệnh và vào sân.',noi:'Đánh đúng cú HLV gọi.'},
 {id:'slice-5',so:5,ten:'Cắt để lên lưới',kieu:'phoi',tong:8,can:[4,5,6,7],vt:GIUA,hv:HCUOI,nap:'giua',buoc:[{nut:['slice'],vung:()=>SAN,noi:'Cắt sâu'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Đã lên lưới, Dink!'}],ngan:'{can} trong 8 lượt Slice rồi Dink',
  may:'Đỡ quả cắt bằng một cú bỏ nhỏ.',ban:'Slice để có thời gian tiến lên, rồi Dink {lúc}.',dat:'{can} trong 8 lượt cả hai cú đều đúng chỗ.',noi:'Slice, tiến lên, rồi Dink.'},
 {id:'slice-6',so:6,ten:'Thi khoa',thi:true,kieu:'chon',tong:12,can:[7,9,10,11],vt:GIUA,hv:HCUOI,bien:[{nap:'giua',nut:['slice'],vung:()=>[-W/2,-.3,-L/2,0],lenh:'SLICE TRÁI',sai:'Lệnh là Slice'},{nap:'giua',nut:['slice'],vung:()=>[.3,W/2,-L/2,0],lenh:'SLICE PHẢI',sai:'Lệnh là Slice'},{nap:'giua',nut:['drive'],vung:()=>SAN,lenh:'DRIVE',sai:'Lệnh là Drive'},{nap:'sau',nut:['drop'],vung:()=>BEP,lenh:'DROP',sai:'Lệnh là Drop'}],nut:['slice','drive','drop'],ngan:'{can} trong 12 bóng đổi nhịp',
  may:'Gọi cú và hướng: Slice trái, Slice phải, Drive, Drop.',ban:'Đánh đúng cú, đúng hướng {lúc}.',dat:'{can} trong 12 quả đúng lệnh.',noi:'Nghe cú và hướng.'}]};
const LOBSAU=sau(L/2-2.6);
KHOA.lob={id:'lob',ten:'Lob',vi:'Đánh bổng',hlv:'minh',icon:'lob',gioi:'Đưa bóng qua đầu đối thủ đang áp sát lưới, rơi sâu cuối sân.',loi:'Lob hay là lob bất ngờ. Đừng để lộ sớm.',bai:[
 {id:'lob-1',so:1,ten:'Lob sâu',...LE,can:[7,8,9,10],vt:SATLUOI,hv:HLUOI,nap:'dink',nut:['lob'],vung:()=>LOBSAU,ngan:'{can} trong 10 bóng rơi cuối sân',
  may:'Đứng sát lưới, dink sang.',ban:'Đánh Lob {lúc}.',dat:'{can} trong 10 quả rơi vào dải vàng cuối sân.',noi:'Lob cao và sâu.'},
 {id:'lob-2',so:2,ten:'Lob qua hai vai',...LE,can:[6,8,9,9],vt:SATLUOI,hv:HLUOI,nap:'dink',nut:['lob'],vungs:[[-W/2,-.35,-L/2,-(L/2-2.6)],[.35,W/2,-L/2,-(L/2-2.6)]],ngan:'{can} trong 10 bóng sâu, đúng bên',
  may:'Đứng sát lưới, dink sang.',ban:'Trượt ngón theo ô vàng, đánh Lob {lúc}. Bên phải của bạn là phía trái tay của HLV.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Lob qua vai phía ô vàng.'},
 {id:'lob-3',so:3,ten:'Lob khi bị kéo ra biên',...LE,can:[6,7,8,9],vt:SATLUOI,hv:HLUOI,nap:'dink',xa:true,nut:['lob'],vung:()=>LOBSAU,ngan:'{can} trong 10 bóng khi bị kéo rộng',
  may:'Dink rộng sang hai bên.',ban:'Chạy ra, Lob {lúc} để có thời gian về chỗ.',dat:'{can} trong 10 quả rơi cuối sân.',noi:'Bị kéo ra biên thì Lob để về chỗ.'},
 {id:'lob-4',so:4,ten:'Giấu Lob trong pha dink',kieu:'cho',lob:true,tong:10,can:[5,6,7,8],vt:SATLUOI,hv:HLUOI,nut:['dink','lob'],ngan:'{can} trong 10 lần Lob đúng lúc',
  may:'Dink qua lại, rồi nhích sát vào lưới.',ban:'HLV đứng yên thì Dink. Có báo “HLV áp lưới” thì Lob.',dat:'{can} trong 10 lần giữ Dink tới khi HLV áp lưới rồi Lob sâu.',noi:'Dink chờ, HLV áp lưới thì Lob.'},
 {id:'lob-5',so:5,ten:'Lob rồi chiếm lưới',kieu:'phoi',tong:8,can:[4,5,6,7],vt:SATLUOI,hv:HLUOI,nap:'dink',buoc:[{nut:['lob'],vung:()=>LOBSAU,noi:'Lob sâu'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng bổng, Smash!'}],ngan:'{can} trong 8 lượt Lob rồi Smash',
  may:'Chạy về đỡ quả Lob thành bóng bổng.',ban:'Lob sâu, giữ chỗ ở lưới, rồi đập quả trả bằng nút Drive.',dat:'{can} trong 8 lượt cả hai cú đều đúng chỗ. HLV không đỡ nổi quả Lob cũng tính.',noi:'Lob, giữ lưới, rồi Smash.'},
 {id:'lob-6',so:6,ten:'Thi khoa',thi:true,kieu:'chon',tong:12,can:[7,9,10,11],vt:SATLUOI,bien:[{hv:[-.2,-(K+.15)],nap:'dink',nut:['lob'],vung:()=>LOBSAU,sai:'HLV sát lưới nên Lob'},{hv:HCUOI,nap:'dink',nut:['dink','drop'],vung:()=>BEP,sai:'HLV ở xa nên Dink'}],nut:['lob','dink'],ngan:'{can} trong 12 lần chọn đúng lúc',
  may:'Lúc áp sát lưới, lúc lùi cuối sân.',ban:'Nhìn chỗ đứng của HLV: sát lưới thì Lob, ở xa thì Dink vào bếp.',dat:'{can} trong 12 lần chọn đúng và đánh trúng.',noi:'Nhìn HLV đứng đâu rồi chọn.'}]};
export const BAI=Object.fromEntries(Object.values(KHOA).flatMap(k=>k.bai.map(b=>[b.id,{...b,khoa:k.id,nam:!!k.nam}])));

// mục tiêu tăng theo mức: can và luot là mảng [Dễ, Vừa, Khó, Pro]; chu() điền số vào câu mô tả
export const muc=(b,lv,k='can')=>b[k]&&b[k][Math.max(0,MUC.indexOf(lv))];
export const chu=(b,k,lv)=>b[k].replace('{can}',muc(b,lv)).replace('{luot}',muc(b,lv,'luot'));

// ---------- một lượt tập ----------
// dua(px): quả HLV mở bóng; tra(px,xa): quả HLV đánh trả (px chỗ người chơi đứng, xa quãng HLV vừa chạy); vung(): ô vàng hiện tại
// cu({x,z,trong,kind,net,grade}): cú của người chơi vừa rơi xuống sân bên kia. Trả {tiep,ok,why}
// hong(why): người chơi mất bóng; hlvHong(): HLV mất bóng. Trả {ok,why}
export function taoLuot(bai,lv='mid',rng=Math.random){
 const b=typeof bai==='string'?BAI[bai]:bai,H=HLV[lv]||HLV.mid,r=()=>rng()*2-1;
 const s={bai:b,can:muc(b,lv),luotCan:muc(b,lv,'luot'),lv,n:0,dat:0,chuoi:0,dai:0,luot:0,ta:0,hlv:0,cham:[],ket:[],log:[],xong:false,qua:false,phia:rng()<.5?-1:1,nhip:0,cao:0,laCao:false};
 const iM=Math.max(0,MUC.indexOf(lv)),bong=(loai,xa,px=0)=>{s.loai=loai;const q=BONG[loai],m=xa?(rng()<.5?-1:1)*(.75+.25*rng())*Math.min(2.3,H.rong*q.x+.6):H.than&&loai==='dink'&&rng()<H.than?px:r()*H.rong*q.x;
  return{tx:m,tz:q.z[0]+(q.z[1]-q.z[0])*rng(),T:q.T[iM]*(.96+.08*rng()),w:q.w,cao:loai==='cao'}};
 // tình huống của quả kế tiếp: ô vàng (vungs) hoặc biến thể (bien), không lặp quá hai lần liền
 let tr=-1,lap=0;const chonKe=n=>{let i=Math.floor(rng()*n);if(i===tr&&++lap>=2)i=(i+1+Math.floor(rng()*(n-1)))%n;if(i!==tr)lap=0;tr=i;return i};
 const chuanBi=()=>{s.b=0;s.ke=b.bien?b.bien[chonKe(b.bien.length)]:null;if(b.vungs)s.oVang=b.vungs[chonKe(b.vungs.length)]};
 const buoc=()=>b.kieu==='phoi'?b.buoc[s.b]:s.ke||b,moi=!!(b.nut||b.buoc);
 const dink=(tx,k=1)=>({tx,tz:K*(.45+.35*rng()),T:H.T*k*(.95+.1*rng()),w:H.w});
 const rong=px=>{const m=b.kieu==='giang'?Math.min(1,.45+s.chuoi*.045):b.kieu==='cho'?.6:1;
  return H.than&&rng()<H.than?px+r()*.2:r()*H.x*m};
 const het=()=>{
  if(['le','huong','cho','chon','phoi'].includes(b.kieu)){if(s.n>=b.tong){s.xong=true;s.qua=s.dat>=s.can}}
  else if(b.kieu==='giang'){if(s.dai>=s.can)s.xong=s.qua=true;else if(s.luot>=s.luotCan)s.xong=true}
  else if(s.ta>=s.can||s.hlv>=s.can){s.xong=true;s.qua=s.ta>s.hlv}};
 const dem=ok=>{s.n++;if(ok)s.dat++;s.ket.push(ok);chuanBi()};
 chuanBi();
 s.nut=()=>moi?(buoc().nut&&b.kieu==='phoi'?buoc().nut:b.nut):b.kieu==='cho'?['dink','drive']:['dink'];
 s.vt=()=>[b.vt||SATLUOI,(s.ke&&s.ke.hv)||b.hv||HLUOI];
 s.goi=()=>s.ke&&s.ke.lenh||'';
 s.nen=()=>b.kieu==='cho'?(s.laCao?(b.lob?'lob':'drive'):'dink'):moi?buoc().nut[0]:'dink'; // cú nên đánh lúc này (dùng cho mô phỏng)
 // quả này phải chờ nảy rồi mới đánh: tự chạy không kéo người chơi lên vô lê giữa chừng (trừ bóng bổng để đập và khoa Volley)
 s.choNay=()=>moi&&!b.vole&&s.loai!=='cao';
 s.dich=()=>b.kieu==='chon'?s.ke.vung():s.vung(); // chỗ bóng nên rơi (bài chọn cú không vẽ ô vàng để khỏi lộ đáp án)
 s.loiHlv=p=>b.kieu==='thi'&&Math.abs(p.z)>K+.03;
 const doiPhia=()=>{s.phia=b.kieu==='huong'&&s.nhip%4===3?s.phia:-s.phia;s.nhip++}; // thỉnh thoảng lặp lại một bên để không đoán trước được
 s.vung=()=>b.kieu==='cho'&&b.lob?(s.laCao?LOBSAU:BEP):moi?(s.oVang||(b.kieu==='chon'&&!s.ke.lenh?SAN:(buoc().vung||b.vung)())):b.id==='dink-2'?ben(s.phia,1.25):b.kieu==='huong'?ben(s.phia,.85):b.kieu==='cho'&&s.laCao?[-W/2,W/2,-L/2,0]:BEP;
 s.dua=px=>{s.laCao=false;
  if(b.kieu==='cho'){s.cao=2+Math.floor(rng()*4);return dink(r()*H.x*.5,1.05)}
  if(moi)return bong((s.ke&&s.ke.nap)||b.nap,b.xa,px);
  if(b.id==='dink-2')return dink(-s.phia*(.35+rng()*.5)*Math.min(1,H.x),1);
  if(b.id==='dink-1')return dink(r()*H.x,1);
  return dink(r()*H.x*.5,1.05)};
 s.tra=(px=0,xa=0)=>{
  if(b.kieu==='cho'){if(--s.cao<=0){s.laCao=true;if(b.lob)return{...dink(r()*.8),bao:'HLV áp lưới!',ap:true};return{bao:'Bóng cao!',tx:r()*.9,tz:K+1.5+rng()*.8,T:({easy:1.75,mid:1.6,hard:1.5,pro:1.42})[lv]||1.6,w:0,cao:true}}return dink(rong(px))}
  if(b.kieu==='thi'&&rng()<H.loi+Math.max(0,xa-.8)*H.met)return rng()<.55?{hong:'dai',tx:r()*1.2,tz:K+.55+rng()*.9,T:H.T*1.12,w:0}:{hong:'luoi'};
  if(b.kieu==='phoi'){const q=bong(buoc().nap||b.nap,false,px);return{...q,bao:buoc().noi}}
  if(b.kieu==='dau'){if(rng()<H.loi*.8+Math.max(0,xa-.8)*H.met)return rng()<.5?{hong:'dai',tx:r()*1.2,tz:L/2+.5+rng()*.8,T:1.5,w:0}:{hong:'luoi'};return bong(b.tra[Math.floor(rng()*b.tra.length)],false,px)}
  return dink(rong(px))};
 s.cu=c=>{
  const ghi=(ok,why,tiep)=>{s.log.push({...c,ok,why});return{ok,why,tiep}};
  const bep=c.trong&&Math.abs(c.z)<=K+.03,ngoai=!c.trong?'Ra ngoài':'Dài quá vùng bếp';
  if(c.trong)s.cham.push({x:c.x,z:c.z,ok:true});
  const saiO=()=>{if(c.trong&&s.cham.length)s.cham.at(-1).ok=false};
  if(moi&&b.kieu!=='cho'){const q=buoc(),nhom={dink:'n',drop:'n',drive:'m',smash:'m'},dung=q.nut.some(k=>k===c.kind||(lv==='easy'?nhom[k]&&nhom[k]===nhom[c.kind]:k==='drive'&&c.kind==='smash')),v=s.oVang||(q.vung||b.vung)();
   const thap=b.cao==null||c.kind==='smash'||c.net==null||c.net<=LUOI+b.cao,trungO=trong(c,v),ok=dung&&c.trong&&trungO&&thap;
   const why=ok?'':!dung?(q.sai||'Chưa đúng cú'):!c.trong?'Ra ngoài':!trungO?(v===BEP?'Dài quá vùng bếp':'Chưa vào ô vàng'):'Bóng cao quá';if(!ok)saiO();
   if(b.kieu==='dau'){if(ok)return ghi(true,'',true);s.hlv++;s.ket.push(false);het();return ghi(false,why,false)}
   if(b.kieu==='phoi'&&ok&&s.b<b.buoc.length-1){s.b++;return ghi(true,'',true)}
   dem(ok);het();return ghi(ok,why,false)}
  if(b.kieu==='le'){const ok=bep&&trong(c,s.vung()),why=ok?'':!bep?ngoai:'Chưa sát biên';if(s.cham.length&&c.trong)s.cham.at(-1).ok=ok;dem(ok);if(b.id==='dink-2')doiPhia();het();return ghi(ok,why,false)}
  if(b.kieu==='giang'){
   const thap=c.net==null||c.net<=LUOI+CAO,ok=bep&&thap,why=ok?'':!bep?ngoai:'Bóng cao quá';if(!ok&&c.trong)s.cham.at(-1).ok=false;
   if(ok){s.chuoi++;s.dai=Math.max(s.dai,s.chuoi);het();return ghi(true,'',!s.xong)}
   s.luot++;s.chuoi=0;het();return ghi(false,why,false)}
  if(b.kieu==='huong'){const ok=bep&&trong(c,s.vung()),why=ok?'':!bep?ngoai:'Sai bên';if(!ok&&c.trong)s.cham.at(-1).ok=false;dem(ok);doiPhia();het();return ghi(ok,why,bep&&!s.xong)}
  if(b.kieu==='cho'&&b.lob){const lob=c.kind==='lob';
   if(s.laCao){const ok=lob&&c.trong&&trong(c,LOBSAU),why=ok?'':!lob?'Lỡ dịp Lob':!c.trong?'Ra ngoài':'Lob chưa đủ sâu';if(!ok)saiO();dem(ok);het();return ghi(ok,why,false)}
   if(lob||!bep){saiO();dem(false);het();return ghi(false,lob?'Lob quá sớm':ngoai,false)}
   return ghi(true,'',true)}
  if(b.kieu==='cho'){const danh=c.kind==='drive'||c.kind==='smash';
   if(s.laCao){const ok=danh&&c.trong,why=ok?'':!danh?'Bỏ lỡ bóng cao':'Ra ngoài';if(!ok&&c.trong)s.cham.at(-1).ok=false;dem(ok);het();return ghi(ok,why,false)}
   if(danh||!bep){if(c.trong)s.cham.at(-1).ok=false;dem(false);het();return ghi(false,danh?'Tấn công quá sớm':ngoai,false)}
   return ghi(true,'',true)}
  // thi: dink phải rơi trong bếp
  if(!bep){if(c.trong)s.cham.at(-1).ok=false;s.hlv++;s.ket.push(false);het();return ghi(false,ngoai,false)}
  return ghi(true,'',true)};
 s.hong=(why,g)=>{s.log.push({ok:false,why,grade:g,mat:true});
  if(b.kieu==='giang'){s.luot++;s.chuoi=0}else if(b.kieu==='thi'||b.kieu==='dau'){s.hlv++;s.ket.push(false)}else{dem(false);if(b.id==='dink-2'||b.kieu==='huong')doiPhia()}
  het();return{ok:false,why}};
 s.hlvHong=()=>{if(b.kieu==='phoi'&&s.b>0){dem(true);het();return{ok:true,why:'HLV không đỡ được'}}
  if(b.kieu==='thi'||b.kieu==='dau'){s.ta++;s.ket.push(true);het();return{ok:true,why:'HLV đánh hỏng'}}return{ok:null,why:'HLV đánh hỏng'}};
 s.dong=()=>{ // chữ và dãy chấm trên khung bài
  if(b.kieu==='giang')return{dem:'Lượt '+Math.min(s.luot+1,s.luotCan)+'/'+s.luotCan,phu:'Chuỗi '+s.chuoi+' · dài nhất '+s.dai,cham:Array.from({length:s.can},(_,i)=>i<s.chuoi?'ok':i===s.chuoi?'now':'')};
  if(b.kieu==='thi'||b.kieu==='dau')return{dem:s.ta+' – '+s.hlv,phu:'Chạm '+s.can+' trước là đạt',cham:Array.from({length:s.can},(_,i)=>i<s.ta?'ok':i<s.hlv?'no':'')};
  return{dem:(b.kieu==='huong'?'Cú ':b.kieu==='phoi'?'Lượt ':'Bóng ')+Math.min(s.n+1,b.tong)+'/'+b.tong,phu:'Đúng '+s.dat+' · cần '+s.can,cham:Array.from({length:b.tong},(_,i)=>i<s.ket.length?(s.ket[i]?'ok':'no'):i===s.n?'now':'')}};
 s.diem=()=>b.kieu==='giang'?s.dai:b.kieu==='thi'||b.kieu==='dau'?s.ta:s.dat;
 return s}

// ---------- tiến độ và huy chương ----------
// {v:1, b:{<mã bài>:{h:huy chương 0..4, d:{mid,hard,pro: số lượt đạt}, ng:[ngày có lượt đạt Pro], tot:{mức:điểm cao nhất}, n:số lượt tập}}}
export const rong=()=>({v:1,b:{}});
export function chuanHoa(d){const o=rong();if(!d||typeof d!=='object'||!d.b||typeof d.b!=='object')return o;
 for(const id of Object.keys(BAI)){const x=d.b[id];if(!x||typeof x!=='object')continue;const so=v=>Math.max(0,Math.floor(+v||0));
  o.b[id]={h:Math.min(4,so(x.h)),d:{mid:so(x.d?.mid),hard:so(x.d?.hard),pro:so(x.d?.pro)},ng:(Array.isArray(x.ng)?x.ng:[]).map(String).slice(0,3),tot:Object.fromEntries(MUC.filter(m=>x.tot?.[m]!=null).map(m=>[m,so(x.tot[m])])),n:so(x.n)}}
 return o}
// Đạt ở mức cao thì tính luôn cho các mức thấp hơn. Vàng cần 3 lượt, có ít nhất 2 ngày khác nhau.
export function ghiLuot(data,id,lv,qua,diem,ngay){
 const o=chuanHoa(data),x=o.b[id]||(o.b[id]={h:0,d:{mid:0,hard:0,pro:0},ng:[],tot:{},n:0}),truoc=x.h,m=MUC.indexOf(lv);
 x.n++;x.tot[lv]=Math.max(x.tot[lv]||0,diem);
 if(qua){for(const k of['mid','hard','pro'])if(MUC.indexOf(k)<=m)x.d[k]++;
  if(lv==='pro'&&!x.ng.includes(ngay))x.ng=[...x.ng,ngay].slice(-3);
  const h=x.d.pro>=CAN[4]&&x.ng.length>=2?4:x.d.hard>=CAN[3]?3:x.d.mid>=CAN[2]?2:1;x.h=Math.max(x.h,h)}
 return{data:o,truoc,sau:x.h}}
export function buocToi(data,id){const x=chuanHoa(data).b[id]||{h:0,d:{mid:0,hard:0,pro:0},ng:[]};
 if(x.h>=4)return null;
 if(x.h>=3)return{huy:'Vàng',co:Math.min(x.d.pro,CAN[4]),can:CAN[4],noi:x.d.pro>=CAN[4]?'Đủ lượt rồi. Đạt thêm một lượt mức Pro vào ngày khác.':'Đạt ở mức Pro 3 lượt, có ít nhất 2 ngày khác nhau.'};
 if(x.h>=2)return{huy:'Bạc',co:Math.min(x.d.hard,CAN[3]),can:CAN[3],noi:'Đạt ở mức Khó trong 2 lượt khác nhau.'};
 return{huy:'Đồng',co:0,can:1,noi:'Đạt bài này ở mức Vừa.'}}
const NANG=[0,.12,.38,.68,1];
export function trinhDo(data,khoa){const b=KHOA[khoa].bai,o=chuanHoa(data);return Math.round((2+3.5*b.reduce((a,x)=>a+NANG[o.b[x.id]?.h||0],0)/b.length)*10)/10}
export const baiKe=(data,khoa)=>{const o=chuanHoa(data),b=KHOA[khoa].bai;for(const h of[2,3,4]){const x=b.find(y=>(o.b[y.id]?.h||0)<h);if(x)return x.id}return b[0].id};

// ---------- HLV nhận xét: chọn lỗi rõ nhất của lượt ----------
export function nhanXet(s){
 const cu=s.log,n=cu.length;if(!n)return'Chưa có cú nào để nhận xét. Thử lại nhé.';
 const dem=f=>cu.filter(f).length,som=dem(c=>c.grade==='early'),muon=dem(c=>c.grade==='late'),cao=dem(c=>c.why==='Bóng cao quá'),dai=dem(c=>c.why==='Dài quá vùng bếp'||c.why==='Ra ngoài'),
  khong=dem(c=>c.why==='Chưa bấm'),voi=dem(c=>c.why==='Tấn công quá sớm'),lo=dem(c=>c.why==='Bỏ lỡ bóng cao'),sai=dem(c=>['Sai bên','Chưa sát biên','Chưa vào ô vàng'].includes(c.why)),chon=dem(c=>/nên (Lob|Dink|Drive|Drop)|^Lệnh là|^Chưa đúng cú/.test(c.why||'')),lobSom=dem(c=>c.why==='Lob quá sớm'),lobLo=dem(c=>c.why==='Lỡ dịp Lob'),xaBong=dem(c=>c.why==='Chưa đánh tới bóng'),dink=/^dink/.test(s.bai.id),
  roi=s.cham,phai=roi.filter(p=>p.x>.3).length,trai=roi.filter(p=>p.x<-.3).length;
 const y=[
  [khong*3,`Có ${khong} quả bạn chưa bấm. Bóng qua lưới là chuẩn bị nút ngay.`],
  [voi*2.5,`${voi} lần bạn tấn công khi bóng còn thấp. Cứ dink tiếp, quả cao sẽ tới.`],
  [lo*2.5,`${lo} lần có bóng cao mà bạn vẫn dink. Thấy bóng bổng thì nhấn Drive.`],
  [sai*2,`${sai} cú chưa vào ô vàng. Trượt ngón xa hơn một chút về phía ô.`],
  [chon*2.5,`${chon} lần chọn chưa đúng cú. Nhìn bóng và HLV trước, rồi mới nhấn nút.`],
  [lobSom*2.5,`${lobSom} lần Lob quá sớm. Cứ Dink tới khi HLV áp lưới.`],
  [lobLo*2.5,`${lobLo} lần HLV áp lưới mà bạn chưa Lob. Đó là lúc sau lưng HLV trống nhất.`],
  [xaBong*2,`${xaBong} quả chưa với tới. Về lại giữa sân sau mỗi cú để kịp quả sau.`],
  [cao*2.5,dink?`${cao} cú bay cao hơn mức cho phép. Dink nhẹ khi đứng sát vạch bếp.`:`${cao} cú bay cao. Chờ bóng hạ xuống ngang hông rồi đánh.`],
  [muon*1.6,`${muon} trong ${n} cú thả muộn, bóng dễ vào lưới. Thả tay sớm hơn một nhịp.`],
  [som*1.6,`${som} trong ${n} cú thả sớm, bóng dễ dài. Chờ thêm một nhịp rồi thả.`],
  [dai*1.8,dink||/^drop/.test(s.bai.id)?`${dai} cú rơi quá vùng bếp. Canh đúng nhịp để bóng rơi gần lưới.`:`${dai} cú ra ngoài. Ngắm vào trong vạch một chút.`]].sort((a,b)=>b[0]-a[0])[0];
 if(y[0]>=3||(!s.qua&&y[0]>0))return y[1];
 if(['giang','thi'].includes(s.bai.kieu)&&roi.length>=8&&Math.max(phai,trai)>=roi.length*.62){const p=phai>trai;return`${p?phai:trai} trong ${roi.length} cú rơi về bên ${p?'phải':'trái'}. Kéo vài cú sang ${p?'trái':'phải'} để HLV phải chạy.`}
 return s.qua?(dink?'Nhịp đều, bóng gọn trong bếp. Thử mức khó hơn xem sao.':'Nhịp đều, bóng vào đúng chỗ. Thử mức khó hơn xem sao.'):'Gần được rồi. Giữ nhịp này và tập thêm một lượt.'}
export function soLieu(s){const c=s.log.filter(x=>x.net!=null),nhip=s.log.filter(x=>x.grade),dung=nhip.filter(x=>x.grade==='ok').length;
 const tb=c.length?Math.round(c.reduce((a,x)=>a+Math.max(0,x.net-LUOI),0)/c.length*100):null,b=s.bai;
 return[{v:b.kieu==='giang'?String(s.dai):b.kieu==='thi'||b.kieu==='dau'?s.ta+' – '+s.hlv:s.dat+' / '+b.tong,t:b.kieu==='giang'?'cú liên tiếp, dài nhất':b.kieu==='thi'||b.kieu==='dau'?'bạn – HLV':'lần đúng'},{v:tb==null?'–':tb+' cm',t:'cao qua lưới, trung bình'},{v:dung+' / '+nhip.length,t:'cú đúng nhịp'}]}

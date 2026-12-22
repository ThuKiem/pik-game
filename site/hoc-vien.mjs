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
 than:{quanh:.55,z:[K+2.2,K+2.7],T:[.98,.87,.77,.69],w:20},
 caosau:{x:.7,z:[L/2-3,L/2-2.2],T:[2.15,2,1.85,1.75],w:0},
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
KHOA.drive={id:'drive',ten:'Drive',vi:'Đánh mạnh',hlv:'kens',icon:'drive',gioi:'Đánh mạnh, thấp qua lưới để ép đối thủ đỡ vội.',loi:'Mạnh thôi chưa đủ. Bóng phải thấp và đúng chỗ.',bai:[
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
const hop=s=>s.hop<0?[-W/2,0,-L/2,-K]:[0,W/2,-L/2,-K],trongO=(s,a,b,z0,z1)=>s.hop<0?[-b,-a,z0,z1]:[a,b,z0,z1]; // ô giao chéo; a, b tính từ vạch giữa ra biên
const SAUG=-(L/2-1.55);
KHOA.serve={id:'serve',ten:'Serve',vi:'Giao bóng',hlv:'lan',icon:'serve',gioi:'Cú duy nhất bạn làm chủ hoàn toàn. Giao chắc trước, hiểm sau.',loi:'Giao vào sân đã, rồi mới nghĩ tới ăn điểm.',bai:[
 {id:'serve-1',so:1,ten:'Giao an toàn',...LE,can:[8,8,9,10],giao:0,nut:['dink','drop','drive'],vung:hop,ngan:'{can} trong 10 quả vào ô giao chéo',
  may:'Đứng nhận ở cuối sân.',ban:'Nhấn rồi thả nút để giao. Dink giao chắc nhất.',dat:'{can} trong 10 quả vào ô giao chéo, không chạm vạch bếp.',noi:'Giao chéo sang ô vàng.'},
 {id:'serve-2',so:2,ten:'Giao sâu',...LE,can:[6,7,8,9],giao:0,nut:['drive'],vung:s=>trongO(s,0,W/2,-L/2,SAUG),ngan:'{can} trong 10 quả rơi sát vạch cuối',
  may:'Đứng nhận ở cuối sân.',ban:'Giao bằng nút Drive để bóng mạnh và sâu.',dat:'{can} trong 10 quả rơi vào dải vàng cuối ô giao.',noi:'Giao mạnh, ép sát vạch cuối.'},
 {id:'serve-3',so:3,ten:'Trong hay ngoài',...LE,can:[5,6,7,8],giao:0,nut:['dink','drive'],vungs:[s=>trongO(s,0,W/4,-L/2,-K),s=>trongO(s,W/4,W/2,-L/2,-K)],ngan:'{can} trong 10 quả đúng nửa ô giao',
  may:'Đứng lấn sang một bên, để hở bên kia.',ban:'Trượt ngón về phía nửa ô vàng rồi thả.',dat:'{can} trong 10 quả rơi vào nửa ô vàng.',noi:'Giao vào nửa ô vàng.'},
 {id:'serve-4',so:4,ten:'Giao theo lệnh',kieu:'chon',tong:12,can:[7,9,10,11],giao:0,nut:['dink','drive','slice'],nam:true,bien:[{nut:['dink'],vung:hop,lenh:'CHẮC: Dink',sai:'Lệnh là Dink'},{nut:['drive'],vung:s=>trongO(s,0,W/2,-L/2,SAUG),lenh:'SÂU: Drive',sai:'Lệnh là Drive'},{nut:['slice'],vung:s=>trongO(s,W/4,W/2,-L/2,-K),lenh:'GÓC: Slice',sai:'Lệnh là Slice'}],ngan:'{can} trong 12 quả đúng lệnh',
  may:'Gọi kiểu giao trước mỗi quả.',ban:'Chắc thì Dink, sâu thì Drive, góc thì Slice.',dat:'{can} trong 12 quả đúng kiểu và rơi vào ô vàng.',noi:'Giao đúng kiểu HLV gọi.'},
 {id:'serve-5',so:5,ten:'Giao rồi thả bóng',kieu:'phoi',tong:8,can:[4,5,6,7],giao:0,hv:HLUOI,buoc:[{nut:['dink','drive'],vung:hop,noi:'Giao bóng'},{nap:'sau',nut:['drop'],vung:()=>BEP,noi:'Chờ nảy rồi Drop'}],ngan:'{can} trong 8 lượt giao rồi Drop',
  may:'Trả giao thật sâu.',ban:'Giao xong ở lại cuối sân, chờ bóng nảy rồi Drop vào bếp {lúc}.',dat:'{can} trong 8 lượt cả hai cú đều đúng chỗ.',noi:'Giao, ở lại, rồi Drop.'},
 {id:'serve-6',so:6,ten:'Thi khoa',thi:true,kieu:'chon',tong:15,can:[9,11,12,13],giao:0,nut:['dink','drive','slice'],nam:true,bien:[{nut:['dink'],vung:s=>trongO(s,0,W/4,-L/2,-K),lenh:'TRONG: Dink',sai:'Lệnh là Dink'},{nut:['dink'],vung:s=>trongO(s,W/4,W/2,-L/2,-K),lenh:'NGOÀI: Dink',sai:'Lệnh là Dink'},{nut:['drive'],vung:s=>trongO(s,0,W/4,-L/2,SAUG+.4),lenh:'SÂU TRONG: Drive',sai:'Lệnh là Drive'},{nut:['drive'],vung:s=>trongO(s,W/4,W/2,-L/2,SAUG+.4),lenh:'SÂU NGOÀI: Drive',sai:'Lệnh là Drive'},{nut:['slice'],vung:s=>trongO(s,W/4,W/2,-L/2,-K),lenh:'GÓC: Slice',sai:'Lệnh là Slice'}],ngan:'{can} trong 15 quả, 5 vùng khác nhau',
  may:'Gọi vùng và kiểu giao.',ban:'Trong là gần vạch giữa, ngoài là gần biên. Trượt ngón để ngắm.',dat:'{can} trong 15 quả đúng kiểu và đúng vùng.',noi:'Nhìn ô vàng, giao đúng kiểu.'}]};
const TRAS=sau(3.6);
KHOA.ret={id:'ret',ten:'Return',vi:'Trả giao',hlv:'minh',icon:'ret',gioi:'Trả thật sâu để giữ người giao ở cuối sân, còn bạn lên lưới trước.',loi:'Trả sâu là đã thắng nửa pha bóng.',bai:[
 {id:'ret-1',so:1,ten:'Trả sâu',...LE,can:[6,7,8,9],giao:1,nut:['drive','lob'],vung:()=>TRAS,ngan:'{can} trong 10 quả trả sâu',
  may:'Giao bóng bình thường.',ban:'Chờ bóng nảy, đánh Drive {lúc}.',dat:'{can} trong 10 quả rơi vào nửa sau sân.',noi:'Chờ nảy rồi trả sâu.'},
 {id:'ret-2',so:2,ten:'Trả hai góc',...LE,can:[5,6,7,8],giao:1,nut:['drive'],vungs:[[-W/2,-.5,-L/2,-3],[.5,W/2,-L/2,-3]],ngan:'{can} trong 10 quả sâu, đúng góc',
  may:'Giao bóng bình thường.',ban:'Trượt ngón theo ô vàng, Drive {lúc}. Bên phải của bạn là phía trái tay của HLV.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Trả vào góc có ô vàng.'},
 {id:'ret-3',so:3,ten:'Đỡ giao mạnh',...LE,can:[6,7,8,9],giao:1,giaoHlv:'tan',nut:['drive','lob','slice'],vung:()=>sau(K),ngan:'{can} trong 10 quả khi HLV giao mạnh',
  may:'Giao mạnh, ép sát vạch cuối.',ban:'Lùi sớm, chờ bóng nảy rồi đánh {lúc}.',dat:'{can} trong 10 quả vào sân, qua khỏi bếp.',noi:'Giao mạnh: đón sớm, trả chắc.'},
 {id:'ret-4',so:4,ten:'Trả cắt xoáy',...LE,can:[6,7,8,9],giao:1,nut:['slice'],nam:true,vung:()=>sau(2.7),ngan:'{can} trong 10 quả cắt sâu',
  may:'Giao bóng bình thường.',ban:'Đánh Slice {lúc} để bóng bay chậm, nảy thấp.',dat:'{can} trong 10 quả rơi vào ô vàng.',noi:'Cắt nhẹ, bóng bay sâu.'},
 {id:'ret-5',so:5,ten:'Trả rồi lên lưới',kieu:'phoi',tong:8,can:[4,5,6,7],giao:1,buoc:[{nut:['drive','slice'],vung:()=>sau(K),noi:'Trả sâu'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Đã lên lưới, Dink!'}],ngan:'{can} trong 8 lượt trả rồi Dink',
  may:'Giao bóng, rồi thả quả tiếp theo vào bếp.',ban:'Trả sâu, tiến lên lưới, rồi Dink {lúc}.',dat:'{can} trong 8 lượt cả hai cú đều đúng chỗ.',noi:'Trả sâu, tiến lên, rồi Dink.'},
 {id:'ret-6',so:6,ten:'Thi khoa',thi:true,...LE,tong:12,can:[7,8,9,10],giao:1,giaoHlv:'tron',nut:['drive'],vungs:[[-W/2,-.5,-L/2,-K],TRAS,[.5,W/2,-L/2,-K]],ngan:'{can} trong 12 kiểu giao trộn',
  may:'Trộn giao chắc, giao mạnh và giao góc.',ban:'Đọc kiểu giao, trả vào ô vàng bằng Drive {lúc}.',dat:'{can} trong 12 quả rơi vào ô vàng.',noi:'Đọc kiểu giao, trả vào ô vàng.'}]};
const SAUBEP=[0,K+.45];
KHOA.volley={id:'volley',ten:'Volley',vi:'Vô lê',hlv:'lyn',icon:'volley',gioi:'Chặn bóng trước khi nảy, đứng sau vạch bếp, tay gọn và nhanh.',loi:'Vợt đưa ra trước, đừng vung rộng.',bai:[
 {id:'volley-1',so:1,ten:'Chặn ở vạch bếp',...LE,can:[7,8,9,10],vt:SAUBEP,hv:HCUOI,nap:'than',vole:true,nut:['dink','drive'],vung:()=>SAN,ngan:'{can} trong 10 bóng chặn vào sân',
  may:'Bắn bóng nhanh quanh người bạn.',ban:'Chặn trước khi bóng nảy, đánh {lúc}.',dat:'{can} trong 10 quả chặn vào sân, chân không chạm bếp.',noi:'Chặn trước khi bóng nảy.'},
 {id:'volley-2',so:2,ten:'Chặn vào chỗ trống',...LE,can:[5,6,7,8],vt:SAUBEP,hv:HCUOI,nap:'than',vole:true,nut:['drive'],vungs:[[-W/2,-.5,-L/2,0],[.5,W/2,-L/2,0]],ngan:'{can} trong 10 bóng vào đúng nửa sân',
  may:'Bắn bóng nhanh rồi lệch sang một bên.',ban:'Trượt ngón theo ô vàng, Drive {lúc}.',dat:'{can} trong 10 quả chặn vào ô vàng.',noi:'Chặn sang phía ô vàng.'},
 {id:'volley-3',so:3,ten:'Đấu tay nhanh',kieu:'chuoi',luot:[5,5,4,3],can:[3,5,7,9],vt:SAUBEP,hv:HLUOI,nap:'than',vole:true,nut:['dink','drive'],vung:()=>SAN,ngan:'Một chuỗi {can} cú chặn',
  may:'Đứng lưới, bắn trả liên tục.',ban:'Chặn từng quả {lúc}, đừng để bóng nảy.',dat:'Chuỗi {can} cú chặn liền. Bạn có {luot} lượt.',noi:'Chặn liên tục, tay thật nhanh.'},
 {id:'volley-4',so:4,ten:'Giảm lực về bếp',...LE,can:[6,7,8,9],vt:SAUBEP,hv:HCUOI,nap:'than',vole:true,nut:['dink','drop'],vung:()=>BEP,ngan:'{can} trong 10 bóng hãm vào bếp',
  may:'Bắn bóng nhanh vào người.',ban:'Dùng Dink {lúc} để hãm lực, thả bóng vào bếp.',dat:'{can} trong 10 quả chặn rơi vào bếp.',noi:'Hãm lực, thả bóng vào bếp.'},
 {id:'volley-5',so:5,ten:'Chặn hay chờ nảy?',kieu:'chon',tong:12,can:[7,9,10,11],vt:SAUBEP,hv:HLUOI,nut:['drive','dink'],bien:[{nap:'than',nut:['drive'],vole:true,vung:()=>SAN,sai:'Bóng nhanh nên Drive chặn'},{nap:'dink',nut:['dink'],vole:false,vung:()=>BEP,sai:'Bóng rơi trong bếp nên Dink'}],ngan:'{can} trong 12 lần chọn đúng',
  may:'Lúc bắn nhanh vào người, lúc dink vào bếp.',ban:'Bóng nhanh thì Drive chặn ngay. Bóng rơi trong bếp thì chờ nảy rồi Dink, vì đứng trong bếp không được vô lê.',dat:'{can} trong 12 lần chọn đúng và đánh trúng.',noi:'Nhanh thì chặn, vào bếp thì chờ nảy.'},
 {id:'volley-6',so:6,ten:'Thi khoa',thi:true,kieu:'chuoi',luot:[4,4,3,3],can:[6,9,12,16],vt:SAUBEP,hv:HLUOI,nap:'than',vole:true,nut:['dink','drive'],vung:()=>SAN,ngan:'Trụ {can} cú chặn liền',
  may:'Bắn trả không nghỉ.',ban:'Giữ chỗ sau vạch bếp, chặn từng quả {lúc}.',dat:'Chuỗi {can} cú chặn liền. Bạn có {luot} lượt.',noi:'Trụ lại, chặn từng quả.'}]};
const TRUOC=[0,K+1.3],GOCD=1;
KHOA.smash={id:'smash',ten:'Smash',vi:'Đập bóng',hlv:'truu',icon:'smash',gioi:'Bóng bổng là cơ hội dứt điểm. Chạy tới dưới bóng rồi đập xuống.',loi:'Chân tới trước, tay đập sau.',bai:[
 {id:'smash-1',so:1,ten:'Đập bóng cao',...LE,can:[7,8,9,10],vt:TRUOC,hv:HCUOI,nap:'cao',nut:['drive'],kind:'smash',vung:()=>SAN,ngan:'{can} trong 10 quả đập vào sân',
  may:'Đưa bóng bổng.',ban:'Nhấn Drive {lúc}, bóng cao tự thành Smash.',dat:'{can} trong 10 quả đập vào sân.',noi:'Bóng bổng, đập xuống.'},
 {id:'smash-2',so:2,ten:'Đập hai góc',...LE,can:[5,6,7,8],vt:TRUOC,hv:HCUOI,nap:'cao',nut:['drive'],kind:'smash',vungs:[[-W/2,-GOCD,-L/2,0],[GOCD,W/2,-L/2,0]],ngan:'{can} trong 10 quả đập đúng góc',
  may:'Đưa bóng bổng.',ban:'Trượt ngón theo ô vàng rồi đập {lúc}.',dat:'{can} trong 10 quả đập vào ô vàng.',noi:'Đập vào góc có ô vàng.'},
 {id:'smash-3',so:3,ten:'Lùi rồi đập',...LE,can:[5,6,7,8],vt:[0,K+.6],hv:HLUOI,nap:'caosau',nut:['drive'],kind:'smash',vung:()=>SAN,ngan:'{can} trong 10 quả khi phải lùi',
  may:'Lob qua đầu bạn.',ban:'Lùi nhanh theo bóng rồi đập {lúc}.',dat:'{can} trong 10 quả đập vào sân.',noi:'Lùi theo bóng, rồi đập.'},
 {id:'smash-4',so:4,ten:'Đập hay đặt?',kieu:'chon',tong:12,can:[7,9,10,11],vt:TRUOC,nut:['drive','drop'],bien:[{nap:'cao',hv:HLUOI,nut:['drive'],kind:'smash',vung:()=>SAN,sai:'HLV ở gần nên đập, Drive'},{nap:'cao',hv:HCUOI,nut:['drop','dink'],vung:()=>BEP,sai:'HLV ở xa nên đặt nhẹ, Drop'}],ngan:'{can} trong 12 lần chọn đúng',
  may:'Lúc đứng gần lưới, lúc lùi cuối sân.',ban:'HLV ở gần thì đập bằng Drive. HLV lùi xa thì đặt nhẹ vào bếp bằng Drop.',dat:'{can} trong 12 lần chọn đúng và đánh trúng.',noi:'Nhìn HLV: gần thì đập, xa thì đặt.'},
 {id:'smash-5',so:5,ten:'Đập liên tiếp',kieu:'phoi',tong:8,can:[4,5,6,7],vt:TRUOC,hv:HCUOI,nap:'cao',buoc:[{nut:['drive'],vung:()=>SAN,noi:'Đập!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Còn nữa, đập tiếp!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Dứt điểm!'}],ngan:'{can} trong 8 lượt đập ba quả',
  may:'Cứu bóng thành quả bổng khác.',ban:'Đập, giữ chỗ, rồi đập tiếp tới khi dứt điểm.',dat:'{can} trong 8 lượt đập đủ ba quả, hoặc HLV không cứu nổi.',noi:'Đập tới khi dứt điểm.'},
 {id:'smash-6',so:6,ten:'Thi khoa',thi:true,...LE,can:[6,7,8,9],vt:TRUOC,hv:HLUOI,naps:['cao','cao','cao','caosau','cao','caosau','caosau','cao','caosau','caosau'],nut:['drive'],kind:'smash',vungs:[SAN,[-W/2,-.6,-L/2,0],[.6,W/2,-L/2,0]],ngan:'{can} trong 10 quả bổng khó dần',
  may:'Đưa bóng bổng, càng về sau càng sâu.',ban:'Lùi khi cần, đập vào ô vàng {lúc}.',dat:'{can} trong 10 quả đập vào ô vàng.',noi:'Đập vào ô vàng.'}]};

// Đánh đôi: hai HLV bên kia, đồng đội máy cạnh bạn. p2, a2: chỗ đồng đội và HLV thứ hai; bóng HLV đưa nằm trong phần sân của bạn.
const D4={dbl:true,vt:[1.35,K+.35],p2:[-1.35,K+.35],hv:[-1.3,-(K+.35)],a2:[1.3,-(K+.35)]},NUTDU=['dink','drop','drive','slice','lob'];
KHOA.doi={id:'doi',ten:'Đôi',vi:'Đánh đôi',hlv:'moon',icon:'dmid',gioi:'Hai người một hàng: biết quả nào của mình, quả nào nhường.',loi:'Đứng ngang hàng với đồng đội, khe giữa sẽ kín.',bai:[
 {id:'doi-1',so:1,ten:'Dink chéo cặp',...LE,...D4,can:[7,8,8,9],nap:'dink',nut:['dink'],vung:()=>[-W/2,0,-K,0],ngan:'{can} trong 10 quả dink chéo góc',
  may:'HLV chéo góc dink sang chỗ bạn.',ban:'Dink, trượt ngón sang trái, thả {lúc}.',dat:'{can} trong 10 quả rơi vào nửa bếp chéo góc.',noi:'Dink chéo sang trái.'},
 {id:'doi-2',so:2,ten:'Khe giữa',...LE,...D4,can:[5,6,7,8],vt:[1.35,K+2.2],p2:[-1.35,K+2.2],nap:'nong',nut:['drive','drop','dink'],vung:()=>[-1.1,1.1,-L/2,0],ngan:'{can} trong 10 quả vào giữa hai HLV',
  may:'Hai HLV đứng sát bếp.',ban:'Trượt ngón về giữa sân để bóng đi giữa hai người.',dat:'{can} trong 10 quả rơi vào dải vàng giữa sân.',noi:'Đánh vào khe giữa.'},
 {id:'doi-3',so:3,ten:'Ai đánh?',kieu:'chon',tong:12,can:[8,9,10,11],...D4,hv:[0,-(L/2-1.5)],nut:['dink','drop','drive','lob'],bien:[{nap:'nong',nut:NUTDU,vung:()=>SAN,sai:'Bóng của bạn'},{nap:'nong',nhuong:true,nut:NUTDU,vung:()=>SAN,sai:'Bóng của đồng đội, đừng bấm'}],ngan:'{can} trong 12 quả đánh hay nhường đúng',
  may:'Đưa bóng lúc bên bạn, lúc bên đồng đội.',ban:'Đồng đội gọi “Của anh!” thì đánh, “Để em!” thì đừng bấm.',dat:'{can} trong 12 quả đánh đúng hoặc nhường đúng.',noi:'Nghe đồng đội gọi rồi mới bấm.'},
 {id:'doi-4',so:4,ten:'Cùng lên, cùng lùi',kieu:'phoi',tong:8,can:[4,5,5,6],...D4,vt:[1.35,L/2-.55],p2:[-1.35,L/2-.55],nap:'sau',buoc:[{nut:['drop'],vung:()=>BEP,noi:'Drop rồi cùng lên'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Dink ở bếp'},{nap:'caosau',nut:['drive','lob'],vung:()=>SAN,noi:'Bóng bổng, cùng lùi!'}],ngan:'{can} trong 8 lượt lên rồi lùi',
  may:'Trả vào bếp, rồi Lob qua đầu hai bạn.',ban:'Drop, tiến lên cùng đồng đội, Dink, rồi lùi lại đập hoặc Lob {lúc}.',dat:'{can} trong 8 lượt đủ ba cú.',noi:'Lên cùng nhau, lùi cùng nhau.'},
 {id:'doi-5',so:5,ten:'Che sân cho đồng đội',...LE,...D4,can:[6,7,8,9],vt:[1.2,K+1.6],p2:[-2.6,K+.9],nap:'nong',lech:-1.35,nut:NUTDU.filter(k=>k!=='slice'),vung:()=>SAN,ngan:'{can} trong 10 quả che khoảng trống',
  may:'Kéo đồng đội ra biên rồi đánh vào khoảng trống.',ban:'Chạy sang trái che khoảng trống, trả bóng vào sân {lúc}.',dat:'{can} trong 10 quả trả vào sân.',noi:'Đồng đội bị kéo ra biên, che khoảng trống.'},
 {id:'doi-6',so:6,ten:'Thi khoa',thi:true,kieu:'dau',can:[5,7,7,7],...D4,nap:'dink',tra:'tuCho',nut:NUTDU,vung:()=>SAN,ngan:'Thắng cặp HLV, chạm {can}',
  may:'Hai HLV đứng lưới, dồn bóng về phía bạn.',ban:'Dink kiên nhẫn, đánh vào khe giữa, bóng bổng thì đập.',dat:'Được {can} điểm trước cặp HLV.',noi:'Đấu thật với cặp HLV.'}]};

// ---------- 5 cấp, kỳ thi lên cấp, kiểm tra đầu vào ----------
export const CAP=[null,{ten:'Tập sự',vi:'2.0–2.5'},{ten:'Cơ bản',vi:'2.5–3.0'},{ten:'Trung cấp',vi:'3.0–3.5'},{ten:'Nâng cao',vi:'3.5–4.5'},{ten:'Chuyên nghiệp',vi:'4.5–5.5'}];
export const CAPBAI=[0,1,1,2,3,3,4]; // bài số 1..6 của mỗi khoa mở từ cấp nào
export const DKTHI={1:{dong:8},2:{dong:18},3:{dong:30,bac:12},4:{bac:30},5:{bac:45,vang:10}}; // số huy chương cần có để được thi
export const KYTHI={1:{lv:'mid',phan:['cap-1a']},2:{lv:'mid',phan:['cap-2a','cap-2b']},3:{lv:'hard',phan:['cap-3a','cap-3b']},4:{lv:'hard',phan:['cap-4a','cap-4b']},5:{lv:'pro',phan:['cap-5a','cap-5b']}};
const B_DINK={vt:SATLUOI,hv:HLUOI,nap:'dink',nut:['dink'],vung:()=>BEP,lenh:'DINK',sai:'Lệnh là Dink'},B_DROP={vt:CUOI,hv:HLUOI,nap:'sau',nut:['drop'],vung:()=>BEP,lenh:'DROP',sai:'Lệnh là Drop'},B_DRIVE={vt:GIUA,hv:HCUOI,nap:'giua',nut:['drive'],vung:()=>SAN,lenh:'DRIVE',sai:'Lệnh là Drive'},
 B_SLICE={vt:GIUA,hv:HCUOI,nap:'giua',nut:['slice'],vung:()=>SAN,lenh:'SLICE',sai:'Lệnh là Slice'},B_LOB={vt:SATLUOI,hv:HLUOI,nap:'dink',nut:['lob'],vung:()=>LOBSAU,lenh:'LOB',sai:'Lệnh là Lob'},B_SMASH={vt:TRUOC,hv:HCUOI,nap:'cao',nut:['drive'],kind:'smash',vung:()=>SAN,lenh:'SMASH: Drive',sai:'Bóng cao, nhấn Drive'};
const CH_DROP={vt:CUOI,hv:HLUOI,nap:'sau',buoc:[{nut:['drop'],vung:()=>BEP,noi:'Drop vào bếp'},{nap:'dink',nut:['dink'],vung:()=>BEP,noi:'Dink!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}]},
 CH_DRIVE={vt:GIUA,hv:HLUOI,nap:'giua',buoc:[{nut:['drive'],vung:()=>SAN,noi:'Drive!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}]},
 CH_LOB={vt:SATLUOI,hv:HLUOI,nap:'dink',buoc:[{nut:['dink'],vung:()=>BEP,noi:'Dink trước'},{nap:'dink',nut:['lob'],vung:()=>LOBSAU,noi:'Lob!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}]};
const CH_SLICE={vt:GIUA,hv:HCUOI,nap:'thap',buoc:[{nut:['slice'],vung:()=>SAN,noi:'Slice bóng thấp'},{nap:'nong',nut:['drop','dink'],vung:()=>BEP,noi:'Drop vào bếp'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}]},
 CH_CHAN={vt:SAUBEP,hv:HLUOI,nap:'than',buoc:[{nut:['drive','dink'],vole:true,vung:()=>SAN,noi:'Chặn!'},{nap:'than',nut:['drive','dink'],vole:true,vung:()=>SAN,noi:'Chặn tiếp!'},{nap:'cao',nut:['drive'],vung:()=>SAN,noi:'Bóng cao, Smash!'}]};
const DAUHLV={kieu:'dau',vt:GIUA,hv:HLUOI,nap:'giua',tra:'tuCho',nut:['dink','drop','drive','slice','lob'],vung:()=>SAN,nam:true,may:'Đánh trả mọi quả vào tầm.',ban:'Dùng mọi cú đã học. Lên lưới khi có thể, đổi hướng để ép lỗi.',noi:'Đấu thật với HLV trưởng.'};
export const THI=[
 {id:'xep',ten:'Kiểm tra đầu vào',kieu:'chon',tong:15,can:[9,9,9,9],nam:true,nut:['dink','drop','drive','slice','lob'],bien:[B_DINK,B_DROP,B_DRIVE,B_SLICE,B_LOB,B_SMASH],ngan:'15 bóng để xếp cấp',may:'Gọi tên cú trước mỗi quả.',ban:'Đánh đúng cú HLV gọi {lúc}.',dat:'Đúng từ 9 quả vào Cấp 2, từ 13 quả vào Cấp 3.',noi:'Đánh đúng cú HLV gọi.'},
 {id:'cap-1a',ten:'Thi lên Cấp 2',kieu:'chon',tong:20,can:[14,14,14,14],nut:['dink','drop','drive'],bien:[B_DINK,B_DROP,B_DRIVE],ngan:'{can} trong 20 bóng, trộn 3 cú',may:'Gọi Dink, Drop hoặc Drive.',ban:'Đánh đúng cú HLV gọi {lúc}.',dat:'{can} trong 20 quả đúng cú và đúng chỗ.',noi:'Đánh đúng cú HLV gọi.'},
 {id:'cap-2a',ten:'Thi lên Cấp 3',kieu:'chon',tong:20,can:[14,14,14,14],nam:true,nut:['dink','drop','drive','slice','lob'],bien:[B_DINK,B_DROP,B_DRIVE,B_SLICE,B_LOB,B_SMASH],ngan:'{can} trong 20 bóng, trộn 6 cú',may:'Gọi một trong sáu cú.',ban:'Đánh đúng cú HLV gọi {lúc}.',dat:'{can} trong 20 quả đúng cú và đúng chỗ.',noi:'Đánh đúng cú HLV gọi.'},
 {...DAUHLV,id:'cap-2b',ten:'Thi lên Cấp 3',can:[5,5,5,5],ngan:'Thắng HLV trưởng, chạm {can}',dat:'Được {can} điểm trước HLV trưởng.'},
 {id:'cap-3a',ten:'Thi lên Cấp 4',kieu:'phoi',tong:9,can:[6,6,6,6],bien:[CH_DROP,CH_DRIVE,CH_LOB],nut:['dink','drop','drive','lob'],ngan:'{can} trong 9 lượt, 3 tình huống',may:'Đổi tình huống sau mỗi lượt.',ban:'Làm theo chữ hiện trên màn: Drop, Drive hoặc Dink rồi Lob, sau đó dứt điểm.',dat:'{can} trong 9 lượt đánh đủ chuỗi cú.',noi:'Làm theo chữ hiện trên màn.'},
 {...DAUHLV,id:'cap-3b',ten:'Thi lên Cấp 4',can:[7,7,7,7],ngan:'Thắng HLV trưởng, chạm {can}',dat:'Được {can} điểm trước HLV trưởng.'},
 {id:'cap-4a',ten:'Thi lên Cấp 5',kieu:'phoi',tong:12,can:[8,8,8,8],nam:true,bien:[CH_DROP,CH_DRIVE,CH_LOB,CH_SLICE],nut:['dink','drop','drive','slice','lob'],ngan:'{can} trong 12 lượt, 4 tình huống',may:'Đổi tình huống sau mỗi lượt.',ban:'Làm theo chữ hiện trên màn, đánh đủ chuỗi cú.',dat:'{can} trong 12 lượt đánh đủ chuỗi cú.',noi:'Làm theo chữ hiện trên màn.'},
 {...DAUHLV,id:'cap-4b',ten:'Thi lên Cấp 5',can:[11,11,11,11],ngan:'Thắng HLV trưởng, chạm {can}',dat:'Được {can} điểm trước HLV trưởng.'},
 {id:'cap-5a',ten:'Thi tốt nghiệp',kieu:'phoi',tong:15,can:[10,10,10,10],nam:true,bien:[CH_DROP,CH_DRIVE,CH_LOB,CH_SLICE,CH_CHAN],nut:['dink','drop','drive','slice','lob'],ngan:'{can} trong 15 lượt, 5 tình huống',may:'Đổi tình huống sau mỗi lượt.',ban:'Làm theo chữ hiện trên màn, đánh đủ chuỗi cú.',dat:'{can} trong 15 lượt đánh đủ chuỗi cú.',noi:'Làm theo chữ hiện trên màn.'},
 {...DAUHLV,id:'cap-5b',ten:'Thi tốt nghiệp',can:[5,5,5,5],tran:2,ngan:'Thắng 2 trong 3 trận chạm {can}',dat:'Thắng 2 trong 3 trận, mỗi trận chạm {can}.'}];
// thử thách tuần: 5 chủ đề xoay vòng, 20 bóng, cùng tuần thì ai cũng gặp cùng chuỗi bóng (hạt ngẫu nhiên theo tuần)
const GOCT=[-W/2,-.4,-L/2,0],GOCP=[.4,W/2,-L/2,0],BT=[-W/2,-.4,-K,0],BP=[.4,W/2,-K,0],goc=(b,v,l)=>({...b,vung:()=>v,lenh:b.lenh.split(':')[0]+' '+l});
const B_CHAN={vt:SAUBEP,hv:HLUOI,nap:'than',nut:['drive'],vole:true,vung:()=>SAN,lenh:'CHẶN: Drive',sai:'Bóng nhanh, chặn bằng Drive'},B_HAM={vt:SAUBEP,hv:HLUOI,nap:'than',nut:['dink','drop'],vole:true,vung:()=>BEP,lenh:'HÃM: Dink',sai:'Hãm bóng bằng Dink'};
const TT={khoa:'tuan',so:0,kieu:'chon',tong:20,can:[12,12,12,12],nam:true,tinh:true,nut:['dink','drop','drive','slice','lob'],may:'Gọi cú trước mỗi quả.',ban:'Đánh đúng cú HLV gọi {lúc}. Đúng liên tiếp thì mỗi quả được thêm điểm.',dat:'Phá kỷ lục của chính bạn. {can} trong 20 quả đúng là đạt.',ngan:'20 bóng, tính điểm chuỗi',noi:'Đánh đúng cú HLV gọi.'};
export const TUAN=[
 {...TT,id:'tuan-0',ten:'Trộn 6 cú',bien:[B_DINK,B_DROP,B_DRIVE,B_SLICE,B_LOB,B_SMASH]},
 {...TT,id:'tuan-1',ten:'Hai góc',bien:[goc(B_DINK,BT,'TRÁI'),goc(B_DINK,BP,'PHẢI'),goc(B_DRIVE,GOCT,'TRÁI'),goc(B_DRIVE,GOCP,'PHẢI'),goc(B_DROP,BT,'TRÁI'),goc(B_DROP,BP,'PHẢI')]},
 {...TT,id:'tuan-2',ten:'Lưới nóng',bien:[B_CHAN,B_HAM,B_DINK,B_SMASH]},
 {...TT,id:'tuan-3',ten:'Giữ cuối sân',bien:[B_DROP,B_DRIVE,B_SLICE,{...B_LOB,vt:GIUA,hv:HLUOI,nap:'giua'}]},
 {...TT,id:'tuan-4',ten:'Trên và dưới',bien:[B_DINK,B_LOB,B_SMASH,goc(B_SMASH,GOCT,'TRÁI'),goc(B_SMASH,GOCP,'PHẢI')]}];
// giáo án ngày: khởi động, sửa điểm yếu (một bài của khoa), tình huống
export const NGAY=[
 {id:'ngay-kd',ten:'Khởi động',kieu:'le',tong:8,can:[5,5,5,5],vt:SATLUOI,hv:HLUOI,nap:'dink',nut:['dink','drop','drive','lob'],vung:()=>SAN,ngan:'8 bóng canh nhịp',may:'Dink đều sang chỗ bạn.',ban:'Đánh cú nào cũng được, chỉ cần đúng nhịp.',dat:'{can} trong 8 quả vào sân.',noi:'Khởi động: canh cho đúng nhịp.'},
 {id:'ngay-th',ten:'Tình huống',kieu:'phoi',tong:5,can:[2,3,3,3],nam:true,bien:[CH_DROP,CH_DRIVE,CH_LOB,CH_SLICE,CH_CHAN],nut:['dink','drop','drive','slice','lob'],ngan:'{can} trong 5 pha bóng ghép',may:'Đổi tình huống sau mỗi lượt.',ban:'Làm theo chữ hiện trên màn, đánh đủ chuỗi cú.',dat:'{can} trong 5 lượt đánh đủ chuỗi cú.',noi:'Làm theo chữ hiện trên màn.'}];

export const BAI=Object.fromEntries(Object.values(KHOA).flatMap(k=>k.bai.map(b=>[b.id,{...b,khoa:k.id,nam:!!(k.nam||b.nam)}])).concat(THI.map(b=>[b.id,{...b,khoa:'cap',so:0}]),NGAY.map(b=>[b.id,{...b,khoa:'ngay',so:0}]),TUAN.map(b=>[b.id,b])));

// mục tiêu tăng theo mức: can và luot là mảng [Dễ, Vừa, Khó, Pro]; chu() điền số vào câu mô tả
export const muc=(b,lv,k='can')=>b[k]&&b[k][Math.max(0,MUC.indexOf(lv))];
export const chu=(b,k,lv)=>b[k].replace('{can}',muc(b,lv)).replace('{luot}',muc(b,lv,'luot'));

// ---------- một lượt tập ----------
// dua(px): quả HLV mở bóng; tra(px,xa): quả HLV đánh trả (px chỗ người chơi đứng, xa quãng HLV vừa chạy); vung(): ô vàng hiện tại
// cu({x,z,trong,kind,net,grade}): cú của người chơi vừa rơi xuống sân bên kia. Trả {tiep,ok,why}
// hong(why): người chơi mất bóng; hlvHong(): HLV mất bóng. Trả {ok,why}
// mỗi quả đúng 10 điểm, đúng liên tiếp được thêm 2 điểm mỗi quả, tối đa thêm 10
export const diemChuoi=ket=>{let c=0,d=0;for(const x of ket)if(x){d+=10+2*Math.min(5,c);c++}else c=0;return d};
export function taoLuot(bai,lv='mid',rng=Math.random){
 const b=typeof bai==='string'?BAI[bai]:bai,H=HLV[lv]||HLV.mid,r=()=>rng()*2-1;
 const s={bai:b,can:muc(b,lv),luotCan:muc(b,lv,'luot'),lv,n:0,dat:0,chuoi:0,dai:0,luot:0,ta:0,hlv:0,cham:[],ket:[],log:[],xong:false,qua:false,phia:rng()<.5?-1:1,nhip:0,cao:0,laCao:false,tr:[0,0]};
 const iM=Math.max(0,MUC.indexOf(lv)),bong=(loai,xa,px=0)=>{s.loai=loai;const q=BONG[loai]||BONG.sau,m=q.quanh?px+r()*q.quanh:b.dbl?(s.ke&&s.ke.nhuong?b.p2[0]:px+(b.lech||0))+r()*(loai==='nong'?.4:.55):xa?(rng()<.5?-1:1)*(.75+.25*rng())*Math.min(2.3,H.rong*q.x+.6):H.than&&loai==='dink'&&rng()<H.than?px:r()*H.rong*q.x;
  return{tx:m,tz:q.z[0]+(q.z[1]-q.z[0])*rng(),T:q.T[iM]*(.96+.08*rng()),w:q.w,cao:loai==='cao'||loai==='caosau'}};
 // tình huống của quả kế tiếp: ô vàng (vungs) hoặc biến thể (bien), không lặp quá hai lần liền
 let tr=-1,lap=0;const chonKe=n=>{let i=Math.floor(rng()*n);if(i===tr&&++lap>=2)i=(i+1+Math.floor(rng()*(n-1)))%n;if(i!==tr)lap=0;tr=i;return i};
 const chuanBi=()=>{s.b=0;s.ke=b.bien?b.bien[chonKe(b.bien.length)]:null;if(b.vungs)s.oVang=b.vungs[chonKe(b.vungs.length)]};
 const chuoi=()=>s.ke&&s.ke.buoc||b.buoc,buoc=()=>b.kieu==='phoi'?chuoi()[s.b]:s.ke||b,moi=!!(b.nut||b.buoc);
 s.hop=-1; // phía ô giao chéo khi bạn giao: -1 trái, 1 phải (phần nối trận cập nhật mỗi quả)
 const o=v=>typeof v==='function'?v(s):v,vole=()=>buoc().vole??b.vole;
 const dink=(tx,k=1)=>({tx,tz:K*(.45+.35*rng()),T:H.T*k*(.95+.1*rng()),w:H.w});
 const rong=px=>{const m=b.kieu==='giang'?Math.min(1,.45+s.chuoi*.045):b.kieu==='cho'?.6:1;
  return H.than&&rng()<H.than?px+r()*.2:r()*H.x*m};
 const het=()=>{
  if(['le','huong','cho','chon','phoi'].includes(b.kieu)){if(s.n>=b.tong){s.xong=true;s.qua=s.dat>=s.can}}
  else if(b.kieu==='giang'||b.kieu==='chuoi'){if(s.dai>=s.can)s.xong=s.qua=true;else if(s.luot>=s.luotCan)s.xong=true}
  else if(s.ta>=s.can||s.hlv>=s.can){if(b.tran){s.tr[s.ta>s.hlv?0:1]++;if(Math.max(...s.tr)<b.tran){s.ta=s.hlv=0;return}s.qua=s.tr[0]>s.tr[1]}else s.qua=s.ta>s.hlv;s.xong=true}};
 const dem=ok=>{s.n++;if(ok)s.dat++;s.ket.push(ok);chuanBi()};
 chuanBi();
 s.nut=()=>moi?(buoc().nut&&b.kieu==='phoi'?buoc().nut:b.nut):b.kieu==='cho'?['dink','drive']:['dink'];
 s.vt=()=>[(s.ke&&s.ke.vt)||b.vt||SATLUOI,(s.ke&&s.ke.hv)||b.hv||HLUOI];
 s.goi=()=>s.ke&&s.ke.lenh||'';
 s.nen=()=>b.kieu==='cho'?(s.laCao?(b.lob?'lob':'drive'):'dink'):moi?buoc().nut[0]:'dink'; // cú nên đánh lúc này (dùng cho mô phỏng)
 s.kind=()=>moi&&buoc().kind||s.nen();
 // quả này phải chờ nảy rồi mới đánh: tự chạy không kéo người chơi lên vô lê giữa chừng (trừ bóng bổng để đập và khoa Volley)
 s.choNay=()=>moi&&!vole()&&(vole()===false||!/^cao|^than/.test(s.loai||''));
 s.dich=()=>b.kieu==='chon'?o(s.ke.vung):s.vung(); // chỗ bóng nên rơi (bài chọn cú không vẽ ô vàng để khỏi lộ đáp án)
 s.loiHlv=p=>b.kieu==='thi'&&Math.abs(p.z)>K+.03;
 const doiPhia=()=>{s.phia=b.kieu==='huong'&&s.nhip%4===3?s.phia:-s.phia;s.nhip++}; // thỉnh thoảng lặp lại một bên để không đoán trước được
 s.vung=()=>b.kieu==='cho'&&b.lob?(s.laCao?LOBSAU:BEP):moi?(s.oVang?o(s.oVang):b.kieu==='chon'&&!s.ke.lenh?SAN:o(buoc().vung||b.vung)):b.id==='dink-2'?ben(s.phia,1.25):b.kieu==='huong'?ben(s.phia,.85):b.kieu==='cho'&&s.laCao?[-W/2,W/2,-L/2,0]:BEP;
 s.dua=px=>{s.laCao=false;
  if(b.kieu==='cho'){s.cao=2+Math.floor(rng()*4);return dink(r()*H.x*.5,1.05)}
  if(moi)return bong(b.naps?b.naps[s.n%b.naps.length]:(s.ke&&s.ke.nap)||b.nap||'sau',b.xa,px);
  if(b.id==='dink-2')return dink(-s.phia*(.35+rng()*.5)*Math.min(1,H.x),1);
  if(b.id==='dink-1')return dink(r()*H.x,1);
  return dink(r()*H.x*.5,1.05)};
 s.tra=(px=0,xa=0,pz=9)=>{
  if(b.kieu==='chuoi')return bong(b.nap,false,px);
  if(b.kieu==='cho'){if(--s.cao<=0){s.laCao=true;if(b.lob)return{...dink(r()*.8),bao:'HLV áp lưới!',ap:true};return{bao:'Bóng cao!',tx:r()*.9,tz:K+1.5+rng()*.8,T:({easy:1.75,mid:1.6,hard:1.5,pro:1.42})[lv]||1.6,w:0,cao:true}}return dink(rong(px))}
  if(b.kieu==='thi'&&rng()<H.loi+Math.max(0,xa-.8)*H.met)return rng()<.55?{hong:'dai',tx:r()*1.2,tz:K+.55+rng()*.9,T:H.T*1.12,w:0}:{hong:'luoi'};
  if(b.kieu==='phoi'){const q=bong(buoc().nap||b.nap,false,px);return{...q,bao:buoc().noi}}
  if(b.kieu==='dau'){if(rng()<H.loi*(b.dbl?1.7:.8)+Math.max(0,xa-.8)*H.met)return rng()<.5?{hong:'dai',tx:r()*1.2,tz:L/2+.5+rng()*.8,T:1.5,w:0}:{hong:'luoi'};const T=b.tra==='tuCho'?(pz<K+1.5?['dink','dink','dink','nong']:['giua','sau']):b.tra;return bong(T[Math.floor(rng()*T.length)],false,px)}
  return dink(rong(px))};
 s.cu=c=>{
  const ghi=(ok,why,tiep)=>{s.log.push({...c,ok,why});return{ok,why,tiep}};
  const bep=c.trong&&Math.abs(c.z)<=K+.03,ngoai=!c.trong?'Ra ngoài':'Dài quá vùng bếp';
  if(c.trong)s.cham.push({x:c.x,z:c.z,ok:true});
  const saiO=()=>{if(c.trong&&s.cham.length)s.cham.at(-1).ok=false};
  if(s.ke&&s.ke.nhuong){const why=s.ke.sai;saiO();dem(false);het();return ghi(false,why,false)}
  if(moi&&b.kieu!=='cho'){const q=buoc(),nhom={dink:'n',drop:'n',drive:'m',smash:'m'},nut=q.nut||b.nut,vl=vole(),dung=(vl==null||c.vole==null||vl===c.vole)&&(!q.kind||c.kind===q.kind)&&nut.some(k=>k===c.kind||(lv==='easy'?nhom[k]&&nhom[k]===nhom[c.kind]:k==='drive'&&c.kind==='smash')),v=s.oVang?o(s.oVang):o(q.vung||b.vung),giao=b.giao===0&&s.b===0;
   const thap=b.cao==null||c.kind==='smash'||c.net==null||c.net<=LUOI+b.cao,trungO=trong(c,v),ok=dung&&c.trong&&trungO&&thap;
   const why=ok?'':giao&&!trong(c,hop(s))?'Giao hỏng':vl&&c.vole===false?'Bóng đã nảy, phải chặn trước':vl===false&&c.vole?'Phải chờ bóng nảy':!dung?(q.sai||(q.kind==='smash'?'Chưa phải cú Smash':'Chưa đúng cú')):!c.trong?'Ra ngoài':!trungO?(v===BEP?'Dài quá vùng bếp':'Chưa vào ô vàng'):'Bóng cao quá';if(!ok)saiO();
   if(b.kieu==='dau'){if(ok)return ghi(true,'',true);s.hlv++;s.ket.push(false);het();return ghi(false,why,false)}
   if(b.kieu==='chuoi'){if(ok){s.chuoi++;s.dai=Math.max(s.dai,s.chuoi);het();return ghi(true,'',!s.xong)}s.luot++;s.chuoi=0;het();return ghi(false,why,false)}
   if(b.kieu==='phoi'&&ok&&s.b<chuoi().length-1){s.b++;return ghi(true,'',true)}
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
  if(b.kieu==='giang'||b.kieu==='chuoi'){s.luot++;s.chuoi=0}else if(b.kieu==='thi'||b.kieu==='dau'){s.hlv++;s.ket.push(false)}else{dem(false);if(b.id==='dink-2'||b.kieu==='huong')doiPhia()}
  het();return{ok:false,why}};
 // bóng của đồng đội: không bấm là đúng
 s.nhuong=bam=>{const ok=!bam,why=ok?'':s.ke.sai;s.log.push({ok,why});dem(ok);het();return{ok,why}};
 s.choVole=()=>vole()===true;
 s.hlvHong=()=>{if(b.kieu==='phoi'&&s.b>0){dem(true);het();return{ok:true,why:'HLV không đỡ được'}}
  if(b.kieu==='thi'||b.kieu==='dau'){s.ta++;s.ket.push(true);het();return{ok:true,why:'HLV đánh hỏng'}}return{ok:null,why:'HLV đánh hỏng'}};
 s.dong=()=>{ // chữ và dãy chấm trên khung bài
  if(b.kieu==='giang'||b.kieu==='chuoi')return{dem:'Lượt '+Math.min(s.luot+1,s.luotCan)+'/'+s.luotCan,phu:'Chuỗi '+s.chuoi+' · dài nhất '+s.dai,cham:Array.from({length:s.can},(_,i)=>i<s.chuoi?'ok':i===s.chuoi?'now':'')};
  if(b.kieu==='thi'||b.kieu==='dau')return{dem:s.ta+' – '+s.hlv,phu:b.tran?'Trận '+(s.tr[0]+s.tr[1]+(s.xong?0:1))+' · trận thắng '+s.tr[0]+' – '+s.tr[1]:'Chạm '+s.can+' trước là đạt',cham:Array.from({length:s.can},(_,i)=>i<s.ta?'ok':i<s.hlv?'no':'')};
  return{dem:(b.kieu==='huong'?'Cú ':b.kieu==='phoi'?'Lượt ':'Bóng ')+Math.min(s.n+1,b.tong)+'/'+b.tong,phu:b.tinh?'Điểm '+s.tinh():'Đúng '+s.dat+' · cần '+s.can,cham:Array.from({length:b.tong},(_,i)=>i<s.ket.length?(s.ket[i]?'ok':'no'):i===s.n?'now':'')}};
 s.tinh=()=>diemChuoi(s.ket);
 s.diem=()=>b.tinh?s.tinh():b.kieu==='giang'||b.kieu==='chuoi'?s.dai:b.tran?s.tr[0]:b.kieu==='thi'||b.kieu==='dau'?s.ta:s.dat;
 return s}

// ---------- tiến độ và huy chương ----------
// {v:1, b:{<mã bài>:{h:huy chương 0..4, d:{mid,hard,pro: số lượt đạt}, ng:[ngày có lượt đạt Pro], tot:{mức:điểm cao nhất}, n:số lượt tập}}}
export const rong=()=>({v:1,cap:1,b:{}});
const BAIKHOA=()=>Object.values(KHOA).flatMap(k=>k.bai);
export function chuanHoa(d){const o=rong();if(!d||typeof d!=='object'||!d.b||typeof d.b!=='object')return o;
 o.cap=Math.min(5,Math.max(1,Math.floor(+d.cap||1)));if(d.xep)o.xep=1;if(d.tn)o.tn=1;
 const sn=v=>Math.max(0,Math.floor(+v||0)),dem=(x,n)=>Object.fromEntries(Object.entries(x&&typeof x==='object'?x:{}).filter(([,v])=>+v>0).slice(0,n).map(([k,v])=>[String(k).slice(0,40),sn(v)])),NG=/^\d{4}-\d\d-\d\d$/;
 if(d.loi&&typeof d.loi==='object')o.loi=Object.fromEntries(Object.keys(d.loi).filter(k=>NG.test(k)).sort().slice(-7).map(k=>[k,Object.fromEntries(Object.entries(dem(d.loi[k],12)).filter(([a])=>KHOA[a]))]));
 if(d.so&&typeof d.so==='object')o.so=Object.fromEntries(Object.keys(d.so).filter(k=>NG.test(k)&&d.so[k]).sort().slice(-12).map(k=>{const x=d.so[k];return[k,{cu:sn(x.cu),dung:sn(x.dung),nhip:sn(x.nhip),chuan:sn(x.chuan),som:sn(x.som),muon:sn(x.muon),cm:sn(x.cm),nc:sn(x.nc),loi:dem(x.loi,14)}]}));
 if(d.ngay&&NG.test(d.ngay.d)&&BAI[d.ngay.bai]?.so)o.ngay={d:d.ngay.d,bai:d.ngay.bai,p:Math.min(3,sn(d.ngay.p))};if(sn(d.nx))o.nx=sn(d.nx);
 if(d.tt&&typeof d.tt==='object')o.tt=Object.fromEntries(Object.keys(d.tt).filter(k=>NG.test(k)).sort().slice(-8).map(k=>[k,Object.fromEntries(MUC.filter(m=>sn(d.tt[k]?.[m])).map(m=>[m,sn(d.tt[k][m])]))]));
 for(const{id}of BAIKHOA()){const x=d.b[id];if(!x||typeof x!=='object')continue;const so=v=>Math.max(0,Math.floor(+v||0));
  o.b[id]={h:Math.min(4,so(x.h)),d:{mid:so(x.d?.mid),hard:so(x.d?.hard),pro:so(x.d?.pro)},ng:(Array.isArray(x.ng)?x.ng:[]).map(String).slice(0,3),tot:Object.fromEntries(MUC.filter(m=>x.tot?.[m]!=null).map(m=>[m,so(x.tot[m])])),n:so(x.n),...(NG.test(x.l)?{l:x.l}:{})}}
 return o}
// Đạt ở mức cao thì tính luôn cho các mức thấp hơn. Vàng cần 3 lượt, có ít nhất 2 ngày khác nhau.
export function ghiLuot(data,id,lv,qua,diem,ngay){
 const o=chuanHoa(data),x=o.b[id]||(o.b[id]={h:0,d:{mid:0,hard:0,pro:0},ng:[],tot:{},n:0}),truoc=x.h,m=MUC.indexOf(lv);
 x.n++;if(ngay)x.l=ngay;x.tot[lv]=Math.max(x.tot[lv]||0,diem);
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
// bài mở theo cấp; bài đã có huy chương thì luôn mở
export const moBai=(data,id)=>{const o=chuanHoa(data),b=BAI[id];return !KHOA[b.khoa]||o.cap>=CAPBAI[b.so]||(o.b[id]?.h||0)>0};
export const demHuy=(data,h)=>Object.values(chuanHoa(data).b).filter(x=>x.h>=h).length;
// điều kiện thi lên cấp: {cap, can:[{ten, co, can}], du}
export function duThi(data){const c=chuanHoa(data).cap,k=DKTHI[c];if(!k||c===5&&chuanHoa(data).tn)return null;
 const can=[k.dong&&{ten:'Đồng',co:demHuy(data,2),can:k.dong},k.bac&&{ten:'Bạc',co:demHuy(data,3),can:k.bac},k.vang&&{ten:'Vàng',co:demHuy(data,4),can:k.vang}].filter(Boolean);return{cap:c,can,du:can.every(x=>x.co>=x.can)}}
export const xepCap=dung=>dung>=13?3:dung>=9?2:1;
export const lenCap=(data,cap,xep)=>{const o=chuanHoa(data);o.cap=Math.max(o.cap,Math.min(5,cap));if(xep)o.xep=1;return o};
export const khoaYeu=data=>Object.keys(KHOA).sort((a,b)=>trinhDo(data,a)-trinhDo(data,b))[0];
// bài nên học kế tiếp trong cả Học viện: khoa đang kém nhất còn bài mở chưa có Đồng, rồi tới Bạc
export function hocTiep(data){const o=chuanHoa(data),ds=Object.keys(KHOA);for(const h of[2,3,4]){const x=ds.map((k,i)=>({k,i,b:KHOA[k].bai.find(y=>moBai(o,y.id)&&(o.b[y.id]?.h||0)<h)})).filter(x=>x.b).sort((a,b)=>a.b.so-b.b.so||a.i-b.i)[0];if(x)return x.b.id}return'dink-1'}
export const baiKe=(data,khoa)=>{const o=chuanHoa(data),b=KHOA[khoa].bai.filter(x=>moBai(o,x.id));for(const h of[2,3,4]){const x=b.find(y=>(o.b[y.id]?.h||0)<h);if(x)return x.id}return b[0].id};

// ---------- giáo án ngày và sổ tay ----------
// data.loi {ngày:{khoa:số lỗi}} giữ 7 ngày, data.so {thứ Hai đầu tuần:{...}} giữ 12 tuần, data.ngay {d, bai, p: số phần đã xong}, data.nx số ngày tập đủ
const luiNgay=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')-n*864e5).toISOString().slice(0,10);
export const dauTuan=d=>luiNgay(d,(new Date(d+'T00:00:00Z').getUTCDay()+6)%7);
export function ghiLoi(data,ngay,khoa,n=1){const o=chuanHoa(data);if(!KHOA[khoa]||!(n>0))return o;o.loi=o.loi||{};const x=o.loi[ngay]=o.loi[ngay]||{};x[khoa]=(x[khoa]||0)+n;return chuanHoa(o)}
export function ghiSo(data,ngay,luot){const w=dauTuan(ngay),k=luot.bai.khoa,sai=luot.log.filter(c=>!c.ok);let o=chuanHoa(data);if(KHOA[k])o=ghiLoi(o,ngay,k,sai.length);
 o.so=o.so||{};const x=o.so[w]=o.so[w]||{cu:0,dung:0,nhip:0,chuan:0,som:0,muon:0,cm:0,nc:0,loi:{}};
 for(const c of luot.log){x.cu++;if(c.ok)x.dung++;else if(c.why)x.loi[c.why]=(x.loi[c.why]||0)+1;if(c.grade){x.nhip++;if(c.grade==='ok')x.chuan++;else if(c.grade==='early')x.som++;else if(c.grade==='late')x.muon++}if(c.net!=null){x.cm+=Math.round(Math.max(0,c.net-LUOI)*100);x.nc++}}
 x.loi=Object.fromEntries(Object.entries(x.loi).sort((a,b)=>b[1]-a[1]).slice(0,14));return chuanHoa(o)}
// thử thách tuần: bài, hạt ngẫu nhiên và kỷ lục riêng theo mức
const soTuan=ngay=>Math.round(Date.parse(dauTuan(ngay)+'T00:00:00Z')/6048e5);
export const baiTuan=ngay=>TUAN[soTuan(ngay)%TUAN.length];
export const gieoTuan=(ngay,lv)=>{let n=(soTuan(ngay)*2654435761+MUC.indexOf(lv)*97)>>>0;return()=>{n=(n+0x6d2b79f5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const kyLuc=(data,ngay,lv)=>chuanHoa(data).tt?.[dauTuan(ngay)]?.[lv]||0;
export function ghiTuan(data,ngay,lv,diem){const o=chuanHoa(data),w=dauTuan(ngay),truoc=kyLuc(o,ngay,lv);o.tt=o.tt||{};o.tt[w]={...o.tt[w],[lv]:Math.max(truoc,diem)};return{data:chuanHoa(o),truoc,moi:diem>truoc}}
// khoa có nhiều lỗi nhất trong 3 ngày gần đây (cả bài tập lẫn trận với máy); chưa đủ dữ liệu thì null
export function khoaLoi(data,ngay){const o=chuanHoa(data),t={};for(let i=0;i<3;i++)for(const[k,n]of Object.entries(o.loi?.[luiNgay(ngay,i)]||{}))t[k]=(t[k]||0)+n;const a=Object.entries(t).sort((x,y)=>y[1]-x[1])[0];return a&&a[1]>=3?{khoa:a[0],n:a[1]}:null}
export function giaoAn(data,ngay){const o=chuanHoa(data);if(o.ngay&&o.ngay.d===ngay)return o.ngay;const y=khoaLoi(o,ngay);return{d:ngay,bai:y?baiKe(o,y.khoa):hocTiep(o),p:0}}
export const phanNgay=g=>g.p>=3?null:['ngay-kd',g.bai,'ngay-th'][g.p];
// xong một phần giáo án: đúng phần đang chờ thì sang phần kế, đạt hay không đều tính
export function xongPhan(data,ngay,id){const o=chuanHoa(data),g=giaoAn(o,ngay);if(phanNgay(g)!==id)return o;o.ngay={...g,p:g.p+1};if(o.ngay.p===3)o.nx=(o.nx||0)+1;return o}
export const canOn=(data,id,ngay)=>{const x=chuanHoa(data).b[id];return!!(x&&x.h&&x.h<4&&x.l&&x.l<luiNgay(ngay,14))};
export const baiOn=data=>Object.keys(KHOA).sort((a,b)=>trinhDo(data,a)-trinhDo(data,b)).slice(0,2).map(k=>baiKe(data,k));
export const totNghiep=data=>{const o=chuanHoa(data);o.tn=1;return o};
// bài lẻ của Học viện cũ đạt từ 2 sao được tính là Đã học
const CU={dink:'dink-1',drop:'drop-1',drive:'drive-1',lob:'lob-1',smash:'smash-1',volley:'volley-1',serve:'serve-1',ret:'ret-1',ddink:'doi-1',dmid:'doi-2',dcall:'doi-3'};
export function chuyenCu(data,sao){const o=chuanHoa(data);for(const k in CU)if((sao?.[k]||0)>=2&&!(o.b[CU[k]]?.h>0))o.b[CU[k]]={h:1,d:{mid:0,hard:0,pro:0},ng:[],tot:{},n:0,...o.b[CU[k]],h:1};return chuanHoa(o)}

// ---------- HLV nhận xét: chọn lỗi rõ nhất của lượt ----------
export function nhanXet(s){
 const cu=s.log,n=cu.length;if(!n)return'Chưa có cú nào để nhận xét. Thử lại nhé.';
 const dem=f=>cu.filter(f).length,som=dem(c=>c.grade==='early'),muon=dem(c=>c.grade==='late'),cao=dem(c=>c.why==='Bóng cao quá'),dai=dem(c=>c.why==='Dài quá vùng bếp'||c.why==='Ra ngoài'),
  khong=dem(c=>c.why==='Chưa bấm'),voi=dem(c=>c.why==='Tấn công quá sớm'),lo=dem(c=>c.why==='Bỏ lỡ bóng cao'),sai=dem(c=>['Sai bên','Chưa sát biên','Chưa vào ô vàng'].includes(c.why)),nhg=dem(c=>/^Bóng của đồng đội/.test(c.why||'')),chon=dem(c=>/nên (Lob|Dink|Drive|Drop)|^Lệnh là|^Chưa đúng cú|nhấn Drive$|^Hãm bóng|^Bóng nhanh/.test(c.why||'')),lobSom=dem(c=>c.why==='Lob quá sớm'),lobLo=dem(c=>c.why==='Lỡ dịp Lob'),giaoH=dem(c=>c.why==='Giao hỏng'),nayR=dem(c=>c.why==='Bóng đã nảy, phải chặn trước'),xaBong=dem(c=>c.why==='Chưa đánh tới bóng'),dink=/^dink/.test(s.bai.id),
  roi=s.cham,phai=roi.filter(p=>p.x>.3).length,trai=roi.filter(p=>p.x<-.3).length;
 const y=[
  [khong*3,`Có ${khong} quả bạn chưa bấm. Bóng qua lưới là chuẩn bị nút ngay.`],
  [voi*2.5,`${voi} lần bạn tấn công khi bóng còn thấp. Cứ dink tiếp, quả cao sẽ tới.`],
  [lo*2.5,`${lo} lần có bóng cao mà bạn vẫn dink. Thấy bóng bổng thì nhấn Drive.`],
  [sai*2,`${sai} cú chưa vào ô vàng. Trượt ngón xa hơn một chút về phía ô.`],
  [chon*2.5,`${chon} lần chọn chưa đúng cú. Nhìn bóng và HLV trước, rồi mới nhấn nút.`],
  [nhg*2.5,`${nhg} lần bạn bấm vào bóng của đồng đội. Nghe tiếng gọi rồi mới nhấn nút.`],
  [lobSom*2.5,`${lobSom} lần Lob quá sớm. Cứ Dink tới khi HLV áp lưới.`],
  [lobLo*2.5,`${lobLo} lần HLV áp lưới mà bạn chưa Lob. Đó là lúc sau lưng HLV trống nhất.`],
  [giaoH*2.5,`${giaoH} quả giao ra ngoài ô. Trượt ngón ngắn lại, hoặc dùng Dink để giao chắc.`],
  [nayR*2.5,`${nayR} quả để bóng nảy mới đánh. Nhấn nút sớm hơn để chặn ngay trước mặt.`],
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
 return[b.tinh?{v:String(s.tinh()),t:s.dat+' / '+b.tong+' quả đúng'}:{v:b.kieu==='giang'||b.kieu==='chuoi'?String(s.dai):b.tran?s.tr[0]+' – '+s.tr[1]:b.kieu==='thi'||b.kieu==='dau'?s.ta+' – '+s.hlv:s.dat+' / '+b.tong,t:b.kieu==='giang'||b.kieu==='chuoi'?'cú liên tiếp, dài nhất':b.kieu==='thi'||b.kieu==='dau'?(b.tran?'trận thắng, bạn – HLV':'bạn – HLV'):'lần đúng'},{v:tb==null?'–':tb+' cm',t:'cao qua lưới, trung bình'},{v:dung+' / '+nhip.length,t:'cú đúng nhịp'}]}

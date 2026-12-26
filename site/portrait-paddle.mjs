// Vợt thử trên tranh toàn thân: mặt vợt của món phủ khít mặt vợt có sẵn trong tranh, viền nhuộm theo màu viền của món.
// Mỗi nhân vật cầm vợt một góc và một cỡ nên dùng phép đổi tọa độ riêng, đo từ site/full/*.webp.

// Khoảng cách từ tâm tới mép mặt vợt, mép ngoài khung (vợt trong tranh) và mép mặt vợt trong mon-1.webp, 48 hướng.
const face=[158,150,142,135,130,128,128,130,134,142,154,168,182,193,198,198,191,186,184,185,187,186,182,175,166,155,144,136,130,128,128,130,134,141,152,162,172,178,182,185,196,222,219,192,178,172,168,163];
const rim=[173,166,158,152,146,144,144,146,152,160,172,187,200,210,216,219,216,211,208,210,213,214,212,206,198,188,175,166,159,156,155,158,163,171,181,188,195,198,200,204,222,224,222,212,194,187,183,179];
// Vợt trong tranh Lynh, Mr.Pick có khung mỏng hơn mẫu nên mép trong đo riêng (mau/lynh/tranh2d.py, mau/mr-pick/tranh2d.py).
const faces={ian:[160,152,143,136,130,130,129,130,134,142,152,165,180,192,199,200,197,192,190,191,196,198,198,192,182,169,155,148,140,138,137,140,144,150,162,173,181,183,185,188,198,222,219,192,174,170,168,164],
 mrpick:[156,146,138,132,126,124,125,128,134,142,155,173,188,198,204,200,194,189,186,188,192,193,191,185,178,168,154,145,138,135,134,134,138,146,156,166,175,182,186,191,196,222,219,192,182,175,171,165],
 camille:[166,161,157,152,148,144,142,139,138,137,136,137,137,139,141,144,148,153,159,166,174,181,188,193,196,198,198,196,193,190,185,181,176,173,171,169,168,168,168,168,167,165,162,159,155,151,147,143,140,136,132,128,124,121,119,117,116,115,115,115,116,117,119,122,125,129,134,140,148,157,166,174,181,186,189,191,192,195,202,216,239,242,239,237,237,224,206,194,189,185,183,181,179,176,173,170]};
// Vợt của Camille có dáng riêng (vai vuông, khung trên dày): mép ngoài cũng đo riêng.
const rims={camille:[184,180,175,171,167,163,161,159,157,156,156,157,158,160,162,166,170,176,182,190,198,206,213,218,222,224,225,224,223,220,216,212,208,205,202,200,200,200,201,201,202,201,200,198,196,193,190,186,182,178,173,168,164,160,157,155,153,151,151,151,153,154,157,160,164,169,175,182,190,198,205,210,214,217,219,220,222,226,231,239,250,245,243,241,240,236,222,213,207,203,200,198,196,194,191,188]};
const print=[62,58,54,51,51,52,54,57,60,62,63,64,65,65,65,65,65,65,65,66,67,68,68,66,62,58,56,54,53,53,54,57,60,64,68,69,70,69,68,67,67,69,71,72,72,70,67,65];
// Tranh gốc → hệ chung quanh tâm mặt vợt (a b c, d e f), rồi độ sáng nét viền và độ sáng khung.
const fit={
 ian:[2.2934,-.4886,144.2,.4665,2.289,-1713.04,19,89],moon:[2.208,.2138,-379.2,-.2326,2.1325,-1571.18,27,82],
 truu:[2.2825,.2356,-389.3,-.2989,2.2118,-1570.7,40,205],lyn:[2.0103,.06,-260.54,-.1032,2.0329,-1508.68,35,88],
 su:[1.8155,.0136,-226.55,-.0369,1.8212,-1528.06,30,75],kens:[2.3013,.0071,-221.39,.009,2.2336,-1716.19,30,75],
 minh:[2.3419,-.2687,-15.53,.2975,2.2428,-1807.69,69,176],lan:[2.3593,-.0356,-207.87,.0484,2.2339,-1742.39,53,83],
 mrpick:[2.2467,-0.7282,360.4624,1.0091,2.2048,-1765.4788,24,104],camille:[1.7741,-0.0573,-138.5968,0.0338,1.7743,-1810.0673,42,112]
};
const phong={camille:.312}; // mặt vợt vuông vai hơn ô tranh món: phóng họa tiết to hơn một chút để góc không bị kéo vệt
const edges=['#4a75a6','#dba83f','#2f8a5f','#c3cbd6','#5ec8f0','#6a62bd','#f3dfb0','#f4f4f8','#3a3d46','#4a4443','#dca544','#dca840'];
// Vợt vốn có trong Vật phẩm, vợt theo mùa và World Tour (dung-do-mua.py, do_tour.py), và Vợt Lá dừa (mặt vợt trong mon-1.webp khác tông với hình món): hình riêng items/<mã>.webp (scripts/tu-do/dung-hinh-trang-bi.py), kèm màu viền.
// Khung cắt đưa mặt vợt về đúng chỗ và cỡ của một ô trong mon-1.webp.
export const gearPaddles={'vot-go':'#8c5a34','vot-song':'#dcebf5','vot-carbon':'#3a3d46','vot-huong':'#8edcb4','vot-sam':'#5b3796','vot-nham':'#dff3ee','vot-vang':'#e2ac35','vot-la-dua':'#3f9a68','vot-keo-gay':'#c8303a','vot-dem-nguoc':'#d9b263','vot-suong-nui':'#6f8ba3','vot-li-xi':'#cf6d49','vot-canh-buom':'#9aac84','vot-dua-hau':'#3d5f45','vot-den-ong-sao':'#988f8b','vot-bi-ngo':'#3a3b40','vot-binh-minh-ho-tay':'#8aa68a','vot-su-tu-bien':'#b3bcc0','vot-anh-kim-paris':'#a08d84','vot-world-tour':'#8ba3bf','vot-bon-mua':'#dcb387','vot-ban-do-sao':'#8d7fa0','vot-legend':'#c39d54','vot-phuong-hoang':'#8f353c','vot-thu-khoa':'#6c8299','vot-ba-muoi-ngay':'#8c5d3f','vot-trang-luoi':'#9aa3a8','vot-vo-dich':'#e9e2d4','vot-muc':'#3a3a3c'};
// Vợt có mặt vẽ riêng, đã trải theo hệ chung (scripts/tu-do/dung-mat-vot-mai.py): 512 điểm ảnh, 1.08 điểm mỗi đơn vị.
export const matVe=new Set(['vot-li-xi']);
const gearCut=[73,6,300,300];
const turn=-17*Math.PI/180; // tranh món dựng 118°, vợt trong tay 135°; giữ họa tiết đứng
const at=(list,angle)=>{const n=list.length,t=((angle/(2*Math.PI))%1+1)%1*n,i=Math.floor(t)%n;return list[i]+(list[(i+1)%n]-list[i])*(t-Math.floor(t))};

const ve=new Set(['minh','lan']);
export function paintPaddle(c,key,sheet,n,w=c.canvas.width){
 const net=matVe.has(n);
 const own=typeof n==='string'&&gearPaddles[n],[a,b,e,d,f,g,dark,mid]=fit[key],det=a*f-b*d,h=c.canvas.height;
 const cx=(-e*f+b*g)/det,cy=(-a*g+d*e)/det,r=250/Math.sqrt(det);
 const x0=Math.max(0,Math.floor(cx-r)),y0=Math.max(0,Math.floor(cy-r)),W=Math.min(w,Math.ceil(cx+r))-x0,H=Math.min(h,Math.ceil(cy+r))-y0;
 const src=document.createElement('canvas');src.width=src.height=net?512:256;
 const s=src.getContext('2d',{willReadFrequently:true});if(net)s.drawImage(sheet,0,0);else s.drawImage(sheet,...(own?gearCut:[n%4*256,Math.floor(n/4)*256,256,256]),0,0,256,256);
 const tex=s.getImageData(0,0,src.width,src.width).data,out=c.getImageData(x0,y0,W,H),q=out.data;
 const edge=(own||edges[n]).slice(1).match(/../g).map(v=>parseInt(v,16)),soft=Math.sqrt(det)*.8;
 // Khung vợt của Minh, Lan trong tranh gốc tối và nhiều hạt: tô màu sáng theo độ sáng từng điểm thì viền rách. Hai người này kẻ viền theo hình: nét ngoài theo mép vợt, bóng khung lấy trung bình quanh điểm.
 const goc=ve.has(key)&&new Uint8ClampedArray(q),lay=(x,y)=>x<0||y<0||x>=W||y>=H?-1:(y*W+x)*4;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4;if(!q[i+3])continue;
  const X=x+x0+.5,Y=y+y0+.5,u=a*X+b*Y+e,v=d*X+f*Y+g,R=Math.hypot(u,v);if(R>(rims[key]?256:226))continue;
  const angle=Math.atan2(v,u),out1=at(rims[key]||rim,angle);if(R>out1)continue;
  const inn=at(faces[key]||face,angle),light=(q[i]+q[i+1]+q[i+2])/3;
  let k=Math.max(0,Math.min(1.3,(light-dark)/(mid-dark)));const cover=Math.min(1,Math.max(0,(inn-R)/soft+.5));
  if(goc&&cover<1){
   let xa=9,tong=0,so=0;
   for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    const j=lay(x+dx,y+dy),cach=Math.hypot(dx,dy);if(j<0)continue;
    if(goc[j+3]<128)xa=Math.min(xa,cach-goc[i+3]/255*.5);
    else if(cach<=3){tong+=goc[j]+goc[j+1]+goc[j+2];so+=3}
   }
   const sang=Math.min(1,Math.max(0,(tong/so-dark*.7)/(mid*1.1-dark*.7))),trong=Math.max(0,1-Math.abs((R-inn)/soft-1.1)/1.1);
   k=(.7+.36*sang)*Math.min(1,Math.max(0,xa-2.1))*(1-.62*trong);
  }
  // Thu tranh món theo một tỉ lệ để nét thẳng vẫn thẳng, chỉ ép nhẹ sát mép cho không lấy nhầm viền.
  const t=angle+turn,edge0=at(print,t)-3,knee=edge0*.93,rest=edge0-knee;let m=R*(phong[key]||.365);
  if(m>knee)m=knee+rest*(1-Math.exp((knee-m)/rest));
  const L=src.width,px=net?256+u*1.08-.5:140+m*Math.cos(t)-.5,py=net?256+v*1.08-.5:90+m*Math.sin(t)-.5;
  const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,j=(iy*L+ix)*4,D=L*4;
  for(let z=0;z<3;z++){
   const pic=(tex[j+z]*(1-fx)+tex[j+4+z]*fx)*(1-fy)+(tex[j+D+z]*(1-fx)+tex[j+D+4+z]*fx)*fy;
   const ink=18+(edge[z]-18)*Math.min(1,k),frame=ink+(255-ink)*Math.max(0,k-1)*.8;
   q[i+z]=pic*cover+frame*(1-cover);
  }
 }
 c.putImageData(out,x0,y0);
}

/* Màn báo khi game không mở được hoặc đồ họa 3D bị ngắt (Trung 25/12), thay cho đứng mãi ở "Đang tải…".
   Chạy trước mã game, viết kiểu cũ (ES5) để máy cũ cũng đọc được. Không gửi gì ra ngoài.
   PIK_BAO.hien('3d' | 'tai' | 'ngat'), PIK_BAO.an(). Trước khi vào được sảnh, lỗi tải tệp hoặc lỗi mã tự hiện màn 'tai'. */
(function(){
'use strict';
var W=window,D=document,U=navigator.userAgent,dang='',mo=false;
function cach(k){
 if(k==='tai')return ['Kiểm tra mạng rồi bấm Thử lại.','Vẫn lỗi thì đóng hẳn game và mở lại.'];
 if(k==='ngat')return ['Đóng bớt ứng dụng hoặc thẻ đang mở.','Bấm Mở lại game. Sao, đồ và cúp đã lưu vẫn còn, riêng trận này phải đánh lại.'];
 if(/FBAN|FBAV|Instagram|Zalo|Line\//i.test(U))return ['Đang mở trong ứng dụng khác nên thiếu đồ họa 3D.','Mở trang này bằng '+(/iPhone|iPad|iPod/.test(U)?'Safari':'Chrome')+' rồi chơi.'];
 if(/iPhone|iPad|iPod/.test(U))return ['Đóng bớt ứng dụng và thẻ đang mở, rồi bấm Thử lại.','Vẫn lỗi thì khởi động lại máy và cập nhật iOS.'];
 if(W.PIK_APP)return ['Đóng bớt ứng dụng đang mở, rồi bấm Thử lại.','Vẫn lỗi thì mở CH Play, cập nhật Android System WebView và Chrome, rồi khởi động lại máy.'];
 if(/Android/.test(U))return ['Đóng bớt thẻ và ứng dụng đang mở, rồi bấm Thử lại.','Vẫn lỗi thì cập nhật Chrome và khởi động lại máy.'];
 return ['Trong cài đặt trình duyệt, mục Hệ thống, bật tăng tốc đồ họa (tăng tốc phần cứng), rồi mở lại trình duyệt.','Vẫn lỗi thì cập nhật trình duyệt và trình điều khiển card màn hình, hoặc chơi trên điện thoại.'];
}
var CHU={'3d':['Chưa bật được đồ họa 3D','PIK! cần đồ họa 3D để vẽ sân và nhân vật, nhưng máy chưa cho phép.','Thử lại'],
 tai:['Chưa tải xong game','Có tệp của game chưa tải được.','Thử lại'],
 ngat:['Đồ họa 3D vừa bị ngắt','Máy vừa thu hồi đồ họa 3D, thường do thiếu bộ nhớ.','Mở lại game']};
function el(t,c,x){var e=D.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}
function an(){var e=D.getElementById('baoLoi');if(e)e.parentNode.removeChild(e);dang=''}
function chep(b){
 var t=W.PIK_LOI?PIK_LOI.chu():U,xong=function(ok){b.textContent=ok?'Đã chép':'Không chép được'};
 try{navigator.clipboard.writeText(t).then(function(){xong(true)},function(){xong(false)})}catch(_){xong(false)}
}
function hien(k){
 if(!CHU[k]||dang===k||dang==='3d')return;
 if(!D.body){D.addEventListener('DOMContentLoaded',function(){hien(k)});return}
 an();dang=k;
 var c=CHU[k],n=el('div','bao-loi'),h=el('div','bao-hop'),l=el('ol'),s=cach(k),i,a=el('button','bao-chinh',c[2]),b=el('button','bao-phu','Chép thông tin lỗi');
 n.id='baoLoi';n.setAttribute('role','alertdialog');n.setAttribute('aria-modal','true');n.setAttribute('aria-labelledby','baoTen');
 var t=el('h1','',c[0]);t.id='baoTen';h.appendChild(t);h.appendChild(el('p','',c[1]));
 for(i=0;i<s.length;i++)l.appendChild(el('li','',s[i]));
 h.appendChild(l);a.onclick=function(){location.reload()};b.onclick=function(){chep(b)};a.type=b.type='button';
 h.appendChild(a);h.appendChild(b);n.appendChild(h);D.body.appendChild(n);try{a.focus({preventScroll:true})}catch(_){}
}
function xong(){mo=true;if(dang==='tai')an()}
W.PIK_BAO={hien:hien,an:an,xong:xong,dang:function(){return dang}};
// Chưa gọi xong() nghĩa là game chưa mở được: mô-đun tải thiếu hoặc mã dừng giữa chừng thì báo, không để đứng im.
// Chờ 1,5 giây vì lỗi có thể đến từ tiện ích của trình duyệt mà game vẫn mở được.
// Máy quá cũ (PIK_MAY_CU) đã có lời báo riêng ở index.html.
W.addEventListener('error',function(e){
 var t=e.target,tep=t&&t!==W&&t.tagName;
 if(W.PIK_MAY_CU||(tep&&!(tep==='SCRIPT'&&t.type==='module')))return;
 setTimeout(function(){if(!mo)hien('tai')},1500);
},true);
})();

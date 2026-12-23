# BẢN CŨ, chỉ để tham khảo: không ghi được vào site/ nữa (khoa_ban_cu.py). Sửa game thì sửa thẳng site/index.html.
# Chèn/thay khối tài khoản (p_tai_khoan.js) vào site/index.html, ngay trước vòng lặp vẽ, và đoạn script nhỏ đầu trang
# bắt link đăng nhập (#access_token=...) trước khi game đọc dấu #.
# Chạy: cd src && python3 chen_tai_khoan.py ../site/index.html   (chạy lại được, chỉ thay đúng 2 khối này)
import sys
p=sys.argv[1]
from khoa_ban_cu import chan;chan(p)
s=open(p,encoding='utf-8').read();js=open('p_tai_khoan.js',encoding='utf-8').read().rstrip('\n')
def put(s,A,B,body,anchor,after=False):
    blk=A+body+B
    if A in s:
        i=s.index(A);j=s.index(B)+len(B);return s[:i]+blk+s[j:]
    assert s.count(anchor)==1,anchor;i=s.index(anchor)+(len(anchor) if after else 0);return s[:i]+blk+s[i:]
EARLY=("<script>/* Tài khoản: link Google / thư xác nhận / đặt lại mật khẩu trả về #access_token=... hoặc #error=...;"
 " cất vào sessionStorage rồi xóa khỏi địa chỉ để game không đọc nhầm dấu # */\n"
 "(function(){var h=location.hash.slice(1),q=location.search.slice(1),x=/(^|&)(access_token|error_description|error_code)=/;"
 "var pre='',k=h.indexOf('#');if(k>=0){pre='#'+h.slice(0,k);h=h.slice(k+1)}"
 "var cb=x.test(h)?h:x.test(q)?q:'';if(!cb)return;try{sessionStorage.setItem('pik_auth_cb',cb)}catch(e){}"
 "var back=pre;try{back=sessionStorage.getItem('pik_auth_back')||pre;sessionStorage.removeItem('pik_auth_back')}catch(e){}"
 "history.replaceState(null,'',location.pathname+back)})();</script>\n")
s=put(s,'<!-- ===TÀI KHOẢN ĐẦU TRANG=== -->\n','<!-- ===TÀI KHOẢN ĐẦU TRANG HẾT=== -->\n',EARLY,'<script type="importmap">')
s=put(s,'// ===TÀI KHOẢN BẮT ĐẦU===\n','// ===TÀI KHOẢN HẾT===\n',js+'\n',"if(!HASH.startsWith('#test')){(function frame")
open(p,'w',encoding='utf-8').write(s);print('ok')

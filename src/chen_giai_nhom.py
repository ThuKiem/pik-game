# BẢN CŨ, chỉ để tham khảo: không ghi được vào site/ nữa (khoa_ban_cu.py). Sửa game thì sửa thẳng site/index.html.
# Chèn/thay khối giải nhóm (p_giai_nhom.js) vào site/index.html, ngay trước vòng lặp vẽ.
# Chạy: cd src && python3 chen_giai_nhom.py ../site/index.html   (chạy lại được, chỉ thay đúng khối này)
import sys,re
p=sys.argv[1]
from khoa_ban_cu import chan;chan(p)
s=open(p,encoding='utf-8').read();js=open('p_giai_nhom.js',encoding='utf-8').read().rstrip('\n')
A='// ===GIẢI NHÓM BẮT ĐẦU===\n';B='// ===GIẢI NHÓM HẾT===\n'
blk=A+js+'\n'+B
if A in s:
    i=s.index(A);j=s.index(B)+len(B);s=s[:i]+blk+s[j:]
else:
    k="if(!HASH.startsWith('#test')){(function frame"
    assert s.count(k)==1;i=s.index(k);s=s[:i]+blk+s[i:]
open(p,'w',encoding='utf-8').write(s);print('ok')

# BẢN CŨ, chỉ để tham khảo: không ghi được vào site/ nữa (khoa_ban_cu.py). Sửa game thì sửa thẳng site/index.html.
# Thay khối đợt 2 (p_dot2.js) trong site/index.html bằng bản mới, giữ nguyên các sửa khác trên main.
# Cách dùng: python3 thay_dot2.py ../site/index.html p_dot2.js p_dot3.js (đợt 3 nối tiếp ngay sau đợt 2)
import sys
p=sys.argv[1]
from khoa_ban_cu import chan;chan(p)
ds=sys.argv[2:];s=open(p).read()
a=s.index("\n// ================= ĐỢT 2 · BƯỚC 6");k="\nif(!HASH.startsWith('#test')){(function frame"
assert s.count(k)==1;b=s.index(k)
s=s[:a]+"\n"+"\n".join(open(d).read().strip('\n') for d in ds)+s[b:]
open(p,'w').write(s);print('ok')

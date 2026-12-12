# Thay khối đợt 2 (p_dot2.js) trong site/index.html bằng bản mới, giữ nguyên các sửa khác trên main.
# Cách dùng: python3 thay_dot2.py ../site/index.html p_dot2.js
import sys
p,d=sys.argv[1:3];s=open(p).read()
a=s.index("\n// ================= ĐỢT 2 · BƯỚC 6");k="\nif(!HASH.startsWith('#test')){(function frame"
assert s.count(k)==1;b=s.index(k)
s=s[:a]+"\n"+open(d).read().rstrip('\n')+s[b:]
open(p,'w').write(s);print('ok')

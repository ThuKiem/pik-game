import sys
from PIL import Image
out,*t=sys.argv[1:];im=Image.new('RGB',(2720,1530))
for i,f in enumerate(t): im.paste(Image.open(f).convert('RGB'),(i%2*1360,i//2*765))
im.save(out);print(out,im.size)

import sys
from PIL import Image
o,c,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);fs=sys.argv[5:]
s=Image.new('RGB',(c*w,-(-len(fs)//c)*h))
for i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((w,h)),(i%c*w,i//c*h))
s.save(o,quality=86)

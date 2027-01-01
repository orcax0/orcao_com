from PIL import Image,ImageDraw
S=2048;k=S/200;G=(245,186,46,255)
im=Image.new("RGBA",(S,S),(5,11,22,255));d=ImageDraw.Draw(im)
b=[28*k,28*k,172*k,172*k]
d.ellipse(b,outline=(245,186,46,70),width=int(17*k))
d.arc(b,357,329,fill=G,width=int(17*k))
p=[(x*k,y*k) for x,y in [(52,138),(78,116),(96,126),(140,72)]]
d.line(p,fill=G,width=int(9*k),joint="curve")
a=[(x*k,y*k) for x,y in [(118,66),(143,64),(141,89)]]
d.line(a,fill=G,width=int(9*k),joint="curve")
for x,y,w,h in [(72,128,8,18),(94,120,8,22),(116,110,8,26)]:
 d.rounded_rectangle([x*k,y*k,(x+w)*k,(y+h)*k],radius=2*k,fill=G)
for x,y1,y2 in [(76,122,152),(98,114,148),(120,104,142)]:
 d.line([(x*k,y1*k),(x*k,y2*k)],fill=G,width=int(3*k))
im.resize((512,512)).save("orcaxo-icon.png")
print("icon done")

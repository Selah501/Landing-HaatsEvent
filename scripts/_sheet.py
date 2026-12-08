from PIL import Image
d=r"c:\dev\전단지이벤트\landing\public\images\catalog\himpel\himpel_page_%d.jpg"
pages=list(range(26,38))+list(range(38,50))
W,H=330,470
sheet=Image.new("RGB",(W*6,H*4),"white")
from PIL import ImageDraw
for i,p in enumerate(pages):
    try: im=Image.open(d%p).convert("RGB").resize((W,H))
    except Exception as e: continue
    sheet.paste(im,((i%6)*W,(i//6)*H)); ImageDraw.Draw(sheet).text(((i%6)*W+5,(i//6)*H+5),str(p),fill="red")
sheet.save(r"C:\Users\user\.gemini\antigravity\brain\862b4580-ff71-4e8a-a9f5-f4be60705056\scratch\himpel_sheet.jpg",quality=70)

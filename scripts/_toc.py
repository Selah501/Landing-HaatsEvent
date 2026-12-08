from PIL import Image
im=Image.open(r"c:\dev\전단지이벤트\landing\public\images\catalog\himpel\himpel_page_30.jpg").convert("RGB")
print(im.size)
w,h=im.size
im.crop((0,int(h*0.05),w,int(h*0.75))).resize((int(w*0.9),int(h*0.7*0.9))).save(r"C:\Users\user\.gemini\antigravity\brain\862b4580-ff71-4e8a-a9f5-f4be60705056\scratch\toc.jpg",quality=75)

import json,re,urllib.request,html
C={"egypt":"eg","libya":"ly","sudan":"sd","yemen":"ye","iraq":"iq","algeria":"dz","syria":"sy"}
ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split()
MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split()
LAB={"parallel":"السوق الموازي","official":"السعر الرسمي","cash":"النقدي","cheque":"الصكوك","banks":"البنوك","aden":"أسعار عدن","sanaa":"أسعار صنعاء","metals":"الذهب والفضة","competitive":"أسعار العملات والذهب"}
LAB.update({"baghdad":"بغداد","baghdad_sayrafat":"بغداد الصيرفات","basra":"البصرة","erbil":"أربيل","sulaymaniyah":"السليمانية","duhok":"دهوك","mosul":"الموصل","kirkuk":"كركوك","najaf":"النجف","karbala":"كربلاء"})
def num(v):
 try: return f"{float(v):,.4f}".rstrip("0").rstrip(".")
 except: return ""
def cards(rates,cls,cur):
 L,G=chr(60),chr(62);out=[]
 ms=sorted(set(x.get("market","") for x in rates),key=lambda m:MORD.index(m) if m in MORD else 99)
 for m in ms:
  items=sorted([x for x in rates if x.get("market","")==m],key=lambda x:ORD.index(x["asset_code"]) if x["asset_code"] in ORD else 99)
  if len(ms)>1: out.append(f"{L}h2 style=grid-column:1/-1{G}{LAB.get(m,m)}{L}/h2{G}")
  for x in items:
   name=html.escape(x.get("name") or x["asset_code"]);code=html.escape(x["asset_code"])
   b,s,p=num(x.get("buy")),num(x.get("sell")),num(x.get("price"))
   pr=(f"شراء {b} · بيع {s}" if b and s else f"السعر {p}")+" "+cur
   out.append(f"{L}article class={cls}{G}{L}h3{G}{name}{L}/h3{G}{L}p{G}{code}{L}/p{G}{L}p{G}{L}b{G}{pr}{L}/b{G}{L}/p{G}{L}/article{G}")
 return "".join(out)
for folder,code in C.items():
 d=json.load(urllib.request.urlopen(f"https://api.orcaxo.com/api/rates/{code}/"))
 f=folder+"/index.html";s=open(f).read()
 cls="rate-card" if "rates-list" in s else "card"
 snap="<!--SNAP-->"+cards(d["rates"],cls,d.get("currency",""))+"<!--/SNAP-->"
 s=re.sub(r"<!--SNAP-->.*?<!--/SNAP-->",snap,s,flags=re.S)
 open(f,"w").write(s);print(folder,"ok",len(d["rates"]))
names={"egypt":"مصر","libya":"ليبيا","sudan":"السودان","yemen":"اليمن","iraq":"العراق","algeria":"الجزائر","syria":"سوريا"}
items=[]
for folder,code in C.items():
 d=json.load(urllib.request.urlopen(f"https://api.orcaxo.com/api/rates/{code}/"))
 rs=sorted(d["rates"],key=lambda r:MORD.index(r["market"]) if r["market"] in MORD else 99)
 def pick(a):
  x=next((r for r in rs if r["asset_code"]==a),None)
  return num(x.get("sell") or x.get("price")) if x else ""
 parts=[]
 for label,a in [("الدولار","USD"),("اليورو","EUR"),("الريال السعودي","SAR"),("ذهب عيار 21","GOLD21"),("ذهب عيار 18","GOLD18")]:
  v=pick(a)
  if v and not (a=="GOLD18" and pick("GOLD21")): parts.append(label+" <b>"+v+"</b>")
 items.append(f"<li><a href=/{folder}/>أسعار العملات والذهب في {names[folder]}</a>: "+" · ".join(parts)+" "+d.get("currency","")+"</li>")
sec="<!--SNAP-HOME--><section class=section><h2>أهم أسعار العملات والذهب الآن</h2><ul>"+"".join(items)+"</ul></section><!--/SNAP-HOME-->"
s=open("index.html").read()
s=re.sub(r"<!--SNAP-HOME-->.*?<!--/SNAP-HOME-->",sec,s,flags=re.S)
open("index.html","w").write(s);print("home ok",len(items))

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
def src_ikhtarly():
 req=urllib.request.Request("https://ikhtarly.com/offers?c=EG",headers={"User-Agent":"Mozilla"})
 h=urllib.request.urlopen(req,timeout=20).read().decode("utf8","ignore")
 date=(re.search(r"آخر تحديث من مواقع المتاجر: ([^·<]+)",h) or [None,""])[1].strip()
 t=re.sub(r"<[^>]+>"," ",h)
 return date,{n.strip():{"price":float(pr),"unit":un,"store":st.strip()} for n,st,pr,un in re.findall(r"(\S+(?: \S+)?)\s+الأرخص: ([^·]+)· ([\d.]+) ج\.م / (\S+)",t)}
def src_server():
 d=json.load(urllib.request.urlopen("https://api.orcaxo.com/api/goods/eg/",timeout=15))
 return d.get("date",""),{x["name"]:{"price":float(x["price"]),"unit":x.get("unit","كجم"),"store":x.get("store","")} for x in d.get("items",[])}
def src_obour():
 req=urllib.request.Request("http://www.oboormarket.org.eg/Prices_ar.aspx",headers={"User-Agent":"Mozilla"})
 h=urllib.request.urlopen(req,timeout=25).read().decode("utf8","ignore")
 date=(re.search(r"تاريخ اليوم : ([^<]+)",h) or [None,""])[1].strip()
 items=[];cat="veg"
 for un,n,lo,hi in re.findall(r"class=.status.>([^<]+)</span>.*?<h5[^>]*>([^<]+)</h5>.*?من سعر : <strong>\s*([\d.]+)</strong> الى سعر : <strong>\s*([\d.]+)</strong>",h,re.S):
  n=n.strip()
  if n.startswith("برتقال بلد"): cat="fruit"
  if n.startswith("بلط"): cat="fish"
  items.append({"name":n,"unit":un.strip(),"lo":float(lo),"hi":float(hi),"cat":cat})
 return date,items
SOURCES=[src_ikhtarly,src_server]
GROUPS=[("food","أسعار المواد الغذائية الأساسية في مصر","أرز|مصري سكر زيت|طعام مكرونة شعرية عدس فول|مدمس|معلب=مدمس|معلب صلصة|طماطم شاي|ناعم سمن|نباتي دقيق|أبيض بيض جبنة|بيضاء جبنة|رومي لبن|كامل|الدسم=كامل|الدسم".split()),
("meat","أسعار اللحوم والدواجن والأسماك في مصر","فرخة|كاملة صدور|فراخ لحم|مفروم".split())]
KW={"food":["سعر السكر اليوم","سعر الأرز اليوم","سعر زيت الطعام","سعر المكرونة","سعر العدس","سعر الدقيق","سعر الشاي","سعر البيض اليوم","سعر الجبنة الرومي","سعر اللبن"],
"meat":["سعر اللحم المفروم اليوم","سعر الفراخ اليوم","سعر صدور الفراخ","أسعار الأسماك اليوم","سعر البلطي اليوم","سعر الجمبري اليوم","سعر البوري","أسعار السمك في سوق العبور"],
"veg":["أسعار الخضار اليوم","سعر الطماطم اليوم","سعر البطاطس اليوم","سعر البصل اليوم","سعر الثوم","سعر الخيار","أسعار الفاكهة اليوم","سعر البرتقال","سعر الموز","أسعار سوق العبور اليوم"]}
def kw_html(gid):
 return "<h3>عمليات بحث شائعة</h3><ul>"+"".join(f"<li>{k}</li>" for k in KW.get(gid,[]))+"</ul>"
try:
 merged={};date=""
 for src in SOURCES:
  try:
   d,items=src();date=date or d
   for n,x in items.items():
    if n not in merged or x["price"]<merged[n]["price"]: merged[n]=x
  except Exception as e: print("source fail",src.__name__,e)
 try:
  ob_date,ob=src_obour()
 except Exception as e:
  print("source fail src_obour",e);ob_date,ob="",[]
 def ob_cards(cat):
  return "".join(f"<article class=card><h3>{x['name']}</h3><p>جملة سوق العبور</p><p><b>{num(x['lo'])} - {num(x['hi'])} جنيه / {x['unit']}</b></p></article>" for x in ob if x["cat"]==cat)
 out=[]
 for gid,title,keys in GROUPS:
  cards_g=[]
  for k in keys:
   disp,_,key=k.partition("=");disp=disp.replace("|"," ");key=(key or disp).replace("|"," ")
   x=merged.get(key)
   if x: cards_g.append(f"<article class=card><h3>{disp}</h3><p>أرخص سعر: {x['store']}</p><p><b>{num(x['price'])} جنيه / {x['unit']}</b></p></article>")
  extra=""
  if gid=="meat" and ob_cards("fish"): extra=f"<h2>أسعار الأسماك والجمبري جملة سوق العبور</h2><p class=note>سعر الجملة من وإلى · تاريخ السوق: {ob_date}</p><div class=grid>"+ob_cards("fish")+"</div>"
  if cards_g or extra: out.append(f"<section class=\"seo goods\" id=\"goods-{gid}\" hidden><h2>{title}</h2><p class=note>أرخص سعر في المتاجر الكبرى · آخر تحديث من مواقع المتاجر: {date}</p><div class=grid>"+"".join(cards_g)+"</div>"+extra+kw_html(gid)+"</section>")
 if ob_cards("veg"):
  out.append(f"<section class=\"seo goods\" id=\"goods-veg\" hidden><h2>أسعار الخضار والفاكهة جملة سوق العبور</h2><p class=note>سعر الجملة من وإلى حسب المزاد الصباحي · تاريخ السوق: {ob_date}</p><div class=grid>"+ob_cards("veg")+"</div><h2>أسعار الفاكهة جملة سوق العبور</h2><div class=grid>"+ob_cards("fruit")+"</div>"+kw_html("veg")+"</section>")
 if out:
  s=open("egypt/index.html").read()
  s=re.sub(r"<!--GOODS-->.*?<!--/GOODS-->","<!--GOODS-->"+"".join(out)+"<!--/GOODS-->",s,flags=re.S)
  open("egypt/index.html","w").write(s);print("goods ok",len(out),len(merged))
except Exception as e:
 print("goods fail",e)

import json,re,urllib.request,html
C={"egypt":"eg","libya":"ly","sudan":"sd","yemen":"ye","iraq":"iq","algeria":"dz","syria":"sy"}
def num(v):
 try: return f"{float(v):,.4f}".rstrip("0").rstrip(".")
 except: return ""
def cards(rates,cls,cur):
 out=[]
 for x in rates[:30]:
  name=html.escape(x.get("name") or x.get("asset_code") or "")
  code=html.escape(x.get("asset_code") or "")
  b,s,p=num(x.get("buy")),num(x.get("sell")),num(x.get("price"))
  pr=(f"شراء {b} · بيع {s}" if b and s else f"السعر {p}")+" "+cur
  out.append(f"<article class=\"{cls}\"><h3>{name}</h3><p>{code}</p><p><b>{pr}</b></p></article>")
 return "".join(out)
for folder,code in C.items():
 d=json.load(urllib.request.urlopen(f"https://api.orcaxo.com/api/rates/{code}/"))
 f=folder+"/index.html";s=open(f).read()
 cls="rate-card" if "rates-list" in s else "card"
 snap="<!--SNAP-->"+cards(d["rates"],cls,d.get("currency",""))+"<!--/SNAP-->"
 if "<!--SNAP-->" in s:
  s=re.sub(r"<!--SNAP-->.*?<!--/SNAP-->",snap,s,flags=re.S)
 else:
  s=re.sub(r"<p class=\"(empty|state-message)\">[^<]*تحميل[^<]*</p>",snap,s,count=1)
  s=re.sub(r"<noscript><p class=\"state-message\">.*?</p></noscript>","",s,flags=re.S)
 open(f,"w").write(s);print(folder,"ok",len(d["rates"]))
names={"egypt":"مصر","libya":"ليبيا","sudan":"السودان","yemen":"اليمن","iraq":"العراق","algeria":"الجزائر","syria":"سوريا"}
items=[]
for folder,code in C.items():
 d=json.load(urllib.request.urlopen(f"https://api.orcaxo.com/api/rates/{code}/"))
 def pick(a):
  x=next((r for r in d["rates"] if r.get("asset_code")==a),None)
  return num(x.get("sell") or x.get("price")) if x else ""
 parts=[]
 for label,a in [("الدولار","USD"),("اليورو","EUR"),("الريال السعودي","SAR"),("ذهب عيار 21","GOLD21"),("ذهب عيار 18","GOLD18")]:
  v=pick(a)
  if v and not (a=="GOLD18" and pick("GOLD21")): parts.append(label+" <b>"+v+"</b>")
 items.append(f"<li><a href=\"/{folder}/\">أسعار العملات والذهب في {names[folder]}</a>: "+" · ".join(parts)+" "+d.get("currency","")+"</li>")
sec="<!--SNAP-HOME--><section class=\"section\"><h2>أهم أسعار العملات والذهب الآن</h2><ul>"+"".join(items)+"</ul></section><!--/SNAP-HOME-->"
s=open("index.html").read()
s=re.sub(r"<!--SNAP-HOME-->.*?<!--/SNAP-HOME-->",sec,s,flags=re.S) if "SNAP-HOME" in s else s.replace("<section id=\"features\"",sec+"<section id=\"features\"",1)
open("index.html","w").write(s);print("home ok",len(items))

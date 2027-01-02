const ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split(" "),MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split(" ");
const LAB={parallel:"السوق الموازي",official:"السعر الرسمي",metals:"الذهب والفضة",competitive:"أسعار العملات والذهب",cash:"النقدي",cheque:"الصكوك",banks:"البنوك",aden:"أسعار عدن",sanaa:"أسعار صنعاء"};
function cmpRate(a,b){const ma=MORD.indexOf(a.market),mb=MORD.indexOf(b.market);if(ma!==mb)return (ma<0?99:ma)-(mb<0?99:mb);const ia=ORD.indexOf(a.symbol||a.asset_code||""),ib=ORD.indexOf(b.symbol||b.asset_code||"");return (ia<0?99:ia)-(ib<0?99:ib);}
const API_URL = "https://api.orcaxo.com/api/rates/eg/";
const COUNTRY = "egypt";
const CURRENCY = "EGP";
const CACHE_KEY = "orcaxo-egypt-v1";
let rates=[], crypto=[], active="currency", deferredPrompt=null, lastFetch=0, cached=false;
const $=id=>document.getElementById(id), n=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))?Number(v):NaN;
const fmt=v=>Number.isFinite(n(v))?new Intl.NumberFormat("en-US",{maximumFractionDigits:4}).format(n(v)):"—";
function normalize(x){return {...x,symbol:String(x.asset_code||x.symbol||"").toUpperCase(),kind:String(x.kind||"").toLowerCase(),market:String(x.market||"").toLowerCase(),price:n(x.price),buy:n(x.buy),sell:n(x.sell),unit:x.unit||""};}
function usdRate(){const x=rates.find(x=>x.symbol==="USD"&&x.kind==="currency");return x?(n(x.sell)||n(x.price)||n(x.buy)):NaN;}
function rows0(){let all=rates.concat(crypto);if(active==="all")return all;if(active==="crypto")return crypto;if(active==="metal")return rates.filter(x=>x.kind==="metal");return rates.filter(x=>x.kind==="currency");}
function card(x){const el=document.createElement("article");el.className="card";const h=document.createElement("h3");h.textContent=(x.kind==="crypto"?"₿ ":x.kind==="metal"?"🥇 ":"💱 ")+(x.name||x.symbol);const sub=document.createElement("div");sub.className="code";sub.textContent=[x.symbol,x.market,x.unit].filter(Boolean).join(" · ");const prices=document.createElement("div");prices.className="prices";const add=(label,value)=>{const p=document.createElement("div");p.className="price";const s=document.createElement("small");s.textContent=label;const b=document.createElement("b");b.textContent=value;p.append(s,b);prices.append(p);};if(x.kind==="crypto"){add("بالدولار الأمريكي",fmt(x.price_usd||x.price)+" $");const local=n(x.price_usd||x.price)*usdRate();add("بالعملة المحلية",Number.isFinite(local)?fmt(local)+" "+CURRENCY:"بانتظار سعر الدولار");}else if(Number.isFinite(x.buy)||Number.isFinite(x.sell)){if(Number.isFinite(x.buy))add("شراء",fmt(x.buy)+" "+CURRENCY);if(Number.isFinite(x.sell))add("بيع",fmt(x.sell)+" "+CURRENCY);}else add("السعر",fmt(x.price)+" "+(x.unit||CURRENCY));const note=document.createElement("p");note.className="note";note.textContent=x.is_derived?"سعر محسوب أو مرجعي حسب بيانات المصدر":"حسب البيانات المتاحة من مصدر الأسعار";el.append(h,sub,prices,note);return el;}
function render(){const root=$("rates");root.replaceChildren();const q=$("search").value.trim().toLowerCase();const data=rows().filter(x=>(x.name+" "+x.symbol+" "+x.market).toLowerCase().includes(q));if(!data.length){const p=document.createElement("p");p.className="empty";p.textContent="لا توجد بيانات متاحة في هذا القسم حالياً.";root.append(p);}else data.forEach((x,i)=>{if(x.kind!=="crypto"&&new Set(data.map(y=>y.market)).size>1&&(i===0||data[i-1].market!==x.market)){const h=document.createElement("h2");h.textContent=LAB[x.market]||x.market;h.style.gridColumn="1/-1";root.append(h);}root.append(card(x));if(i===4){const ad=document.createElement("div");ad.className="ad-banner mid-ad";ad.textContent="مساحة إعلانية";root.append(ad);}});fillCalc();}
function fillCalc(){const s=$("calcRate"), old=s.value;s.replaceChildren();rates.filter(x=>x.kind==="currency"||x.kind==="metal").forEach((x,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=(x.name||x.symbol)+" — "+(x.market||"");s.append(o);});if([...s.options].some(o=>o.value===old))s.value=old;calculate("local");}
function selected(){const i=Number($("calcRate").value);return rates.filter(x=>x.kind==="currency"||x.kind==="metal")[i];}
function calculate(from){const x=selected();if(!x)return;const rate=n(x.sell)||n(x.price)||n(x.buy);if(!(rate>0))return;const local=$("localAmount"),foreign=$("foreignAmount");if(from==="local")foreign.value=fmtNumber(n(local.value)/rate);else local.value=fmtNumber(n(foreign.value)*rate);$("calcNote").textContent="سعر الوحدة: "+fmt(rate)+" "+CURRENCY+" · التحويل في الاتجاهين";}
function fmtNumber(v){return Number.isFinite(v)?String(Number(v.toFixed(8))):"";}
function save(){try{localStorage.setItem(CACHE_KEY,JSON.stringify({rates,at:Date.now()}));}catch(e){}}
function restore(){try{const x=JSON.parse(localStorage.getItem(CACHE_KEY)||"null");if(x&&Array.isArray(x.rates)&&x.rates.length){rates=x.rates;lastFetch=x.at||0;cached=true;render();label();return true;}}catch(e){}return false;}
function label(){const age=lastFetch?Math.max(0,Math.floor((Date.now()-lastFetch)/60000)):null;$("lastUpdate").textContent=lastFetch?(cached?"الاتصال متعذر · آخر جلب ناجح منذ ":"آخر جلب ناجح منذ ")+(age<1?"أقل من دقيقة":age+" دقيقة") : "لم يتم جلب الأسعار بعد";}
async function load(){try{const r=await fetch(API_URL,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(!data||!Array.isArray(data.rates))throw Error("صيغة API غير متوقعة");rates=data.rates.map(normalize);render();label();try{if(window.essaleCrypto?.merge){const merged=await window.essaleCrypto.merge(rates);crypto=merged.filter(x=>x.kind==="crypto");render();}}catch(e){console.warn(e)}lastFetch=Date.now();cached=false;save();render();label();}catch(e){console.warn("تعذر تحديث الأسعار",e);if(!rates.length)restore();label();}}
$("search").addEventListener("input",render);$("refresh").addEventListener("click",load);$("calcRate").addEventListener("change",()=>calculate("local"));$("localAmount").addEventListener("input",()=>calculate("local"));$("foreignAmount").addEventListener("input",()=>calculate("foreign"));document.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.kind;document.querySelectorAll("[data-kind]").forEach(x=>x.classList.toggle("active",x===b));render();}));
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("installBtn").hidden=false;});$("installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("installBtn").hidden=true;});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));restore();load();setInterval(load,60000);setInterval(label,15000);

async function loadNews() {
  try {
    const r = await fetch("https://api.orcaxo.com/api/news/eg/", {cache:"no-store"});
    const data = await r.json();
    const list = document.getElementById("news-list");
    if (!list) return;
    const ad = '<li class="ad-slot">مساحة إعلانية (300×250)</li>';
    let html = ad;
    data.news.forEach((n,i) => {
      html += `<li><a href="${n.url}" target="_blank" rel="noopener">${n.title}</a> <small>${n.source||""}</small></li>`;
      if ((i+1)%8===0) html += ad;
    });
    list.innerHTML = html + ad;
  } catch(e) { console.warn("news",e); }
}
loadNews();
document.querySelectorAll("[data-kind]").forEach(button => {
  button.addEventListener("click", () => {
    const k = button.dataset.kind;
    document.getElementById("news-section").hidden = k !== "news";
    document.querySelectorAll(".goods").forEach(el => el.hidden = el.id !== "goods-" + k);
    document.querySelectorAll(".seo:not(.goods)").forEach(el => el.hidden = ["news","food","meat","veg"].includes(k));
    document.querySelectorAll("#rates,.tools,.calc").forEach(el => el.hidden = ["news","food","meat","veg"].includes(k));
  });
});

(function(){
  const b=document.createElement("button");
  b.className="share-btn"; b.textContent="🔗 شارك";
  b.onclick=async()=>{
    const data={title:document.title,text:document.title,url:location.href};
    if(navigator.share){ try{ await navigator.share(data); }catch(e){} }
    else{ await navigator.clipboard.writeText(location.href); b.textContent="✅ اتنسخ الرابط"; setTimeout(()=>b.textContent="🔗 شارك",2000); }
  };
  document.body.append(b);
})();

function rows(){return rows0().slice().sort(cmpRate);}

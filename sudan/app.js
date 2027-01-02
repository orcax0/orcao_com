const ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split(" "),MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split(" ");
const LAB={parallel:"السوق الموازي",official:"السعر الرسمي",metals:"الذهب والفضة",competitive:"أسعار العملات والذهب",cash:"النقدي",cheque:"الصكوك",banks:"البنوك",aden:"أسعار عدن",sanaa:"أسعار صنعاء"};
function cmpRate(a,b){const ma=MORD.indexOf(a.market),mb=MORD.indexOf(b.market);if(ma!==mb)return (ma<0?99:ma)-(mb<0?99:mb);const ia=ORD.indexOf(a.symbol||a.asset_code||""),ib=ORD.indexOf(b.symbol||b.asset_code||"");return (ia<0?99:ia)-(ib<0?99:ib);}
const API_URL="https://api.orcaxo.com/api/rates/sd/";
let allRates=[],cryptoRates=[],activeTab='official',deferredPrompt=null,calculatorSource='sdg',cryptoMarket='parallel',apiFetchedAt=null,apiIsStale=false,cryptoSource='';
const API_CACHE_KEY='sudan-rates-api-cache-v2';
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:4}),num=x=>Number.isFinite(Number(x))?Number(x):NaN,fmtSmall=new Intl.NumberFormat('en-US',{maximumSignificantDigits:4}),price=x=>{const n=num(x);if(!Number.isFinite(n))return'—';return n!==0&&Math.abs(n)<0.01?fmtSmall.format(n):fmt.format(n)};
const names={USD:'الدولار الأمريكي',EUR:'اليورو',GBP:'الجنيه الإسترليني',SAR:'الريال السعودي',AED:'الدرهم الإماراتي',EGP:'الجنيه المصري',LYD:'الدينار الليبي',TRY:'الليرة التركية',KWD:'الدينار الكويتي',QAR:'الريال القطري',OMR:'الريال العماني',JOD:'الدينار الأردني',BHD:'الدينار البحريني',CHF:'الفرنك السويسري',JPY:'الين الياباني',GOLD21:'الذهب عيار 21',XAG:'الفضة'};
const icons={USD:'$',EUR:'€',GBP:'£',SAR:'ر.س',AED:'د.إ',EGP:'E£',LYD:'د.ل',TRY:'₺',KWD:'د.ك',QAR:'ر.ق',OMR:'ر.ع',JOD:'د.أ',BHD:'د.ب',CHF:'Fr',JPY:'¥',GOLD21:'🥇',XAG:'🥈',BTC:'₿',ETH:'Ξ',USDT:'₮',BNB:'◆',SOL:'◎',XRP:'✕'};
function normalize(x){return {...x,symbol:String(x.asset_code||x.symbol||'').toUpperCase(),name:x.name||names[x.asset_code]||x.asset_code,kind:String(x.kind||'').toLowerCase(),market:String(x.market||x.type||'').toLowerCase(),price:num(x.price),buy:num(x.buy),sell:num(x.sell),unit:x.unit||'وحدة'}}
function usdRow(market){if(market==='official')market='banks';return allRates.find(x=>x.symbol==='USD'&&x.market===market&&x.kind==='currency')}
function usdRate(market,side='sell'){const x=usdRow(market);return x?num(x[side])||num(x.price):NaN}
function list0(){if(activeTab==='official')return allRates.filter(x=>x.market==='banks'&&x.symbol==='USD'&&x.kind==='currency');if(activeTab==='parallel')return allRates.filter(x=>x.market==='parallel'&&x.kind==='currency');if(activeTab==='gold')return allRates.filter(x=>x.kind==='metal');if(activeTab==='crypto')return cryptoRates;return[]}
function icon(x){return icons[x.symbol]||(x.kind==='metal'?'🪙':x.kind==='crypto'?'₿':'💱')}
function card(x){const el=document.createElement('article');el.className='rate-card';const meta=document.createElement('div');meta.className='currency-meta';const ico=document.createElement('div');ico.className='currency-icon';ico.textContent=icon(x);const nm=document.createElement('div');nm.className='currency-name';const h=document.createElement('h3');h.textContent=x.name;const sub=document.createElement('span');sub.textContent=x.symbol+(x.unit?' · '+x.unit:'');nm.append(h,sub);meta.append(ico,nm);const prices=document.createElement('div');prices.className='prices-box';
if(x.kind==='crypto'){const usd=num(x.price_usd),rate=usdRate(cryptoMarket,'sell'),sdg=usd*rate;prices.append(priceItem('بالدولار',price(usd)+' $'),priceItem('بالجنيه السوداني',Number.isFinite(sdg)?price(sdg)+' ج.س':'—'));const d=document.createElement('p');d.className='rate-details';d.textContent='المصدر: '+(x.source||'Binance')+' · التحويل بسعر الدولار '+(cryptoMarket==='parallel'?'في السوق الموازي':'الرسمي');el.append(meta,prices,d);return el}
if(x.kind==='metal'){prices.append(priceItem('السعر',price(x.price)+' ج.س'));}else{const b=num(x.buy),s=num(x.sell);if(Number.isFinite(b))prices.append(priceItem('شراء',price(b)+' ج.س'));if(Number.isFinite(s))prices.append(priceItem('بيع',price(s)+' ج.س'));if(!Number.isFinite(b)&&!Number.isFinite(s))prices.append(priceItem('السعر',price(x.price)+' ج.س'))}
const d=document.createElement('p');d.className='rate-details';d.textContent=x.market==='banks'?'السعر الرسمي المنشور من البنك المعتمد · قد يختلف عن السوق الموازي':x.is_derived?'سعر محسوب / مرجعي':'السوق الموازي';el.append(meta,prices,d);return el}
function priceItem(label,value){const box=document.createElement('div');box.className='price-item '+(label==='بيع'?'sell':'');const l=document.createElement('label');l.textContent=label;const v=document.createElement('strong');v.textContent=value;box.append(l,v);return box}
function render(){const root=$('rates-list');root.replaceChildren();const q=$('search-input').value.trim().toLowerCase();const rows=list().filter(x=>(x.name+' '+x.symbol).toLowerCase().includes(q));if(!rows.length){const m=document.createElement('p');m.className='state-message';m.textContent=activeTab==='crypto'?'تعذر تحميل أسعار العملات الرقمية حالياً، حاول بعد قليل.':'لا توجد بيانات متاحة في هذا القسم حالياً.';root.append(m);updateCalc();return}rows.forEach((x,i)=>{root.append(card(x));if(i===Math.min(3,rows.length-1)){const ad=document.createElement('div');ad.className='ad-banner mid-ad';ad.textContent='مساحة إعلانية';root.append(ad)}});updateCalc()}
function updateSeoText(){const r=usdRate('parallel','sell');if(!Number.isFinite(r))return;const el=$('seo-usd');if(el)el.textContent=price(r)+' جنيه سوداني';document.title='سعر الدولار اليوم في السودان '+price(r)+' جنيه | دولار السودان'}
function updateLast(){
 const el=$('last-update');
 if(!el)return;
 if(!apiFetchedAt){el.textContent='جاري تحميل الأسعار...';el.classList.remove('stale-data');return}
 const when=new Date(apiFetchedAt).toLocaleString('ar-EG');
 el.textContent=apiIsStale?'تعذر الاتصال — تعرض آخر أسعار محفوظة بتاريخ: '+when:'آخر جلب ناجح من المصدر: '+when;
 el.classList.toggle('stale-data',apiIsStale);
}
function saveApiCache(){
 try{localStorage.setItem(API_CACHE_KEY,JSON.stringify({rates:allRates,fetchedAt:apiFetchedAt}))}
 catch(e){console.warn('تعذر حفظ نسخة الأسعار محلياً:',e)}
}
function restoreApiCache(){
 try{
  const raw=localStorage.getItem(API_CACHE_KEY);
  if(!raw)return false;
  const saved=JSON.parse(raw);
  if(!saved||!Array.isArray(saved.rates)||!saved.rates.length||!saved.fetchedAt)return false;
  const parsed=Date.parse(saved.fetchedAt);
  if(!Number.isFinite(parsed))return false;
  allRates=saved.rates.map(normalize).filter(x=>x.symbol&&x.kind&&x.market);
  if(!allRates.length)return false;
  apiFetchedAt=new Date(parsed).toISOString();
  apiIsStale=true;
  updateLast();
  render();
  updateSeoText();
  return true;
 }catch(e){console.warn('تعذر قراءة نسخة الأسعار المحفوظة:',e);return false}
}
async function loadApi(){
 try{
  const r=await fetch(API_URL,{cache:'no-store'});
  if(!r.ok)throw Error('HTTP '+r.status);
  const payload=await r.json();
  if(!Array.isArray(payload.rates))throw Error('Invalid rates payload');
  const fresh=payload.rates.map(normalize).filter(x=>x.symbol&&x.kind&&x.market);
  if(!fresh.length)throw Error('Empty rates payload');
  allRates=fresh;
  apiFetchedAt=new Date().toISOString();
  apiIsStale=false;
  saveApiCache();
  updateLast();
  render();
  updateSeoText();
 }catch(e){
  console.error('Sudan API failed',e);
  if(!allRates.length)restoreApiCache();
  apiIsStale=allRates.length>0;
  updateLast();
  if(!allRates.length){
   $('rates-list').replaceChildren();
   const msg=document.createElement('p');
   msg.className='state-message error';
   msg.textContent='تعذر الاتصال ببيانات السودان ولا توجد نسخة محفوظة بعد. قسم العملات الرقمية يعمل بشكل مستقل.';
   $('rates-list').append(msg);
  }else{
   render();
   updateSeoText();
  }
 }
}
function setCryptoStatus(t){const el=$('crypto-last-update');if(el)el.textContent=t}
async function loadCrypto(){try{cryptoRates=await window.sudanCrypto.get();cryptoSource=cryptoRates[0]?.source||'';setCryptoStatus(cryptoRates.length?'تحديث الكريبتو: '+new Date().toLocaleTimeString('ar-EG')+' · '+cryptoSource:'تعذر تحديث الكريبتو حالياً')}catch(e){cryptoRates=[];setCryptoStatus('تعذر تحديث الكريبتو حالياً')}if(activeTab==='crypto')render()}
function updateCalc(){const select=$('calculator-rate'),rows=list().filter(x=>x.kind!=='crypto'&&Number.isFinite(rateOf(x))&&rateOf(x)>0);const old=select.value;select.replaceChildren();rows.forEach((x,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=x.name+' ('+x.symbol+')';select.append(o)});if(old&&Number(old)<rows.length)select.value=old;if(!rows.length){const o=document.createElement('option');o.value='';o.textContent='لا توجد أسعار في هذا القسم';select.append(o)}calculate(calculatorSource)}
function rateOf(x){if(!x)return NaN;if(x.kind==='metal')return num(x.price);return num(x.sell)||num(x.price)}
function calculate(source){calculatorSource=source;const x=list().filter(x=>x.kind!=='crypto'&&Number.isFinite(rateOf(x))&&rateOf(x)>0)[Number($('calculator-rate').value)];const rate=rateOf(x),a=source==='sdg'?num($('calculator-sdg').value):num($('calculator-foreign').value);if(!x||!Number.isFinite(rate)||!Number.isFinite(a)||a<0){if(source==='sdg')$('calculator-foreign').value='';else $('calculator-sdg').value='';$('calculator-rate-note').textContent='اختر سعراً وأدخل مبلغاً صحيحاً';return}if(source==='sdg')$('calculator-foreign').value=String(a/rate);else $('calculator-sdg').value=String(a*rate);$('calculator-foreign-label').textContent=x.name+' ('+x.symbol+')';$('calculator-rate-note').textContent='سعر الوحدة: '+price(rate)+' ج.س · التحويل في الاتجاهين'}
function selectTab(btn){document.querySelectorAll('.tab-btn').forEach(x=>x.classList.toggle('active',x===btn));activeTab=btn.dataset.tab;$('crypto-market-control').hidden=activeTab!=='crypto';render()}
document.querySelectorAll('.tab-btn').forEach(b=>b.addEventListener('click',()=>selectTab(b)));$('search-input').addEventListener('input',render);$('calculator-rate').addEventListener('change',()=>calculate(calculatorSource));$('calculator-sdg').addEventListener('input',()=>calculate('sdg'));$('calculator-foreign').addEventListener('input',()=>calculate('foreign'));$('crypto-market').addEventListener('change',e=>{cryptoMarket=e.target.value;render()});
// PWA install prompt
const installBtn=$('install-btn'),promptBox=$('install-prompt'),confirmBtn=$('install-confirm'),help=$('install-help'),DISMISS='sudan-install-dismissed',DAYS=7;
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}function dismissed(){try{return Date.now()-Number(localStorage.getItem(DISMISS))<DAYS*86400000}catch(e){return false}}function showPrompt(){if(!installed()&&!dismissed()){promptBox.hidden=false;document.body.classList.add('install-open')}}function hidePrompt(save){promptBox.hidden=true;document.body.classList.remove('install-open');if(save)try{localStorage.setItem(DISMISS,String(Date.now()))}catch(e){}}
function manualHelp(){help.hidden=false;help.innerHTML='<ol><li>افتح قائمة المتصفح.</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>أكد الإضافة ليظهر التطبيق على شاشتك.</li></ol>';confirmBtn.textContent='فهمت'}
installBtn.addEventListener('click',()=>{showPrompt();if(!deferredPrompt)manualHelp()});$('install-close').addEventListener('click',()=>hidePrompt(true));$('install-later').addEventListener('click',()=>hidePrompt(true));promptBox.addEventListener('click',e=>{if(e.target===promptBox)hidePrompt(true)});confirmBtn.addEventListener('click',async()=>{if(deferredPrompt){const ev=deferredPrompt;deferredPrompt=null;try{await ev.prompt();const choice=await ev.userChoice;if(choice.outcome==='accepted')hidePrompt(false);else hidePrompt(true)}catch(e){manualHelp()}}else if(!help.hidden)hidePrompt(true);else manualHelp()});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installBtn.style.display='block';if(!dismissed())showPrompt()});window.addEventListener('appinstalled',()=>{deferredPrompt=null;hidePrompt(false)});if(!installed()&&!dismissed())setTimeout(showPrompt,1400);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(console.warn));
restoreApiCache();
loadApi();
loadCrypto();
setInterval(loadApi,60000);
setInterval(loadCrypto,60000);

async function loadNews() {
  try {
    const r = await fetch("https://api.orcaxo.com/api/news/sd/", {cache:"no-store"});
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
document.querySelectorAll(".tab-btn").forEach(button => {
  button.addEventListener("click", () => {
    const isNews = button.dataset.tab === "news";
    document.getElementById("news-section").hidden = !isNews;
    document.querySelectorAll("#rates-list,.search-box,.calculator,#crypto-tools,#metal-tools,#crypto-market-control").forEach(el => el.hidden = isNews);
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

function list(){return list0().slice().sort(cmpRate);}

const ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split(" "),MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split(" ");
const LAB={parallel:"السوق الموازي",official:"السعر الرسمي",metals:"الذهب والفضة",competitive:"أسعار العملات والذهب",cash:"النقدي",cheque:"الصكوك",banks:"البنوك",aden:"أسعار عدن",sanaa:"أسعار صنعاء"};
function cmpRate(a,b){const ma=MORD.indexOf(a.market),mb=MORD.indexOf(b.market);if(ma!==mb)return (ma<0?99:ma)-(mb<0?99:mb);const ia=ORD.indexOf(a.symbol||a.asset_code||""),ib=ORD.indexOf(b.symbol||b.asset_code||"");return (ia<0?99:ia)-(ib<0?99:ib);}
const API_URL = "https://api.orcaxo.com/api/rates/iq/";
const METALS_URL = "https://xaus.com/api/v1/spot?compact=1";
const USD_PER_QUOTE = 100;
const TROY_OUNCE_GRAMS = 31.1034768;

let allRates = [];
let cryptoRates = [];
let spotData = null;
let activeTab = 'cities';
let deferredPrompt = null;
let calculatorSource = 'iqd';
let cryptoConversionRate = NaN;
let metalConversionRate = NaN;
let cryptoRateWasEdited = false;
let metalRateWasEdited = false;
let apiFetchedAt = null;
let apiIsStale = false;
const API_CACHE_KEY = 'iraq-rates-api-cache-v1';
let metalUpdated = null;
let cryptoSource = '';

const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const fmtSmall = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
const num = x => x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : NaN;
const price = x => {
  const n = num(x);
  if (!Number.isFinite(n)) return '—';
  return Math.abs(n) >= 1 ? fmt.format(n) : fmtSmall.format(n);
};

const CITY_NAMES = {
  baghdad: 'بغداد', erbil: 'أربيل', sulaymaniyah: 'السليمانية',
  karbala: 'كربلاء', najaf: 'النجف', basra: 'البصرة',
  kirkuk: 'كركوك', mosul: 'الموصل', duhok: 'دهوك',
  baghdad_sayrafat: 'بغداد – الصيرفات', erbil_gold: 'أربيل – الذهب'
};
const CITY_MARKETS = ['baghdad','erbil','sulaymaniyah','karbala','najaf','basra','kirkuk','mosul','duhok'];
const NAMES = {
  USD:'الدولار الأمريكي', SAR:'الريال السعودي', EUR:'اليورو', GBP:'الجنيه الإسترليني',
  EGP:'الجنيه المصري', AED:'الدرهم الإماراتي', KWD:'الدينار الكويتي', QAR:'الريال القطري',
  OMR:'الريال العماني', JOD:'الدينار الأردني', TRY:'الليرة التركية', INR:'الروبية الهندية',
  CNY:'اليوان الصيني', CHF:'الفرنك السويسري', GOLD21:'الذهب عيار 21', GOLD24:'الذهب عيار 24',
  GOLD18:'الذهب عيار 18', XAG:'الفضة'
};
const ICONS = {USD:'$',SAR:'ر.س',EUR:'€',GBP:'£',EGP:'ج.م',AED:'د.إ',KWD:'د.ك',QAR:'ر.ق',OMR:'ر.ع',JOD:'د.أ',TRY:'₺',INR:'₹',CNY:'¥',CHF:'Fr',GOLD21:'🥇',GOLD24:'🥇',GOLD18:'🪙',XAG:'🥈',BTC:'₿',ETH:'Ξ',USDT:'₮',BNB:'◆',SOL:'◎',XRP:'✕'};

function normalize(x) {
  const symbol = String(x.asset_code || x.symbol || '').toUpperCase();
  return {...x, symbol, name:x.name || NAMES[symbol] || symbol,
    kind:String(x.kind || '').toLowerCase(), market:String(x.market || '').toLowerCase(),
    price:num(x.price), buy:num(x.buy), sell:num(x.sell), unit:x.unit || ''};
}
function usdRow(market) { return allRates.find(x => x.symbol === 'USD' && x.market === market && x.kind === 'currency'); }
function usdPerDollar(row) {
  if (!row) return NaN;
  const quoted = num(row.sell) || num(row.price) || num(row.buy);
  return Number.isFinite(quoted) && quoted > 0 ? quoted / USD_PER_QUOTE : NaN;
}
function rateOptions() {
  const options = CITY_MARKETS.map(m => ({market:m, label:CITY_NAMES[m], rate:usdPerDollar(usdRow(m))})).filter(x => Number.isFinite(x.rate));
  const sayrafat = usdRow('baghdad_sayrafat');
  if (sayrafat) {
    const q = num(sayrafat.sell) || num(sayrafat.price) || num(sayrafat.buy);
    if (Number.isFinite(q) && q > 0) options.unshift({market:'baghdad_sayrafat',label:CITY_NAMES.baghdad_sayrafat,rate:q / USD_PER_QUOTE});
  }
  return options;
}
function setSelectOptions(select, selectedMarket) {
  if (!select) return;
  const options = rateOptions();
  select.replaceChildren();
  options.forEach(x => {
    const option = document.createElement('option');
    option.value = x.market;
    option.textContent = `${x.label} — ${price(x.rate)} د.ع / دولار`;
    select.append(option);
  });
  if (options.some(x => x.market === selectedMarket)) select.value = selectedMarket;
  else if (options.some(x => x.market === 'baghdad_sayrafat')) select.value = 'baghdad_sayrafat';
  else if (options.length) select.value = options[0].market;
  return options.find(x => x.market === select.value)?.rate ?? NaN;
}
function syncCryptoRate() {
  if (cryptoRateWasEdited) return;
  cryptoConversionRate = setSelectOptions($('crypto-rate-market'), $('crypto-rate-market')?.value || 'baghdad_sayrafat');
  $('crypto-rate-source').textContent = Number.isFinite(cryptoConversionRate)
    ? 'يُستخدم سعر الدولار المختار بعد تحويل سعر الـ 100 دولار إلى سعر دولار واحد.'
    : 'في انتظار أسعار الدولار من الخادم';
}
function syncMetalRate() {
  if (metalRateWasEdited) return;
  metalConversionRate = setSelectOptions($('metal-rate-market'), $('metal-rate-market')?.value || 'baghdad_sayrafat');
  $('metal-rate-source').textContent = Number.isFinite(metalConversionRate)
    ? 'أسعار الذهب والفضة محسوبة بالدينار وفق سعر الدولار المختار.'
    : 'في انتظار أسعار الدولار من الخادم';
}
function list0() {
  if (activeTab === 'cities') return allRates.filter(x => x.kind === 'currency' && CITY_MARKETS.includes(x.market));
  if (activeTab === 'sayrafat') return allRates.filter(x => x.market === 'baghdad_sayrafat');
  if (activeTab === 'gold') return buildMetalRows();
  if (activeTab === 'crypto') return cryptoRates;
  return [];
}
function buildMetalRows() {
  const rows = allRates.filter(x => x.kind === 'metal');
  const hasFx = Number.isFinite(metalConversionRate), fx = hasFx ? metalConversionRate : 1;
  if (!spotData) return rows;
  const goldUsdOz=num(spotData.spot_usd_oz), silverUsdOz=num(spotData.silver_usd_oz);
  const g24 = goldUsdOz / TROY_OUNCE_GRAMS * fx, ag = silverUsdOz / TROY_OUNCE_GRAMS * fx;
  const mk = (symbol, name, p, unit, usd=false) => ({symbol, name, kind:'metal', market:'spot', price:p, unit, usd, detail: usd ? 'السعر العالمي بالدولار' : 'سعر عالمي استرشادي'});
  const spot = [];
  if (Number.isFinite(goldUsdOz)) {
    spot.push(mk('GOLD_OUNCE_USD','أونصة الذهب بالدولار',goldUsdOz,'دولار',true));
    if (hasFx) spot.push(mk('GOLD_OUNCE_IQD','أونصة الذهب بالدينار العراقي',goldUsdOz*fx,'د.ع'));
  }
  if (Number.isFinite(g24)) spot.push(mk('GOLD24_SPOT','الذهب عيار 24',g24,'جرام',!hasFx), mk('GOLD21_SPOT','الذهب عيار 21',g24*21/24,'جرام',!hasFx), mk('GOLD18_SPOT','الذهب عيار 18',g24*18/24,'جرام',!hasFx), mk('GOLD21_MITHQAL','مثقال الذهب عيار 21',g24*21/24*5,'مثقال = 5 غرام',!hasFx));
  if (Number.isFinite(silverUsdOz)) spot.push(mk('SILVER_OUNCE_USD','أونصة الفضة بالدولار',silverUsdOz,'دولار',true));
  if (Number.isFinite(ag)) {
    spot.push(mk('SILVER_SPOT','الفضة',ag,'جرام',!hasFx));
    if (hasFx) spot.push(mk('SILVER_KG_IQD','كيلو الفضة بالدينار العراقي',ag*1000,'كغم'));
  }
  return spot.concat(rows);
}
function icon(x) { return ICONS[x.symbol] || (x.kind === 'metal' ? '🪙' : x.kind === 'crypto' ? '₿' : '💱'); }
function priceItem(label, value, unit, unitFirst=false) {
  const box=document.createElement('div'); box.className='price-item';
  const l=document.createElement('label'); l.textContent=label;
  const strong=document.createElement('strong'); const amount=document.createElement('span'); amount.className='amount'; amount.textContent=value; strong.append(amount);
  if(unit && value!=='—'){const u=document.createElement('span');u.className='unit';u.textContent=unit;if(unitFirst)strong.prepend(u);else strong.append(u);}
  box.append(l,strong); return box;
}
function card(x) {
  const el=document.createElement('article'); el.className='rate-card';
  const meta=document.createElement('div');meta.className='currency-meta';
  const ico=document.createElement('div');ico.className='currency-icon';ico.textContent=icon(x);
  const nm=document.createElement('div');nm.className='currency-name';
  const h=document.createElement('h3');h.textContent=x.name;
  const sub=document.createElement('span');sub.className='currency-sub';
  const code=document.createElement('bdi');code.className='currency-code';code.textContent=x.symbol;sub.append(code);
  const marketName=CITY_NAMES[x.market]; if(marketName) sub.append(' · '+marketName);
  if(x.unit) sub.append(' · '+x.unit);
  nm.append(h,sub);meta.append(ico,nm);
  const prices=document.createElement('div');prices.className='prices-box';
  if(x.kind==='crypto'){
    const usd=num(x.price_usd), iqd=usd*cryptoConversionRate;
    prices.append(priceItem('بالدولار',Number.isFinite(usd)?price(usd):'—','$',true),priceItem('بالدينار العراقي',Number.isFinite(iqd)?price(iqd):'—','د.ع'));
    const d=document.createElement('p');d.className='rate-details';d.textContent='المصدر: '+(x.source||'Binance')+' · التحويل حسب سعر الدولار المحدد';el.append(meta,prices,d);return el;
  }
  if(Number.isFinite(x.buy)) prices.append(priceItem('شراء',price(x.buy),'د.ع'));
  if(Number.isFinite(x.sell)) prices.append(priceItem('بيع',price(x.sell),'د.ع'));
  if(!Number.isFinite(x.buy)&&!Number.isFinite(x.sell)) prices.append(priceItem(x.market==='spot'?'السعر الاسترشادي':'السعر',price(x.price),x.usd?'$':'د.ع',!!x.usd));
  const d=document.createElement('p');d.className='rate-details';
  if(x.market==='spot') d.textContent=(x.detail||'سعر عالمي استرشادي')+' · لا يشمل المصنعية أو هامش التاجر';
  else if(x.market==='erbil_gold') d.textContent='سعر محلي منشور في أربيل · '+(x.unit||'مثقال');
  else if(x.market==='baghdad_sayrafat') d.textContent='أسعار شراء وبيع الدولار في صيرفات بغداد';
  else d.textContent='سعر 100 دولار أمريكي بالدينار العراقي';
  el.append(meta,prices,d);return el;
}
function render() {
  const root=$('rates-list');root.replaceChildren();
  const q=$('search-input').value.trim().toLowerCase();
  const rows=list().filter(x=>(x.name+' '+x.symbol+' '+x.market).toLowerCase().includes(q));
  if(!rows.length){const m=document.createElement('p');m.className='state-message';m.textContent=activeTab==='crypto'?'تعذر تحميل أسعار العملات الرقمية حالياً، حاول بعد قليل.':activeTab==='gold'?'جاري جلب أسعار الذهب والفضة العالمية… إذا طال الانتظار فسيعاد المحاولة تلقائياً.':'لا توجد بيانات متاحة في هذا القسم حالياً.';root.append(m);updateCalc();return;}
  rows.forEach((x,i)=>{root.append(card(x));if(i===Math.min(3,rows.length-1)){const ad=document.createElement('div');ad.className='ad-banner mid-ad';ad.textContent='مساحة إعلانية';root.append(ad);}});
  updateCalc();
}
function updateLast(){
  const el=$('last-update');
  if(!apiFetchedAt){el.textContent='جاري تحميل الأسعار...';el.classList.remove('stale-data');return;}
  const stamp=new Date(apiFetchedAt).toLocaleString('ar-IQ');
  el.textContent=apiIsStale
    ? 'آخر جلب ناجح: '+stamp+' · تعذر التحديث — تعرض آخر بيانات محفوظة وقد تكون قديمة'
    : 'آخر جلب ناجح: '+stamp;
  el.classList.toggle('stale-data',apiIsStale);
}
function restoreApiCache(){
  try{
    const cached=JSON.parse(localStorage.getItem(API_CACHE_KEY)||'null');
    if(!cached||!Array.isArray(cached.rates)||!cached.fetchedAt||!Number.isFinite(Number(cached.fetchedAt)))return false;
    const restored=cached.rates.map(normalize).filter(x=>x.symbol&&x.kind&&x.market);
    if(!restored.length)return false;
    allRates=restored;apiFetchedAt=Number(cached.fetchedAt);apiIsStale=true;
    syncCryptoRate();syncMetalRate();updateLast();render();
    return true;
  }catch(e){console.warn('Could not restore Iraq API cache',e);return false;}
}
async function loadApi(){
  try{
    const r=await fetch(API_URL,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
    const payload=await r.json();if(!Array.isArray(payload.rates))throw Error('Invalid rates payload');
    const normalized=payload.rates.map(normalize).filter(x=>x.symbol&&x.kind&&x.market);
    if(!normalized.length)throw Error('Empty rates payload');
    const fetchedAt=Date.now();
    allRates=normalized;apiFetchedAt=fetchedAt;apiIsStale=false;
    try{localStorage.setItem(API_CACHE_KEY,JSON.stringify({rates:payload.rates,fetchedAt}));}
    catch(e){console.warn('Could not save Iraq API cache',e);}
    syncCryptoRate();syncMetalRate();updateLast();render();
  }catch(e){
    console.error('Iraq API failed',e);
    if(!allRates.length)restoreApiCache();
    apiIsStale=allRates.length>0;
    updateLast();
    if(!allRates.length)$('rates-list').innerHTML='<p class="state-message error">تعذر الاتصال ببيانات العراق، ولا توجد نسخة سابقة محفوظة. تحقق من الاتصال بالخادم.</p>';
    else render();
  }
}
async function loadCrypto(){
  try{cryptoRates=await window.iraqCrypto.get();cryptoSource=cryptoRates[0]?.source||'';$('crypto-last-update').textContent=cryptoRates.length?'آخر تحديث للكريبتو: '+new Date().toLocaleTimeString('ar-IQ')+' · '+cryptoSource:'تعذر تحديث الكريبتو حالياً';}
  catch(e){cryptoRates=[];$('crypto-last-update').textContent='تعذر تحديث الكريبتو حالياً';}
  if(activeTab==='crypto')render();
}
const METAL_KEY = 'iraq-metals-v2';
let metalRetry = null;
async function fetchJson(url, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 8000);
  try { const r = await fetch(url, {cache:'no-store', signal:c.signal}); if (!r.ok) throw Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
// مصادر متعددة: إذا فشل الأول ننتقل للتالي تلقائياً
const metalSources = [
  async () => { const d = await fetchJson(METALS_URL); return {gold:num(d.spot_usd_oz), silver:num(d.silver_usd_oz), name:'XAUS', asOf:d.price_as_of || d.updated_at, stale:d.stale === true || d.data_state?.status === 'stale'}; },
  async () => { const [g, s] = await Promise.allSettled([fetchJson('https://api.gold-api.com/price/XAU'), fetchJson('https://api.gold-api.com/price/XAG')]);
    return {gold:g.status === 'fulfilled' ? num(g.value.price) : NaN, silver:s.status === 'fulfilled' ? num(s.value.price) : NaN, name:'Gold-API', asOf:g.status === 'fulfilled' ? g.value.updatedAt : null}; },
  async () => { const d = await fetchJson('https://data-api.binance.vision/api/v3/ticker/price?symbol=PAXGUSDT'); return {gold:num(d.price), silver:NaN, name:'Binance (PAXG)', asOf:new Date().toISOString()}; }
];
async function loadMetals() {
  let gold = NaN, silver = NaN, names = [], asOf = null, stale = false;
  for (const src of metalSources) {
    if (Number.isFinite(gold) && Number.isFinite(silver)) break;
    try {
      const r = await src(); let used = false;
      if (!Number.isFinite(gold) && r.gold > 0) { gold = r.gold; asOf = r.asOf || null; stale = !!r.stale; used = true; }
      if (!Number.isFinite(silver) && r.silver > 0) { silver = r.silver; used = true; }
      if (used) names.push(r.name);
    } catch (e) { console.warn('Metals source failed', e); }
  }
  const el = $('metal-last-update');
  if (Number.isFinite(gold) || Number.isFinite(silver)) {
    spotData = {spot_usd_oz:gold, silver_usd_oz:silver};
    try { localStorage.setItem(METAL_KEY, JSON.stringify({gold, silver, names, asOf, at:Date.now()})); } catch (e) {}
    el.textContent = 'المصدر: ' + names.join(' + ') + (asOf ? ' · ' + new Date(asOf).toLocaleString('ar-IQ') : '') + (stale ? ' · آخر سعر متاح (متأخر)' : '') + (!Number.isFinite(silver) ? ' · سعر الفضة غير متاح حالياً' : '');
  } else {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(METAL_KEY) || 'null'); } catch (e) {}
    if (!spotData && cached && Date.now() - cached.at < 3 * 86400000) {
      spotData = {spot_usd_oz:num(cached.gold), silver_usd_oz:num(cached.silver)};
      el.textContent = 'تعذر التحديث؛ يعرض آخر سعر محفوظ بتاريخ ' + new Date(cached.at).toLocaleString('ar-IQ');
    } else if (!spotData) el.textContent = 'تعذر جلب السعر العالمي حالياً — إعادة المحاولة تلقائياً';
    if (!metalRetry) metalRetry = setTimeout(() => { metalRetry = null; loadMetals(); }, 15000);
  }
  if (activeTab === 'gold') render();
}
function rateOf(x){if(!x)return NaN;return num(x.sell)||num(x.price)||num(x.buy);}
function updateCalc(){
  const select=$('calculator-rate');const rows=list().filter(x=>x.kind!=='crypto'&&!x.usd&&Number.isFinite(rateOf(x))&&rateOf(x)>0);const old=select.value;select.replaceChildren();
  rows.forEach((x,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=x.name+(CITY_NAMES[x.market]?' – '+CITY_NAMES[x.market]:'');select.append(o);});
  if(old&&Number(old)<rows.length)select.value=old;
  if(!rows.length){const o=document.createElement('option');o.value='';o.textContent='لا توجد أسعار في هذا القسم';select.append(o);}
  calculate(calculatorSource);
}
function calculate(source){
  calculatorSource=source;const rows=list().filter(x=>x.kind!=='crypto'&&!x.usd&&Number.isFinite(rateOf(x))&&rateOf(x)>0);const x=rows[Number($('calculator-rate').value)];const rate=rateOf(x);
  const amount=source==='iqd'?num($('calculator-iqd').value):num($('calculator-foreign').value);
  if(!x||!Number.isFinite(rate)||!Number.isFinite(amount)||amount<0){if(source==='iqd')$('calculator-foreign').value='';else $('calculator-iqd').value='';$('calculator-rate-note').textContent='اختر سعراً وأدخل مبلغاً صحيحاً';return;}
  let unitRate=rate;
  if(x.symbol==='USD'&&(CITY_MARKETS.includes(x.market)||x.market==='baghdad_sayrafat'))unitRate=rate/USD_PER_QUOTE;
  if(source==='iqd')$('calculator-foreign').value=String(amount/unitRate);else $('calculator-iqd').value=String(amount*unitRate);
  $('calculator-foreign-label').textContent=x.name+(x.unit?' ('+x.unit+')':'');
  $('calculator-rate-note').textContent='سعر الوحدة: '+price(unitRate)+' د.ع · '+(x.symbol==='USD'&&(CITY_MARKETS.includes(x.market)||x.market==='baghdad_sayrafat')?'سعر الدولار الواحد بعد قسمة سعر الـ 100 دولار على 100':'وفق السعر المعروض');
}
function selectTab(btn){document.querySelectorAll('.tab-btn').forEach(x=>x.classList.toggle('active',x===btn));activeTab=btn.dataset.tab;$('crypto-tools').hidden=activeTab!=='crypto';$('metal-tools').hidden=activeTab!=='gold';render();}
document.querySelectorAll('.tab-btn').forEach(b=>b.addEventListener('click',()=>selectTab(b)));
$('search-input').addEventListener('input',render);
$('calculator-rate').addEventListener('change',()=>calculate(calculatorSource));
$('calculator-iqd').addEventListener('input',()=>calculate('iqd'));
$('calculator-foreign').addEventListener('input',()=>calculate('foreign'));
$('crypto-rate-market').addEventListener('change',e=>{cryptoRateWasEdited=true;cryptoConversionRate=rateOptions().find(x=>x.market===e.target.value)?.rate??NaN;$('crypto-rate-source').textContent='سعر تحويل محدد يدوياً من قائمة المدن';if(activeTab==='crypto')render();});
$('crypto-rate-reset').addEventListener('click',()=>{cryptoRateWasEdited=false;syncCryptoRate();if(activeTab==='crypto')render();});
$('metal-rate-market').addEventListener('change',e=>{metalRateWasEdited=true;metalConversionRate=rateOptions().find(x=>x.market===e.target.value)?.rate??NaN;$('metal-rate-source').textContent='سعر تحويل محدد يدوياً من قائمة المدن';if(activeTab==='gold')render();});
$('metal-rate-reset').addEventListener('click',()=>{metalRateWasEdited=false;syncMetalRate();if(activeTab==='gold')render();});

// PWA install prompt
const installBtn=$('install-btn'),promptBox=$('install-prompt'),confirmBtn=$('install-confirm'),help=$('install-help');
const DISMISS='iraq-install-dismissed',DAYS=7;
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}
function dismissed(){try{return Date.now()-Number(localStorage.getItem(DISMISS))<DAYS*86400000;}catch(e){return false;}}
function showPrompt(){if(!installed()&&!dismissed()){promptBox.hidden=false;document.body.classList.add('install-open');}}
function hidePrompt(save){promptBox.hidden=true;document.body.classList.remove('install-open');if(save)try{localStorage.setItem(DISMISS,String(Date.now()));}catch(e){}}
function manualHelp(){help.hidden=false;help.innerHTML='<ol><li>افتح قائمة المتصفح.</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>أكد الإضافة ليظهر التطبيق على شاشتك.</li></ol>';confirmBtn.textContent='فهمت';}
installBtn.addEventListener('click',()=>{showPrompt();if(!deferredPrompt)manualHelp();});
$('install-close').addEventListener('click',()=>hidePrompt(true));$('install-later').addEventListener('click',()=>hidePrompt(true));
promptBox.addEventListener('click',e=>{if(e.target===promptBox)hidePrompt(true);});
confirmBtn.addEventListener('click',async()=>{if(deferredPrompt){const ev=deferredPrompt;deferredPrompt=null;try{await ev.prompt();const choice=await ev.userChoice;if(choice.outcome==='accepted')hidePrompt(false);else hidePrompt(true);}catch(e){manualHelp();}}else if(!help.hidden)hidePrompt(true);else manualHelp();});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installBtn.style.display='block';if(!dismissed())showPrompt();});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;hidePrompt(false);});
if(!installed()&&!dismissed())setTimeout(showPrompt,1400);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(console.warn));

syncCryptoRate();syncMetalRate();restoreApiCache();loadApi();loadCrypto();loadMetals();
setInterval(loadApi,60000);setInterval(loadCrypto,60000);setInterval(loadMetals,60000);

async function loadNews() {
  try {
    const r = await fetch("https://api.orcaxo.com/api/news/iq/", {cache:"no-store"});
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

const ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split(" "),MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split(" ");
const LAB={parallel:"السوق الموازي",official:"السعر الرسمي",metals:"الذهب والفضة",competitive:"أسعار العملات والذهب",cash:"النقدي",cheque:"الصكوك",banks:"البنوك",aden:"أسعار عدن",sanaa:"أسعار صنعاء"};
function cmpRate(a,b){const ma=MORD.indexOf(a.market),mb=MORD.indexOf(b.market);if(ma!==mb)return (ma<0?99:ma)-(mb<0?99:mb);const ia=ORD.indexOf(a.symbol||a.asset_code||""),ib=ORD.indexOf(b.symbol||b.asset_code||"");return (ia<0?99:ia)-(ib<0?99:ib);}
const API_URL = "https://api.orcaxo.com/api/rates/ye/";

let allRates = [];
let cryptoRates = [];
let activeTab = 'aden';
let deferredPrompt = null;
let calculatorSource = 'yer';
let cryptoConversionRate = NaN;
let cryptoRateWasEdited = false;
let lastFetchAt = null;
let apiAvailable = false;
let cryptoSource = '';
const RATES_CACHE_KEY = 'yemen-sarf-rates-cache-v1';

const $ = id => document.getElementById(id);
// رقم واحد بعد الفاصلة، ما عدا القيم الصغيرة جداً (أقل من 1) حتى لا تظهر 0.0
const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtSmall = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });
const num = x => Number.isFinite(Number(x)) ? Number(x) : NaN;
const price = x => {
  const n = num(x);
  if (!Number.isFinite(n)) return '—';
  return (n === 0 || Math.abs(n) >= 1) ? fmt.format(n) : fmtSmall.format(n);
};

const names = {
  USD: 'الدولار الأمريكي', SAR: 'الريال السعودي', EUR: 'اليورو الأوروبي',
  GBP: 'الجنيه الإسترليني', EGP: 'الجنيه المصري', AED: 'الدرهم الإماراتي',
  KWD: 'الدينار الكويتي', QAR: 'الريال القطري', OMR: 'الريال العماني',
  JOD: 'الدينار الأردني', TRY: 'الليرة التركية', INR: 'الروبية الهندية',
  CNY: 'اليوان الصيني', CHF: 'الفرنك السويسري', GOLD24: 'الذهب عيار 24',
  GOLD21: 'الذهب عيار 21', GOLD18: 'الذهب عيار 18', XAG: 'الفضة'
};
const icons = {
  USD: '$', SAR: 'ر.س', EUR: '€', GBP: '£', EGP: 'E£', AED: 'د.إ',
  KWD: 'د.ك', QAR: 'ر.ق', OMR: 'ر.ع', JOD: 'د.أ', TRY: '₺',
  INR: '₹', CNY: '¥', CHF: 'Fr', GOLD24: '🥇', GOLD21: '🥇',
  GOLD18: '🪙', XAG: '🥈', BTC: '₿', ETH: 'Ξ', USDT: '₮',
  BNB: '◆', SOL: '◎', XRP: '✕'
};

function normalize(x) {
  const symbol = String(x.asset_code || x.symbol || '').toUpperCase();
  return {
    ...x,
    symbol,
    name: x.name || names[symbol] || symbol,
    kind: String(x.kind || '').toLowerCase(),
    market: String(x.market || '').toLowerCase(),
    price: num(x.price),
    buy: num(x.buy),
    sell: num(x.sell),
    unit: x.unit || 'وحدة'
  };
}

function usdRow(market = 'aden') {
  return allRates.find(x => x.symbol === 'USD' && x.market === market && x.kind === 'currency');
}

function syncCryptoRate() {
  if (cryptoRateWasEdited) return;
  const adenUsd = usdRow('aden');
  const rate = adenUsd ? (num(adenUsd.sell) || num(adenUsd.price)) : NaN;
  if (Number.isFinite(rate) && rate > 0) {
    cryptoConversionRate = rate;
    $('crypto-conversion-rate').value = String(rate);
    $('crypto-rate-source').textContent = 'مرتبط تلقائياً بسعر بيع الدولار في عدن';
  } else {
    $('crypto-rate-source').textContent = 'في انتظار سعر الدولار في عدن';
  }
}

function list0() {
  if (activeTab === 'aden') return allRates.filter(x => x.market === 'aden' && x.kind === 'currency');
  if (activeTab === 'sanaa') return allRates.filter(x => x.market === 'sanaa' && x.kind === 'currency');
  if (activeTab === 'gold') return allRates.filter(x => x.kind === 'metal' && ['aden', 'sanaa'].includes(x.market));
  if (activeTab === 'crypto') return cryptoRates;
  return [];
}

function icon(x) {
  return icons[x.symbol] || (x.kind === 'metal' ? '🪙' : x.kind === 'crypto' ? '₿' : '💱');
}

function priceItem(label, value, unit, unitFirst) {
  const box = document.createElement('div');
  box.className = 'price-item ' + (label === 'بيع' ? 'sell' : '');
  const l = document.createElement('label');
  l.textContent = label;
  const v = document.createElement('strong');
  const n = document.createElement('span');
  n.className = 'amount';
  n.textContent = value;
  v.append(n);
  if (unit && value !== '—') {
    const u = document.createElement('span');
    u.className = 'unit';
    u.textContent = unit;
    if (unitFirst) v.prepend(u); else v.append(u);
  }
  box.append(l, v);
  return box;
}

function card(x) {
  const el = document.createElement('article');
  el.className = 'rate-card';
  const meta = document.createElement('div');
  meta.className = 'currency-meta';
  const ico = document.createElement('div');
  ico.className = 'currency-icon';
  ico.textContent = icon(x);
  const nm = document.createElement('div');
  nm.className = 'currency-name';
  const h = document.createElement('h3');
  h.textContent = x.name;
  const sub = document.createElement('span');
  sub.className = 'currency-sub';
  const code = document.createElement('bdi');
  code.className = 'currency-code';
  code.textContent = x.symbol;
  sub.append(code);
  if (x.unit) sub.append(' · ' + x.unit);
  nm.append(h, sub);
  meta.append(ico, nm);

  const prices = document.createElement('div');
  prices.className = 'prices-box';

  if (x.kind === 'crypto') {
    const usd = num(x.price_usd);
    const yer = usd * cryptoConversionRate;
    prices.append(
      priceItem('بالدولار', Number.isFinite(usd) ? price(usd) : '—', '$', true),
      priceItem('بالريال اليمني', Number.isFinite(yer) ? price(yer) : '—', 'ر.ي')
    );
    el.classList.add('crypto-card');
    const d = document.createElement('p');
    d.className = 'rate-details';
    const srcName = document.createElement('bdi');
    srcName.textContent = x.source || 'Binance';
    d.append('المصدر: ', srcName, ' · التحويل حسب قيمة الدولار المحددة أعلاه');
    el.append(meta, prices, d);
    return el;
  }

  if (Number.isFinite(x.buy)) prices.append(priceItem('شراء', price(x.buy), 'ر.ي'));
  if (Number.isFinite(x.sell)) prices.append(priceItem('بيع', price(x.sell), 'ر.ي'));
  if (!Number.isFinite(x.buy) && !Number.isFinite(x.sell)) {
    prices.append(priceItem('السعر', price(x.price), 'ر.ي'));
  }

  const d = document.createElement('p');
  d.className = 'rate-details';
  if (x.kind === 'metal') {
    d.textContent = (x.market === 'aden' ? 'محسوب وفق سعر عدن' : 'محسوب وفق سعر صنعاء') + (x.is_derived ? ' · سعر استرشادي محسوب' : '');
  } else {
    d.textContent = x.is_derived ? 'سعر مرجعي محسوب من سعر الدولار' : 'سعر منشور من السوق';
  }
  el.append(meta, prices, d);
  return el;
}

function render() {
  const root = $('rates-list');
  root.replaceChildren();
  const q = $('search-input').value.trim().toLowerCase();
  const rows = list().filter(x => (x.name + ' ' + x.symbol + ' ' + x.market).toLowerCase().includes(q));
  if (!rows.length) {
    const m = document.createElement('p');
    m.className = 'state-message';
    m.textContent = activeTab === 'crypto'
      ? 'تعذر تحميل أسعار العملات الرقمية حالياً، حاول بعد قليل.'
      : 'لا توجد بيانات متاحة في هذا القسم حالياً.';
    root.append(m);
    updateCalc();
    return;
  }
  rows.forEach((x, i) => {
    root.append(card(x));
    if (i === Math.min(3, rows.length - 1)) {
      const ad = document.createElement('div');
      ad.className = 'ad-banner mid-ad';
      ad.textContent = 'مساحة إعلانية';
      root.append(ad);
    }
  });
  updateCalc();
}

function updateLast() {
  if (!lastFetchAt) {
    $('last-update').textContent = allRates.length ? 'أسعار محفوظة محلياً — لم ينجح سحب جديد من API بعد' : 'جاري تحميل الأسعار...';
    return;
  }
  const stamp = new Date(lastFetchAt).toLocaleString('ar-EG');
  $('last-update').textContent = 'آخر سحب ناجح من API: ' + stamp + (apiAvailable ? '' : ' · معروض من آخر بيانات محفوظة');
}

function restoreCachedRates() {
  try {
    const saved = JSON.parse(localStorage.getItem(RATES_CACHE_KEY) || 'null');
    if (!saved || !Array.isArray(saved.rates) || !saved.rates.length) return;
    allRates = saved.rates.map(normalize).filter(x => x.symbol && x.kind && x.market);
    lastFetchAt = Number(saved.fetchedAt) || null;
    apiAvailable = false;
    syncCryptoRate();
    updateLast();
    render();
  } catch (e) {
    console.warn('Could not restore cached Yemen rates', e);
  }
}

async function loadApi() {
  try {
    const r = await fetch(API_URL, { cache: 'no-store' });
    if (!r.ok) throw Error('HTTP ' + r.status);
    const payload = await r.json();
    if (!Array.isArray(payload.rates)) throw Error('Invalid rates payload');
    const freshRates = payload.rates.map(normalize).filter(x => x.symbol && x.kind && x.market);
    if (!freshRates.length) throw Error('Empty rates payload');
    allRates = freshRates;
    lastFetchAt = Date.now();
    apiAvailable = true;
    try {
      localStorage.setItem(RATES_CACHE_KEY, JSON.stringify({ rates: allRates, fetchedAt: lastFetchAt }));
    } catch (storageError) {
      console.warn('Could not save Yemen rates locally', storageError);
    }
    syncCryptoRate();
    updateLast();
    render();
  } catch (e) {
    console.error('Yemen API failed', e);
    apiAvailable = false;
    if (lastFetchAt) updateLast();
    else $('last-update').textContent = 'تعذر سحب الأسعار من API حتى الآن';
    if (!allRates.length) {
      $('rates-list').innerHTML = '<p class="state-message error">تعذر الاتصال ببيانات اليمن. تحقق من تشغيل API وإعدادات الاتصال.</p>';
    }
    render();
  }
}

async function loadCrypto() {
  try {
    cryptoRates = await window.yemenCrypto.get();
    cryptoSource = cryptoRates[0]?.source || '';
    $('crypto-last-update').textContent = cryptoRates.length
      ? 'آخر تحديث للكريبتو: ' + new Date().toLocaleTimeString('ar-EG') + ' · ' + cryptoSource
      : 'تعذر تحديث الكريبتو حالياً';
  } catch (e) {
    cryptoRates = [];
    $('crypto-last-update').textContent = 'تعذر تحديث الكريبتو حالياً';
  }
  if (activeTab === 'crypto') render();
}

function updateCalc() {
  const select = $('calculator-rate');
  const rows = list().filter(x => x.kind !== 'crypto' && Number.isFinite(rateOf(x)) && rateOf(x) > 0);
  const old = select.value;
  select.replaceChildren();
  rows.forEach((x, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = x.name + ' (' + x.symbol + ')' + (activeTab === 'gold' ? (x.market === 'aden' ? ' – عدن' : ' – صنعاء') : '');
    select.append(o);
  });
  if (old && Number(old) < rows.length) select.value = old;
  if (!rows.length) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = 'لا توجد أسعار في هذا القسم';
    select.append(o);
  }
  calculate(calculatorSource);
}

function rateOf(x) {
  if (!x) return NaN;
  return num(x.sell) || num(x.price) || num(x.buy);
}

function calculate(source) {
  calculatorSource = source;
  const rows = list().filter(x => x.kind !== 'crypto' && Number.isFinite(rateOf(x)) && rateOf(x) > 0);
  const x = rows[Number($('calculator-rate').value)];
  const rate = rateOf(x);
  const amount = source === 'yer' ? num($('calculator-yer').value) : num($('calculator-foreign').value);
  if (!x || !Number.isFinite(rate) || !Number.isFinite(amount) || amount < 0) {
    if (source === 'yer') $('calculator-foreign').value = '';
    else $('calculator-yer').value = '';
    $('calculator-rate-note').textContent = 'اختر سعراً وأدخل مبلغاً صحيحاً';
    return;
  }
  if (source === 'yer') $('calculator-foreign').value = String(amount / rate);
  else $('calculator-yer').value = String(amount * rate);
  $('calculator-foreign-label').textContent = x.name + ' (' + x.symbol + ')';
  $('calculator-rate-note').textContent = 'سعر الوحدة: ' + price(rate) + ' ر.ي · التحويل في الاتجاهين';
}

function selectTab(btn) {
  document.querySelectorAll('.tab-btn').forEach(x => x.classList.toggle('active', x === btn));
  activeTab = btn.dataset.tab;
  $('crypto-tools').hidden = activeTab !== 'crypto';
  render();
}

document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => selectTab(b)));
$('search-input').addEventListener('input', render);
$('calculator-rate').addEventListener('change', () => calculate(calculatorSource));
$('calculator-yer').addEventListener('input', () => calculate('yer'));
$('calculator-foreign').addEventListener('input', () => calculate('foreign'));
$('crypto-conversion-rate').addEventListener('input', e => {
  const value = num(e.target.value);
  cryptoRateWasEdited = true;
  cryptoConversionRate = Number.isFinite(value) && value > 0 ? value : NaN;
  $('crypto-rate-source').textContent = 'قيمة تحويل مخصصة – لن تتغير تلقائياً';
  if (activeTab === 'crypto') render();
});
$('crypto-rate-reset').addEventListener('click', () => {
  cryptoRateWasEdited = false;
  syncCryptoRate();
  if (activeTab === 'crypto') render();
});

// PWA install prompt
const installBtn = $('install-btn');
const promptBox = $('install-prompt');
const confirmBtn = $('install-confirm');
const help = $('install-help');
const DISMISS = 'yemen-install-dismissed';
const DAYS = 7;
function installed() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function dismissed() { try { return Date.now() - Number(localStorage.getItem(DISMISS)) < DAYS * 86400000; } catch (e) { return false; } }
function showPrompt() { if (!installed() && !dismissed()) { promptBox.hidden = false; document.body.classList.add('install-open'); } }
function hidePrompt(save) { promptBox.hidden = true; document.body.classList.remove('install-open'); if (save) try { localStorage.setItem(DISMISS, String(Date.now())); } catch (e) {} }
function manualHelp() {
  help.hidden = false;
  help.innerHTML = '<ol><li>افتح قائمة المتصفح.</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>أكد الإضافة ليظهر التطبيق على شاشتك.</li></ol>';
  confirmBtn.textContent = 'فهمت';
}
installBtn.addEventListener('click', () => { showPrompt(); if (!deferredPrompt) manualHelp(); });
$('install-close').addEventListener('click', () => hidePrompt(true));
$('install-later').addEventListener('click', () => hidePrompt(true));
promptBox.addEventListener('click', e => { if (e.target === promptBox) hidePrompt(true); });
confirmBtn.addEventListener('click', async () => {
  if (deferredPrompt) {
    const ev = deferredPrompt;
    deferredPrompt = null;
    try { await ev.prompt(); const choice = await ev.userChoice; if (choice.outcome === 'accepted') hidePrompt(false); else hidePrompt(true); }
    catch (e) { manualHelp(); }
  } else if (!help.hidden) hidePrompt(true);
  else manualHelp();
});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; installBtn.style.display = 'block'; if (!dismissed()) showPrompt(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; hidePrompt(false); });
if (!installed() && !dismissed()) setTimeout(showPrompt, 1400);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(console.warn));
}

restoreCachedRates();
loadApi();
loadCrypto();
setInterval(loadApi, 60000);
setInterval(loadCrypto, 60000);

async function loadNews() {
  try {
    const r = await fetch("https://api.orcaxo.com/api/news/ye/", {cache:"no-store"});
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

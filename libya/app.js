const ORD="USD EUR GBP SAR AED KWD QAR OMR BHD JOD EGP MAD TND CHF CNY TRY CAD AUD INR GOLD24 GOLD21 GOLD18 GOLDPOUND XAG XAG999".split(" "),MORD="parallel cash aden baghdad official banks cheque sanaa baghdad_sayrafat basra erbil sulaymaniyah duhok mosul kirkuk najaf karbala competitive metals".split(" ");
const LAB={parallel:"السوق الموازي",official:"السعر الرسمي",metals:"الذهب والفضة",competitive:"أسعار العملات والذهب",cash:"النقدي",cheque:"الصكوك",banks:"البنوك",aden:"أسعار عدن",sanaa:"أسعار صنعاء"};
function cmpRate(a,b){const ma=MORD.indexOf(a.market),mb=MORD.indexOf(b.market);if(ma!==mb)return (ma<0?99:ma)-(mb<0?99:mb);const ia=ORD.indexOf(a.symbol||a.asset_code||""),ib=ORD.indexOf(b.symbol||b.asset_code||"");return (ia<0?99:ia)-(ib<0?99:ib);}
// API التجريبي الحالي. عنوان الشبكة المحلية للتطوير فقط؛ قبل النشر يجب استبداله بعنوان HTTPS عام.
const API_URL = "https://api.orcaxo.com/api/rates/ly/";

let rates = [];
let activeTab = "fiat";
let deferredPrompt = null;
let calculatorSource = "lyd";

// آخر نسخة أسعار نجح هذا المتصفح في جلبها، مع وقت الجلب الحقيقي.
const RATES_CACHE_KEY = "essale-libya-rates-cache-v1";
let lastSuccessfulFetchAt = null;
let ratesAreCached = false;

const $ = (id) => document.getElementById(id);
const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const preciseNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : NaN;
const formatPrice = (value) => Number.isFinite(Number(value)) ? numberFormat.format(Number(value)) : "—";

function usdToLydRate() {
  const usd = rates.find(item => item.symbol === "USD" && item.kind === "currency" && item.type !== "cheque");
  return usd ? preciseNumber(usd.price) : NaN;
}

function isOil(item) {
  const symbol = String(item.symbol || "").toUpperCase();
  return ["oil", "commodity", "energy"].includes(String(item.kind || "").toLowerCase()) ||
    String(item.market || "").toLowerCase() === "energy" ||
    ["OIL", "BRENT", "WTI", "CRUDE", "OIL_BRENT", "BRENT_OIL"].includes(symbol);
}

// تحويل أسماء الحقول الفعلية للباك إند إلى الأسماء التي تستخدمها الواجهة.
// ليبيا ترسل asset_code و market، بينما الواجهة القديمة كانت تقرأ symbol و type.
function normalizeRate(item) {
  const symbol = item.symbol || item.asset_code;
  const market = String(item.market || "").toLowerCase();
  let type = item.type;
  if (!type) {
    if (market === "cheque") type = "cheque";
    else if (market === "cash") type = "cash";
    else type = market || "cash";
  }
  return {
    ...item,
    symbol,
    type,
    price_lyd: item.price_lyd ?? item.price
  };
}

function tabRates0() {
  if (activeTab === "checks") return rates.filter(item => item.kind === "currency" && item.type === "cheque");
  if (activeTab === "gold") return rates.filter(item => item.kind === "metal" || isOil(item));
  if (activeTab === "crypto") return rates.filter(item => item.kind === "crypto");
  return rates.filter(item => item.kind === "currency" && item.type !== "cheque");
}

function rateInLYD(item) {
  if (!item) return NaN;
  if (item.kind === "crypto") {
    if (Number.isFinite(preciseNumber(item.price_lyd))) return preciseNumber(item.price_lyd);
    const usdPrice = preciseNumber(item.price_usd ?? item.usd_price ?? item.price);
    const usdRate = usdToLydRate();
    return Number.isFinite(usdPrice) && Number.isFinite(usdRate) ? usdPrice * usdRate : NaN;
  }
  return preciseNumber(item.price_lyd ?? item.price);
}

function getIcon(item) {
  const icons = {
    USD: "$", EUR: "€", GBP: "£", EGP: "E£", AED: "د.إ", MAD: "د.م", CAD: "C$",
    JOD: "د.أ", TND: "د.ت", DZD: "د.ج", KWD: "د.ك", SAR: "ر.س", QAR: "ر.ق",
    CHF: "Fr", TRY: "₺", GOLD18: "🥇", SILVER_TR: "🥈", OIL: "🛢️", BRENT: "🛢️", WTI: "🛢️",
    BTC: "₿", ETH: "Ξ", USDT: "₮", USDC: "$"
  };
  return icons[String(item.symbol || "").toUpperCase()] || (item.kind === "metal" ? "🪙" : isOil(item) ? "🛢️" : item.kind === "crypto" ? "₿" : "💱");
}

function updateSeoText() {
  const usd = usdToLydRate();
  if (!Number.isFinite(usd)) return;
  const el = $("seo-usd");
  if (el) el.textContent = `${formatPrice(usd)} دينار ليبي`;
  document.title = `سعر الدولار اليوم في ليبيا ${formatPrice(usd)} دينار | أسعار العملات والذهب والنفط – السيل`;
}

function formatDate(value) {
  if (!value) return "غير محدد";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "غير محدد";
  return new Intl.DateTimeFormat("ar-LY", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatAge(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "وقت غير معروف";
  const seconds = Math.max(0, Math.floor((Date.now() - value) / 1000));
  if (seconds < 60) return "منذ أقل من دقيقة";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes} ${minutes === 1 ? "دقيقة" : "دقائق"}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ${hours === 1 ? "ساعة" : "ساعات"}`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} ${days === 1 ? "يوم" : "أيام"}`;
}

function updateLastUpdateLabel() {
  const el = $("last-update");
  if (!el || !lastSuccessfulFetchAt) return;
  const age = formatAge(lastSuccessfulFetchAt);
  el.textContent = ratesAreCached
    ? `الاتصال متعذر · أسعار محفوظة — آخر جلب ناجح ${age}`
    : `آخر جلب ناجح ${age}`;
  el.title = `وقت آخر جلب ناجح من واجهة الموقع: ${formatDate(lastSuccessfulFetchAt)}`;
  el.classList.toggle("is-cached", ratesAreCached);
}

function saveRatesLocally(items, fetchedAt) {
  try {
    localStorage.setItem(RATES_CACHE_KEY, JSON.stringify({
      version: 1,
      fetchedAt,
      rates: items
    }));
  } catch (error) {
    console.warn("تعذر حفظ الأسعار محلياً:", error);
  }
}

function restoreRatesLocally() {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 1 || !Array.isArray(saved.rates) ||
        !saved.rates.length || !Number.isFinite(Number(saved.fetchedAt))) return false;

    rates = saved.rates;
    lastSuccessfulFetchAt = Number(saved.fetchedAt);
    ratesAreCached = true;
    renderRates($("search-input").value);
    updateSeoText();
    updateLastUpdateLabel();
    return true;
  } catch (error) {
    console.warn("تعذر استعادة الأسعار المحفوظة:", error);
    return false;
  }
}

function makePrice(labelText, value, extraClass = "") {
  const wrapper = document.createElement("div");
  wrapper.className = `price-item ${extraClass}`.trim();
  const label = document.createElement("label");
  label.textContent = labelText;
  const price = document.createElement("strong");
  price.textContent = formatPrice(value);
  wrapper.append(label, price);
  return wrapper;
}

function createRateCard(item) {
  const card = document.createElement("article");
  card.className = "rate-card";

  const meta = document.createElement("div");
  meta.className = "currency-meta";
  const icon = document.createElement("div");
  icon.className = "currency-icon";
  icon.textContent = getIcon(item);

  const nameWrap = document.createElement("div");
  nameWrap.className = "currency-name";
  const heading = document.createElement("h2");
  heading.textContent = item.name || item.symbol;
  const code = document.createElement("span");
  const typeLabel = item.kind === "crypto" ? "عملة رقمية" : isOil(item) ? (item.unit || "نفط") : item.type === "cheque" ? "صك" : (item.unit || "وحدة");
  code.textContent = `${item.symbol} · ${typeLabel}${item.kind === "currency" ? ` · ${item.type === "cheque" ? "صك" : "كاش"}` : ""}`;
  nameWrap.append(heading, code);
  meta.append(icon, nameWrap);

  const priceBox = document.createElement("div");
  priceBox.className = "prices-box";
  if (item.kind === "crypto") {
    const usdPrice = preciseNumber(item.price_usd ?? item.usd_price ?? item.price);
    priceBox.append(makePrice("السعر بالدولار", usdPrice));
    priceBox.append(makePrice("بالدينار الليبي", rateInLYD(item), "lyd-price"));
  } else {
    priceBox.append(makePrice(isOil(item) ? `السعر (${item.unit || "الوحدة"})` : "السعر الحالي", item.price_lyd ?? item.price));
  }
  card.append(meta, priceBox);

  const details = document.createElement("div");
  details.className = "rate-details";
  const source = document.createElement("span");
  source.textContent = item.source ? `المصدر: ${item.source}` : "";
  const derived = document.createElement("span");
  derived.textContent = item.is_derived ? "سعر محسوب" : "سعر من المصدر";
  details.append(source, derived);
  card.append(details);
  return card;
}

function createMidAd() {
  const midAd = document.createElement("div");
  midAd.className = "ad-banner mid-ad";
  const adText = document.createElement("span");
  adText.textContent = "مساحة إعلانية وسط الجدول (300×250)";
  midAd.append(adText);
  return midAd;
}

function renderRates(filterText = "") {
  const container = $("rates-list");
  container.replaceChildren();
  const query = filterText.trim().toLocaleLowerCase("ar");
  const filtered = tabRates().filter(item =>
    String(item.name || "").toLocaleLowerCase("ar").includes(query) ||
    String(item.symbol || "").toLowerCase().includes(query)
  );

  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "state-message";
    if (activeTab === "crypto") {
      empty.textContent = "تعذر تحميل أسعار العملات الرقمية حالياً، حاول مرة أخرى بعد قليل.";
    } else if (activeTab === "gold" && rates.some(item => item.kind === "metal")) {
      empty.textContent = "لا توجد أسعار مطابقة في قسم الذهب والفضة والنفط حالياً.";
    } else {
      empty.textContent = rates.length ? "لا توجد أسعار مطابقة في هذا القسم حالياً." : "تعذر تحميل الأسعار حالياً.";
    }
    container.append(empty, createMidAd());
    updateCalculatorOptions();
    return;
  }

  filtered.forEach((item, index) => {
    container.append(createRateCard(item));
    // موضع الإعلان الأوسط الأصلي محفوظ: بعد البطاقة الرابعة أو آخر بطاقة إذا كان العدد أقل.
    if (index === Math.min(3, filtered.length - 1)) container.append(createMidAd());
  });
  updateCalculatorOptions();
}

function calculatorRates() {
  return tabRates().filter(item => Number.isFinite(rateInLYD(item)) && rateInLYD(item) > 0);
}

function updateCalculatorOptions() {
  const select = $("calculator-rate");
  const previous = select.value;
  const available = calculatorRates();
  select.replaceChildren();
  available.forEach((item, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${item.name} (${item.symbol}) — ${formatPrice(rateInLYD(item))} د.ل`;
    select.append(option);
  });
  if (!available.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "لا توجد أسعار متاحة في هذا القسم";
    select.append(option);
  } else if (previous && Number(previous) < available.length) {
    select.value = previous;
  }
  calculateFrom(calculatorSource);
}

function calculateFrom(source) {
  calculatorSource = source;
  const selected = calculatorRates()[Number($("calculator-rate").value)];
  const rate = rateInLYD(selected);
  const lydInput = $("calculator-lyd");
  const foreignInput = $("calculator-foreign");
  const amount = preciseNumber(source === "lyd" ? lydInput.value : foreignInput.value);

  if (!selected || !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(amount) || amount < 0) {
    if (source === "lyd") foreignInput.value = "";
    else lydInput.value = "";
    $("calculator-rate-note").textContent = "اختر سعراً وأدخل مبلغاً صحيحاً في إحدى الخانتين";
    return;
  }

  if (source === "lyd") foreignInput.value = amount === 0 ? "0" : String(Number((amount / rate).toFixed(8)));
  else lydInput.value = amount === 0 ? "0" : String(Number((amount * rate).toFixed(8)));

  const unit = selected.unit || (selected.kind === "crypto" ? "عملة" : "وحدة");
  const currencyName = `${selected.name} (${selected.symbol})`;
  $("calculator-foreign-label").textContent = currencyName;
  $("calculator-rate-note").textContent = `سعر ${unit}: ${formatPrice(rate)} د.ل · اكتب في أي خانة للتحويل في الاتجاهين`;
}

async function loadRates() {
  try {
    const response = await fetch(API_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.rates)) throw new Error("صيغة البيانات غير متوقعة: لم يتم العثور على rates[]");

    const freshRates = payload.rates.map(normalizeRate).filter(item => item && item.symbol && item.name &&
      (Number.isFinite(preciseNumber(item.price)) || Number.isFinite(preciseNumber(item.price_lyd)) || Number.isFinite(preciseNumber(item.price_usd))));
    if (!freshRates.length) throw new Error("لم تصل أي أسعار صالحة من الخادم");

    // نسجل وقت نجاح API فور التحقق من استجابته، لا بعد انتظار مصدر الكريبتو.
    const apiFetchedAt = Date.now();
    rates = window.essaleCrypto ? await window.essaleCrypto.merge(freshRates) : freshRates;
    lastSuccessfulFetchAt = apiFetchedAt;
    ratesAreCached = false;
    saveRatesLocally(rates, lastSuccessfulFetchAt);

    updateLastUpdateLabel();
    renderRates($("search-input").value);
    updateSeoText();
  } catch (error) {
    console.error("تعذر تحميل الأسعار من API:", error);
    if (rates.length && lastSuccessfulFetchAt) {
      // لا نغيّر وقت الجلب عند فشل الاتصال؛ نعرض آخر نسخة محفوظة بوضوح.
      ratesAreCached = true;
      updateLastUpdateLabel();
      renderRates($("search-input").value);
      const notice = document.createElement("p");
      notice.className = "state-message cache-notice";
      notice.textContent = `الاتصال بمصدر الأسعار غير متاح حالياً. المعروض آخر أسعار محفوظة على هذا الجهاز، وتم جلبها ${formatAge(lastSuccessfulFetchAt)}؛ قد تكون تغيرت منذ ذلك الوقت.`;
      $("rates-list").prepend(notice);
    } else {
      const lastUpdate = $("last-update");
      if (lastUpdate) lastUpdate.textContent = "تعذر الاتصال — لا توجد أسعار محفوظة";
      const container = $("rates-list");
      container.replaceChildren();
      const message = document.createElement("p");
      message.className = "state-message error";
      message.textContent = "تعذر الاتصال بمصدر الأسعار ولا توجد نسخة أسعار محفوظة على هذا الجهاز.";
      container.append(message, createMidAd());
      updateCalculatorOptions();
    }
  }
}

document.querySelectorAll(".tab-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    activeTab = button.dataset.tab;
    renderRates($("search-input").value);
  });
});

$("search-input").addEventListener("input", event => renderRates(event.target.value));
$("calculator-rate").addEventListener("change", () => calculateFrom(calculatorSource));
$("calculator-lyd").addEventListener("input", () => calculateFrom("lyd"));
$("calculator-foreign").addEventListener("input", () => calculateFrom("foreign"));

// ===== تثبيت السيل كتطبيق (Android / Desktop / iPhone) =====
const installBtn = $("install-btn");
const installPrompt = $("install-prompt");
const installConfirm = $("install-confirm");
const installHelp = $("install-help");
const INSTALL_DISMISS_KEY = "essale-install-dismissed-at";
const INSTALL_DISMISS_DAYS = 7;

function isAppInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    navigator.standalone === true;
}

function isAppleMobile() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function wasInstallPromptDismissed() {
  try {
    const dismissedAt = Number(localStorage.getItem(INSTALL_DISMISS_KEY));
    return dismissedAt > 0 && Date.now() - dismissedAt < INSTALL_DISMISS_DAYS * 86400000;
  } catch (_) { return false; }
}

function showInstallPrompt() {
  if (isAppInstalled() || wasInstallPromptDismissed()) return;
  installPrompt.hidden = false;
  document.body.classList.add("install-open");
}

function hideInstallPrompt(saveDismissal = false) {
  installPrompt.hidden = true;
  document.body.classList.remove("install-open");
  if (saveDismissal) {
    try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch (_) {}
  }
}

function setManualInstallHelp() {
  installHelp.hidden = false;
  if (isAppleMobile()) {
    installHelp.innerHTML = "<ol><li>افتح الموقع في متصفح <strong>Safari</strong>.</li><li>اضغط زر المشاركة أسفل الشاشة.</li><li>اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li><li>اضغط <strong>إضافة</strong>، وستجد السيل بجانب تطبيقاتك.</li></ol>";
    installConfirm.textContent = "فهمت";
  } else {
    installHelp.innerHTML = "<ol><li>افتح قائمة المتصفح (⋮ أو ⋯).</li><li>اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li><li>أكد الإضافة، وسيظهر السيل كأيقونة على جهازك.</li></ol>";
    installConfirm.textContent = "حسنًا";
  }
}

installBtn.addEventListener("click", () => {
  if (deferredPrompt) { showInstallPrompt(); return; }
  showInstallPrompt();
  if (isAppleMobile()) setManualInstallHelp();
});

installConfirm.addEventListener("click", async () => {
  if (deferredPrompt) {
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") hideInstallPrompt();
      else hideInstallPrompt(true);
    } catch (error) {
      console.warn("تعذر فتح نافذة تثبيت التطبيق:", error);
      setManualInstallHelp();
    }
    return;
  }
  if (!installHelp.hidden) hideInstallPrompt(true);
  else setManualInstallHelp();
});

$("install-close").addEventListener("click", () => hideInstallPrompt(true));
$("install-later").addEventListener("click", () => hideInstallPrompt(true));
installPrompt.addEventListener("click", event => {
  if (event.target === installPrompt) hideInstallPrompt(true);
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredPrompt = event;
  installBtn.style.display = "block";
  installConfirm.textContent = "تثبيت التطبيق";
  installHelp.hidden = true;
  if (!wasInstallPromptDismissed()) showInstallPrompt();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  installBtn.style.display = "none";
  hideInstallPrompt();
  try { localStorage.removeItem(INSTALL_DISMISS_KEY); } catch (_) {}
});

if (isAppleMobile() && !isAppInstalled()) {
  installBtn.style.display = "block";
  installBtn.textContent = "📲 أضف للشاشة";
}

// إظهار دعوة التثبيت بعد تحميل الصفحة، مع عدم إزعاج من ثبّت التطبيق أو رفضها مؤخرًا.
if (!isAppInstalled() && !wasInstallPromptDismissed()) {
  window.setTimeout(() => {
    if (isAppleMobile()) setManualInstallHelp();
    showInstallPrompt();
  }, 1400);
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .catch(error => console.warn("تعذر تسجيل Service Worker:", error));
  });
}

// اعرض النسخة المحفوظة فور فتح الصفحة، ثم اطلب أسعاراً أحدث من API.
restoreRatesLocally();
loadRates();
setInterval(loadRates, 60000);
setInterval(updateLastUpdateLabel, 15000);

async function loadNews() {
  try {
    const r = await fetch("https://api.orcaxo.com/api/news/ly/", { cache: "no-store" });
    const data = await r.json();
    const list = document.getElementById("news-list");
    if (!list) return;
    const ad = '<li class="ad-slot">مساحة إعلانية (300×250)</li>';
    let html = ad;
    data.news.forEach((n, i) => {
      html += `<li><a href="${n.url}" target="_blank" rel="noopener">${n.title}</a> <small>${n.source || ""}</small></li>`;
      if ((i + 1) % 8 === 0) html += ad;
    });
    list.innerHTML = html + ad;
  } catch (e) { console.warn("news", e); }
}
loadNews();

document.querySelectorAll(".tab-btn").forEach(button => {
  button.addEventListener("click", () => {
    const isNews = button.dataset.tab === "news";
    document.getElementById("news-section").hidden = !isNews;
    document.getElementById("rates-list").hidden = isNews;
    document.querySelector(".search-box").hidden = isNews;
    document.querySelector(".calculator").hidden = isNews;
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

function tabRates(){return tabRates0().slice().sort(cmpRate);}

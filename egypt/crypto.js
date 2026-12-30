/*
 * حقنة أسعار الكريبتو (مستقلة): تجيب الأسعار بالدولار من Binance (والاحتياطي CoinGecko)
 * وتدمجها في rates[] بنفس الشكل اللي app.js فاهمه: kind="crypto" و price بالدولار.
 * لو الملف ده وقع أو المنصات وقفت: الموقع يكمل شغال عادي من غير قسم الكريبتو.
 * app.js بيناديها في سطر واحد: window.essaleCrypto.merge(rates)
 */
(function () {
  "use strict";

  // العملات المعروضة. pair = زوج Binance مقابل USDT، cg = اسمها في CoinGecko
  var COINS = [
    { symbol: "BTC",  name: "بيتكوين",             pair: "BTCUSDT",  cg: "bitcoin" },
    { symbol: "ETH",  name: "إيثريوم",             pair: "ETHUSDT",  cg: "ethereum" },
    { symbol: "USDT", name: "تيثر",                pair: null,       cg: "tether", fixed: 1 },
    { symbol: "BNB",  name: "بينانس كوين",         pair: "BNBUSDT",  cg: "binancecoin" },
    { symbol: "SOL",  name: "سولانا",              pair: "SOLUSDT",  cg: "solana" },
    { symbol: "XRP",  name: "ريبل",                pair: "XRPUSDT",  cg: "ripple" },
    { symbol: "USDC", name: "يو إس دي كوين",       pair: "USDCUSDT", cg: "usd-coin" },
    { symbol: "DOGE", name: "دوجكوين",             pair: "DOGEUSDT", cg: "dogecoin" },
    { symbol: "ADA",  name: "كاردانو",             pair: "ADAUSDT",  cg: "cardano" },
    { symbol: "TRX",  name: "ترون",                pair: "TRXUSDT",  cg: "tron" },
    { symbol: "LINK", name: "تشين لينك",           pair: "LINKUSDT", cg: "chainlink" },
    { symbol: "AVAX", name: "أفالانش",             pair: "AVAXUSDT", cg: "avalanche-2" },
    { symbol: "TON",  name: "تونكوين",             pair: "TONUSDT",  cg: "the-open-network" },
    { symbol: "SHIB", name: "شيبا إينو",           pair: "SHIBUSDT", cg: "shiba-inu" },
    { symbol: "DOT",  name: "بولكادوت",            pair: "DOTUSDT",  cg: "polkadot" },
    { symbol: "BCH",  name: "بيتكوين كاش",         pair: "BCHUSDT",  cg: "bitcoin-cash" },
    { symbol: "LTC",  name: "لايتكوين",            pair: "LTCUSDT",  cg: "litecoin" },
    { symbol: "ETC",  name: "إيثريوم كلاسيك",      pair: "ETCUSDT",  cg: "ethereum-classic" },
    { symbol: "NEAR", name: "نيير",                pair: "NEARUSDT", cg: "near" },
    { symbol: "APT",  name: "أبتوس",               pair: "APTUSDT",  cg: "aptos" },
    { symbol: "SUI",  name: "سوي",                 pair: "SUIUSDT",  cg: "sui" },
    { symbol: "FIL",  name: "فايل كوين",           pair: "FILUSDT",  cg: "filecoin" },
    { symbol: "ARB",  name: "أربيتروم",            pair: "ARBUSDT",  cg: "arbitrum" },
    { symbol: "OP",   name: "أوبتيميزم",           pair: "OPUSDT",   cg: "optimism" },
    { symbol: "UNI",  name: "يونيسواب",            pair: "UNIUSDT",  cg: "uniswap" },
    { symbol: "AAVE", name: "آيف",                 pair: "AAVEUSDT", cg: "aave" },
    { symbol: "ATOM", name: "كوزموس",              pair: "ATOMUSDT", cg: "cosmos" },
    { symbol: "XLM",  name: "ستيلر",               pair: "XLMUSDT",  cg: "stellar" },
    { symbol: "HBAR", name: "هيديرا",              pair: "HBARUSDT", cg: "hedera-hashgraph" },
    { symbol: "ICP",  name: "إنترنت كمبيوتر",      pair: "ICPUSDT",  cg: "internet-computer" }
  ];

  var BINANCE = [
    "https://data-api.binance.vision/api/v3/ticker/price",
    "https://api.binance.com/api/v3/ticker/price"
  ];
  var COINGECKO = "https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&ids=";
  var CACHE_MS = 55000;     // أقل من دقيقة: يتجدد مع كل تحديث للصفحة بدون ضغط على المنصة
  var STALE_MS = 600000;    // لو المنصات وقفت نعرض آخر سعر لحد 10 دقايق بس
  var cache = { at: 0, items: [] };

  function getJSON(url) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 7000);
    return fetch(url, { signal: ctrl.signal, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { clearTimeout(timer); return d; }, function (e) { clearTimeout(timer); throw e; });
  }

  function validPrice(v) { v = Number(v); return isFinite(v) && v > 0 ? v : null; }

  function fromBinance(base) {
    var symbols = COINS.filter(function (c) { return c.pair; }).map(function (c) { return c.pair; });
    return getJSON(base + "?symbols=" + encodeURIComponent(JSON.stringify(symbols))).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error("bad binance payload");
      var map = {};
      rows.forEach(function (r) { map[r.symbol] = validPrice(r.price); });
      return { source: "Binance", prices: COINS.map(function (c) { return c.pair ? map[c.pair] : null; }) };
    });
  }

  function fromCoinGecko() {
    var ids = COINS.map(function (c) { return c.cg; }).join(",");
    return getJSON(COINGECKO + ids).then(function (data) {
      return { source: "CoinGecko", prices: COINS.map(function (c) { return validPrice(data && data[c.cg] && data[c.cg].usd); }) };
    });
  }

  function load() {
    var tries = BINANCE.map(function (b) { return function () { return fromBinance(b); }; });
    tries.push(fromCoinGecko);
    var chain = Promise.reject(new Error("start"));
    tries.forEach(function (t) { chain = chain.catch(t); });
    return chain.then(function (res) {
      var items = [];
      COINS.forEach(function (c, i) {
        var usd = c.fixed || res.prices[i];
        if (!usd) return;
        items.push({
          symbol: c.symbol, name: c.name, kind: "crypto", unit: "وحدة", type: "cash",
          price: usd, price_usd: usd,          // بالدولار؛ الواجهة تحسب الدينار من سعر USD كاش
          is_derived: !!c.fixed,               // تيثر = 1 دولار تقريباً فنعلّمه "محسوب"
          source: c.fixed ? "سعر مرجعي (1$)" : res.source
          // مفيش updated_at عشان "آخر تحديث" فوق يفضل لأسعار العملات بس
        });
      });
      if (!items.length) throw new Error("no crypto prices");
      return items;
    });
  }

  function getCrypto() {
    var now = Date.now();
    if (cache.items.length && now - cache.at < CACHE_MS) return Promise.resolve(cache.items);
    return load().then(function (items) {
      cache = { at: Date.now(), items: items };
      return items;
    }).catch(function (err) {
      console.warn("تعذر تحميل أسعار الكريبتو:", err);
      return cache.items.length && now - cache.at < STALE_MS ? cache.items : [];
    });
  }

  /* يضيف الكريبتو لقائمة الأسعار. أي كريبتو جاي من API بتاعك بيتشال إلا لو بعت price_usd صريح */
  function merge(rates) {
    return getCrypto().then(function (crypto) {
      var kept = rates.filter(function (r) {
        if (r.kind !== "crypto") return true;
        return !crypto.length && isFinite(Number(r.price_usd));
      });
      return kept.concat(crypto);
    }).catch(function () { return rates; });
  }

  window.essaleCrypto = { merge: merge };
})();

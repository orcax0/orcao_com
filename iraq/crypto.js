(function(){'use strict';
const COINS=[
['BTC','بيتكوين','bitcoin'],['ETH','إيثريوم','ethereum'],['USDT','تيثر','tether'],['BNB','بينانس كوين','binancecoin'],['SOL','سولانا','solana'],['XRP','ريبل','ripple'],['USDC','يو إس دي كوين','usd-coin'],['DOGE','دوجكوين','dogecoin'],['ADA','كاردانو','cardano'],['TRX','ترون','tron'],['AVAX','أفالانش','avalanche-2'],['LINK','تشين لينك','chainlink'],['TON','تونكوين','the-open-network'],['SHIB','شيبا إينو','shiba-inu'],['DOT','بولكادوت','polkadot'],['BCH','بيتكوين كاش','bitcoin-cash'],['LTC','لايتكوين','litecoin'],['UNI','يوني سواب','uniswap'],['XLM','ستيلر','stellar'],['ETC','إيثريوم كلاسيك','ethereum-classic'],['HBAR','هيديرا','hedera-hashgraph'],['SUI','سوي','sui'],['APT','أبتوس','aptos'],['NEAR','نيير','near'],['ICP','إنترنت كمبيوتر','internet-computer'],['FIL','فايل كوين','filecoin'],['ARB','أربيتروم','arbitrum'],['OP','أوبتيمزم','optimism'],['AAVE','آيف','aave'],['PEPE','بيبي','pepe']
];
const BINANCE=['https://data-api.binance.vision/api/v3/ticker/price','https://api.binance.com/api/v3/ticker/price'];
const cache={items:[],at:0},CACHE=45000,STALE=600000;
async function json(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await fetch(url,{signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json();}finally{clearTimeout(t);}}
const valid=x=>Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
async function binance(){let last;for(const base of BINANCE){try{const pairs=COINS.filter(c=>c[0]!=='USDT').map(c=>c[0]+'USDT');const rows=await json(base+'?symbols='+encodeURIComponent(JSON.stringify(pairs)));const map={};rows.forEach(x=>map[x.symbol]=valid(x.price));return map;}catch(e){last=e;}}throw last||Error('Binance unavailable');}
async function gecko(){const ids=COINS.filter(c=>c[0]!=='USDT').map(c=>c[2]).join(',');const d=await json('https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&ids='+encodeURIComponent(ids));const m={};COINS.forEach(c=>{if(c[0]!=='USDT')m[c[0]]=valid(d[c[2]]&&d[c[2]].usd);});return m;}
async function load(){let map={},source='Binance';try{map=await binance();}catch(e){source='CoinGecko';}
if(COINS.some(c=>c[0]!=='USDT'&&!map[c[0]])){try{const backup=await gecko();COINS.forEach(c=>{if(!map[c[0]]&&backup[c[0]])map[c[0]]=backup[c[0]];});if(source==='Binance')source='Binance + CoinGecko';}catch(e){if(!Object.keys(map).length)throw e;}}
const items=COINS.map(c=>({symbol:c[0],name:c[1],kind:'crypto',market:'crypto',unit:'عملة',price_usd:c[0]==='USDT'?1:map[c[0]],source:c[0]==='USDT'?'مرجعي (1 دولار)':source,updated_at:new Date().toISOString()})).filter(x=>valid(x.price_usd));if(!items.length)throw Error('No crypto data');return items;}
async function get(){if(cache.items.length&&Date.now()-cache.at<CACHE)return cache.items;try{const items=await load();cache.items=items;cache.at=Date.now();return items;}catch(e){console.warn('Crypto feed unavailable',e);return cache.items.length&&Date.now()-cache.at<STALE?cache.items:[];}}
window.iraqCrypto={get};
})();

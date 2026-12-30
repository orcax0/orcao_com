
(function () {
"use strict";

const COINS = [
['BTC','بيتكوين','bitcoin'],
['ETH','إيثريوم','ethereum'],
['USDT','تيثر','tether'],
['BNB','بينانس كوين','binancecoin'],
['SOL','سولانا','solana'],
['XRP','ريبل','ripple'],
['USDC','يو إس دي كوين','usd-coin'],
['DOGE','دوجكوين','dogecoin'],
['ADA','كاردانو','cardano'],
['TRX','ترون','tron'],
['AVAX','أفالانش','avalanche-2'],
['LINK','تشين لينك','chainlink'],
['TON','تونكوين','the-open-network'],
['SHIB','شيبا إينو','shiba-inu'],
['DOT','بولكادوت','polkadot'],
['BCH','بيتكوين كاش','bitcoin-cash'],
['LTC','لايتكوين','litecoin'],
['UNI','يوني سواب','uniswap'],
['XLM','ستيلر','stellar'],
['ETC','إيثريوم كلاسيك','ethereum-classic'],
['HBAR','هيديرا','hedera-hashgraph'],
['SUI','سوي','sui'],
['APT','أبتوس','aptos'],
['NEAR','نيير','near'],
['ICP','إنترنت كمبيوتر','internet-computer'],
['FIL','فايل كوين','filecoin'],
['ARB','أربيتروم','arbitrum'],
['OP','أوبتيمزم','optimism'],
['AAVE','آيف','aave'],
['PEPE','بيبي','pepe']
];

const BINANCE = [
'https://data-api.binance.vision/api/v3/ticker/price',
'https://api.binance.com/api/v3/ticker/price'
];

const cache = { items: [], at: 0 };
const CACHE = 45000;
const STALE = 600000;
const TIMEOUT = 15000;

async function json(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);

    try {
        const response = await fetch(url, {
            signal: controller.signal,
            cache: 'no-store'
        });

        if (!response.ok) {
            throw Error('HTTP ' + response.status);
        }

        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

const valid = value =>
    Number.isFinite(Number(value)) && Number(value) > 0
        ? Number(value)
        : null;

async function binance() {
    const symbols = COINS
        .filter(coin => coin[0] !== 'USDT')
        .map(coin => coin[0] + 'USDT');

    const urlParams = '?symbols=' + encodeURIComponent(
        JSON.stringify(symbols)
    );

    let lastError;

    for (const base of BINANCE) {
        try {
            const rows = await json(base + urlParams);

            if (!Array.isArray(rows)) {
                throw Error('Invalid Binance response');
            }

            const map = {};

            for (const row of rows) {
                if (row.symbol && row.symbol.endsWith('USDT')) {
                    const symbol = row.symbol.slice(0, -4);
                    map[symbol] = valid(row.price);
                }
            }

            if (!Object.keys(map).length) {
                throw Error('No matching Binance prices');
            }

            return map;

        } catch (error) {
            lastError = error;
        }
    }

    throw lastError || Error('Binance unavailable');
}

async function gecko() {
    const coins = COINS.filter(coin => coin[0] !== 'USDT');
    const ids = coins.map(coin => coin[2]).join(',');

    const data = await json(
        'https://api.coingecko.com/api/v3/simple/price' +
        '?vs_currencies=usd&ids=' + encodeURIComponent(ids)
    );

    const map = {};

    for (const coin of coins) {
        map[coin[0]] = valid(data[coin[2]]?.usd);
    }

    return map;
}

async function load() {
    let map = {};
    let source = 'Binance';

    try {
        map = await binance();
    } catch (error) {
        console.warn('Binance unavailable:', error);
        source = 'CoinGecko';
    }

    const missing = COINS.some(
        coin => coin[0] !== 'USDT' && !map[coin[0]]
    );

    if (missing) {
        try {
            const backup = await gecko();

            for (const coin of COINS) {
                if (
                    coin[0] !== 'USDT' &&
                    !map[coin[0]] &&
                    backup[coin[0]]
                ) {
                    map[coin[0]] = backup[coin[0]];
                }
            }

            if (source === 'Binance') {
                source = 'Binance + CoinGecko';
            }

        } catch (error) {
            console.warn('CoinGecko unavailable:', error);

            if (!Object.keys(map).length) {
                throw error;
            }
        }
    }

    const now = new Date().toISOString();

    const items = COINS.map(coin => ({
        symbol: coin[0],
        name: coin[1],
        kind: 'crypto',
        market: 'crypto',
        unit: 'عملة',
        price_usd: coin[0] === 'USDT' ? 1 : map[coin[0]],
        source: coin[0] === 'USDT' ? 'مرجعي (1 دولار)' : source,
        updated_at: now
    })).filter(item => valid(item.price_usd));

    if (!items.length) {
        throw Error('No crypto data');
    }

    return items;
}

async function get() {
    if (
        cache.items.length &&
        Date.now() - cache.at < CACHE
    ) {
        return cache.items;
    }

    try {
        const items = await load();

        cache.items = items;
        cache.at = Date.now();

        return items;

    } catch (error) {
        console.warn('Crypto feed unavailable:', error);

        return (
            cache.items.length &&
            Date.now() - cache.at < STALE
        ) ? cache.items : [];
    }
}

window.sudanCrypto = { get };

})();


// Exchange rates: how much of each currency one Canadian dollar buys.
// The app asks the free Frankfurter service (no key needed) for today's rates
// and falls back to these rough figures when it is offline or a currency is missing.

export const CURRENCIES = [
  { code: 'CAD', name: 'Canadian dollar' },
  { code: 'USD', name: 'United States dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British pound' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'KRW', name: 'South Korean won' },
  { code: 'THB', name: 'Thai baht' },
  { code: 'IDR', name: 'Indonesian rupiah' },
  { code: 'INR', name: 'Indian rupee' },
  { code: 'MXN', name: 'Mexican peso' },
  { code: 'ISK', name: 'Icelandic króna' },
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'ZAR', name: 'South African rand' },
  { code: 'AED', name: 'Emirati dirham' },
  { code: 'MAD', name: 'Moroccan dirham' },
  { code: 'COP', name: 'Colombian peso' },
  { code: 'PEN', name: 'Peruvian sol' },
];

export const FALLBACK_RATES = {
  CAD: 1, USD: 0.72, EUR: 0.66, GBP: 0.56, JPY: 108, KRW: 1000, THB: 24.5, IDR: 11800,
  INR: 61, MXN: 13.2, ISK: 99, AUD: 1.1, ZAR: 13.1, AED: 2.65, MAD: 6.7, COP: 2950, PEN: 2.7,
};

const CACHE_KEY = 'trip-planner:rates';
const ONE_DAY = 24 * 60 * 60 * 1000;

export async function loadRates() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.savedAt < ONE_DAY) return cached;
  } catch {
    /* ignore a broken cache */
  }
  try {
    const res = await fetch('https://api.frankfurter.dev/v1/latest?base=CAD');
    if (!res.ok) throw new Error(`Rates request failed: ${res.status}`);
    const data = await res.json();
    const result = {
      rates: { ...FALLBACK_RATES, ...data.rates, CAD: 1 },
      live: Object.keys(data.rates || {}),
      date: data.date,
      savedAt: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(result));
    return result;
  } catch {
    return { rates: FALLBACK_RATES, live: [], date: null, savedAt: Date.now() };
  }
}

/** Convert an amount in `currency` to Canadian dollars. */
export function toHome(amount, currency, rates) {
  const rate = rates[currency] || FALLBACK_RATES[currency] || 1;
  return (Number(amount) || 0) / rate;
}

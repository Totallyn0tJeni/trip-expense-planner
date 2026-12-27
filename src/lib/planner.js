// Pure planning logic: no React, no browser. Everything here is easy to test.
import { DESTINATIONS } from '../data/destinations.js';

export const CATEGORIES = [
  { id: 'flights', label: 'Flights', color: '#2f6f9f' },
  { id: 'stay', label: 'Places to stay', color: '#e9674f' },
  { id: 'food', label: 'Food and drinks', color: '#e3a83b' },
  { id: 'transport', label: 'Getting around', color: '#2a8c82' },
  { id: 'activities', label: 'Activities and tours', color: '#8a5cc2' },
  { id: 'extras', label: 'Shopping and extras', color: '#7a8597' },
];

const STYLE = {
  budget: { stay: 0.45, food: 0.55, local: 0.8, activity: 0.75, flight: 0.9 },
  comfort: { stay: 1, food: 1, local: 1, activity: 1, flight: 1 },
  luxury: { stay: 2.6, food: 2.0, local: 2.2, activity: 1.5, flight: 2.6 },
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDateString(date) {
  return date.toISOString().slice(0, 10);
}

/** Number of nights and days between two dates written as YYYY-MM-DD. */
export function tripLength(start, end) {
  const a = parseDate(start);
  const b = parseDate(end);
  if (!a || !b || b < a) return { nights: 0, days: 0 };
  const nights = Math.round((b - a) / MS_PER_DAY);
  return { nights, days: nights + 1 };
}

export function haversineKm(a, b) {
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const roundTo = (n, step) => Math.round(n / step) * step;

/** Round-trip economy fare per person, in Canadian dollars (an estimate). */
export function estimateFlightPerPerson(origin, dest, month, style = 'comfort') {
  const km = haversineKm(origin, dest);
  if (km < 80) return 0;
  let fare;
  if (km < 1500) fare = 140 + 0.2 * km;
  else if (km < 5000) fare = 200 + 0.12 * km;
  else fare = 320 + 0.095 * km;
  const peak = [6, 7, 8, 12].includes(month) ? 1.25 : [1, 2, 11].includes(month) ? 0.9 : 1;
  return roundTo(fare * peak * (STYLE[style] || STYLE.comfort).flight, 10);
}

/** Full cost estimate for one destination, broken into budget categories. */
export function estimateTrip(plan, dest, origin) {
  const style = STYLE[plan.style] || STYLE.comfort;
  const travelers = Math.max(1, Number(plan.travelers) || 1);
  const { nights, days } = tripLength(plan.startDate, plan.endDate);
  const month = (parseDate(plan.startDate) || new Date()).getUTCMonth() + 1;
  const rooms = Math.ceil(travelers / 2);

  const categories = {
    flights: estimateFlightPerPerson(origin, dest, month, plan.style) * travelers,
    stay: dest.daily.stay * style.stay * rooms * nights,
    food: dest.daily.food * style.food * travelers * days,
    transport: dest.daily.local * style.local * travelers * days,
    // Same plan the itinerary page builds, so both pages agree.
    activities: itineraryCost(buildItinerary(plan, dest), travelers),
  };
  const subtotal = Object.values(categories).reduce((a, b) => a + b, 0);
  categories.extras = subtotal * 0.08;
  for (const key of Object.keys(categories)) {
    if (key !== 'activities') categories[key] = roundTo(categories[key], 5);
  }

  const total = Object.values(categories).reduce((a, b) => a + b, 0);
  return { categories, total, perPerson: roundTo(total / travelers, 5), nights, days, travelers };
}

/** Rank every destination for a plan. Best match first. */
export function suggestDestinations(plan, origin) {
  const month = (parseDate(plan.startDate) || new Date()).getUTCMonth() + 1;
  const interests = plan.interests || [];
  const budget = Number(plan.budget) || 0;

  return DESTINATIONS.filter((dest) => haversineKm(origin, dest) > 100)
    .map((dest) => {
      const estimate = estimateTrip(plan, dest, origin);
      const matched = dest.tags.filter((t) => interests.includes(t));
      const interestScore = interests.length ? matched.length / interests.length : 0.5;

      let budgetScore = 0.6;
      if (budget > 0) {
        const ratio = estimate.total / budget;
        budgetScore = ratio <= 1 ? 1 - (1 - ratio) * 0.25 : Math.max(0, 1 - (ratio - 1) * 1.6);
      }
      const inSeason = dest.bestMonths.includes(month);
      const seasonScore = inSeason ? 1 : 0.4;

      const score = 0.45 * interestScore + 0.35 * budgetScore + 0.2 * seasonScore;
      return {
        dest,
        estimate,
        matched,
        inSeason,
        fitsBudget: budget > 0 ? estimate.total <= budget : null,
        overBy: budget > 0 ? Math.max(0, estimate.total - budget) : 0,
        score: Math.round(score * 100),
      };
    })
    .sort((a, b) => b.score - a.score || a.estimate.total - b.estimate.total);
}

// Small seeded random generator, so the same search always shows the same sample flights.
export function seededRandom(seedText) {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let idCounter = 0;
export const newId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${(idCounter++).toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;

const FILLERS = {
  morning: 'Slow breakfast at a local café',
  afternoon: 'Free time to wander the neighbourhood',
  evening: 'Dinner somewhere the locals recommend',
};

export const SLOTS = ['morning', 'afternoon', 'evening'];
export const SLOT_LABELS = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' };

/** Day-by-day plan. Activities matching the traveller's interests come first. */
export function buildItinerary(plan, dest) {
  const style = STYLE[plan.style] || STYLE.comfort;
  const { days } = tripLength(plan.startDate, plan.endDate);
  const start = parseDate(plan.startDate);
  if (!days || !start) return [];

  const interests = plan.interests || [];
  const pool = [...dest.activities]
    .map((a, i) => ({ ...a, rank: (interests.includes(a.tag) ? 0 : 1) * 100 + i }))
    .sort((a, b) => a.rank - b.rank);
  const used = new Set();

  const take = (slot) => {
    let pick = pool.find((a) => !used.has(a.name) && a.slot === slot);
    if (!pick) pick = pool.find((a) => !used.has(a.name) && a.slot === 'any');
    if (!pick) return { id: newId('item'), name: FILLERS[slot], tag: 'free', cost: 0, slot, kind: 'free' };
    used.add(pick.name);
    return {
      id: newId('item'),
      name: pick.name,
      tag: pick.tag,
      cost: roundTo(pick.cost * style.activity, 1),
      slot,
      kind: 'activity',
    };
  };
  const travel = (name, slot) => ({ id: newId('item'), name, tag: 'travel', cost: 0, slot, kind: 'travel' });

  const result = [];
  for (let i = 0; i < days; i++) {
    const date = new Date(start.getTime() + i * MS_PER_DAY);
    const items = [];
    const first = i === 0;
    const last = i === days - 1 && days > 1;
    if (first) {
      items.push(travel(`Fly in to ${dest.city} and check in`, 'morning'));
      items.push(days === 1 ? take('afternoon') : travel('Settle in and get a transit card or local SIM card', 'afternoon'));
      items.push(take('evening'));
    } else if (last) {
      items.push(take('morning'));
      items.push(travel('Check out and head to the airport', 'afternoon'));
      items.push(travel('Fly home', 'evening'));
    } else {
      for (const slot of SLOTS) items.push(take(slot));
    }
    result.push({ id: newId('day'), date: toDateString(date), items });
  }
  return result;
}

export function itineraryCost(itinerary, travelers) {
  const per = itinerary.reduce(
    (sum, day) => sum + day.items.reduce((s, item) => s + (Number(item.cost) || 0), 0),
    0,
  );
  return per * Math.max(1, Number(travelers) || 1);
}

const HUBS = {
  Europe: ['London', 'Frankfurt', 'Amsterdam', 'Paris', 'Reykjavík', 'Montreal'],
  Asia: ['Vancouver', 'Tokyo', 'Seoul', 'Dubai', 'Doha', 'Istanbul'],
  'Middle East': ['Doha', 'Istanbul', 'London', 'Frankfurt'],
  Africa: ['Doha', 'Istanbul', 'Amsterdam', 'Frankfurt', 'Paris'],
  'Caribbean and Latin America': ['Mexico City', 'Bogotá', 'Panama City', 'Miami', 'Houston'],
  'North America': ['Chicago', 'Calgary', 'Montreal', 'Toronto'],
  Pacific: ['Vancouver', 'Los Angeles', 'San Francisco'],
};

// Connections that make geographic sense for a few long routes.
const HUB_OVERRIDES = {
  HND: ['Vancouver', 'Seoul', 'Hong Kong', 'Chicago'],
  ICN: ['Vancouver', 'Tokyo', 'Hong Kong', 'Chicago'],
  BKK: ['Vancouver', 'Tokyo', 'Seoul', 'Hong Kong', 'Taipei', 'Doha'],
  DPS: ['Vancouver', 'Tokyo', 'Seoul', 'Hong Kong', 'Singapore'],
  GOI: ['Doha', 'Dubai', 'Mumbai', 'Delhi', 'London'],
  SYD: ['Vancouver', 'Los Angeles', 'San Francisco', 'Honolulu'],
  CPT: ['Doha', 'Istanbul', 'Amsterdam', 'Frankfurt', 'Johannesburg'],
};

const AIRLINES = {
  Europe: ['Air Canada', 'Air Transat', 'KLM', 'Lufthansa', 'British Airways', 'Air France', 'Icelandair'],
  Asia: ['Air Canada', 'Japan Airlines', 'Korean Air', 'Cathay Pacific', 'Emirates', 'Qatar Airways'],
  'Middle East': ['Emirates', 'Qatar Airways', 'Air Canada', 'Turkish Airlines'],
  Africa: ['Royal Air Maroc', 'Qatar Airways', 'Turkish Airlines', 'KLM', 'Lufthansa'],
  'Caribbean and Latin America': ['Air Canada', 'WestJet', 'Aeroméxico', 'Avianca', 'Copa Airlines', 'Air Transat'],
  'North America': ['Air Canada', 'WestJet', 'Porter Airlines', 'Flair Airlines', 'Delta', 'United Airlines'],
  Pacific: ['Air Canada', 'WestJet', 'Hawaiian Airlines', 'Qantas', 'United Airlines'],
};

const hoursText = (h) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')} min`;
const clockText = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const suffix = h24 >= 12 ? 'p.m.' : 'a.m.';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m % 60).padStart(2, '0')} ${suffix}`;
};

function makeLeg(rand, km, stops, hubs) {
  const air = km / 820 + 0.6;
  const layovers = Array.from({ length: stops }, () => 1.2 + rand() * 3);
  const via = [];
  const pool = [...hubs];
  for (let i = 0; i < stops && pool.length; i++) via.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const hours = air * (1 + stops * 0.08) + layovers.reduce((a, b) => a + b, 0);
  const depart = roundTo(360 + rand() * 900, 5); // between 6 a.m. and 9 p.m.
  return { departs: clockText(depart), duration: hoursText(hours), hours, stops, via };
}

/**
 * Sample flight options. These are realistic-looking examples built from the
 * distance and season, not live prices. The app links to real search sites.
 */
export function sampleFlights(plan, dest, origin) {
  const km = haversineKm(origin, dest);
  if (km < 80) return [];
  const month = (parseDate(plan.startDate) || new Date()).getUTCMonth() + 1;
  const base = estimateFlightPerPerson(origin, dest, month, plan.style);
  const rand = seededRandom(`${origin.airport}-${dest.airport}-${plan.startDate}-${plan.endDate}`);
  const hubs = (HUB_OVERRIDES[dest.airport] || HUBS[dest.region] || HUBS['North America']).filter(
    (h) => h !== dest.city && h !== origin.name,
  );
  const airlines = AIRLINES[dest.region] || AIRLINES['North America'];
  // Smaller airports usually need a connection, whatever the distance.
  const needsConnection = ['CUZ', 'RAK', 'GOI', 'CTG', 'DPS'].includes(dest.airport);
  const nonstopPossible =
    !needsConnection && (km < 7000 || (['Asia', 'Middle East'].includes(dest.region) && km < 12500));

  const shapes = [
    { stops: nonstopPossible ? 0 : 1, factor: 1.18 },
    { stops: 1, factor: 0.92 },
    { stops: 1, factor: 1.0 },
    { stops: 2, factor: 0.82 },
    { stops: nonstopPossible ? 0 : 1, factor: 1.3 },
  ];

  const options = shapes.map((shape, i) => {
    const airline = airlines[Math.floor(rand() * airlines.length)];
    const outbound = makeLeg(rand, km, shape.stops, hubs);
    const inbound = makeLeg(rand, km, shape.stops, hubs);
    const price = roundTo(base * shape.factor * (0.94 + rand() * 0.12), 5);
    return { id: `flight-${i}`, airline, outbound, inbound, pricePerPerson: price };
  });

  const cheapest = Math.min(...options.map((o) => o.pricePerPerson));
  const fastest = Math.min(...options.map((o) => o.outbound.hours + o.inbound.hours));
  return options
    .map((o) => ({
      ...o,
      cheapest: o.pricePerPerson === cheapest,
      fastest: o.outbound.hours + o.inbound.hours === fastest,
    }))
    .sort((a, b) => a.pricePerPerson - b.pricePerPerson);
}

/** Links that open a real flight search with the same route and dates filled in. */
export function flightSearchLinks(plan, dest, origin) {
  const from = origin.airport;
  const to = dest.airport;
  const go = plan.startDate;
  const back = plan.endDate;
  const n = Math.max(1, Number(plan.travelers) || 1);
  const google = `https://www.google.com/travel/flights?q=${encodeURIComponent(
    `Flights from ${from} to ${to} on ${go} through ${back} for ${n} ${n === 1 ? 'adult' : 'adults'}`,
  )}`;
  const kayak = `https://www.kayak.com/flights/${from}-${to}/${go}/${back}/${n}adults`;
  const skyscanner = `https://www.skyscanner.ca/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${go
    .slice(2)
    .replace(/-/g, '')}/${back.slice(2).replace(/-/g, '')}/?adultsv2=${n}`;
  return [
    { label: 'Google Flights', url: google },
    { label: 'Kayak', url: kayak },
    { label: 'Skyscanner', url: skyscanner },
  ];
}

/** Totals for the budget page. Amounts are in Canadian dollars. */
export function budgetSummary(planned, expenses) {
  const spent = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  for (const e of expenses) spent[e.category] = (spent[e.category] || 0) + (Number(e.amountHome) || 0);
  const plannedTotal = CATEGORIES.reduce((s, c) => s + (Number(planned[c.id]) || 0), 0);
  const spentTotal = Object.values(spent).reduce((a, b) => a + b, 0);
  return { spent, plannedTotal, spentTotal, remaining: plannedTotal - spentTotal };
}

/** Who owes whom, when travellers paid for shared costs. */
export function settleUp(expenses, people) {
  if (!people.length) return [];
  const paid = Object.fromEntries(people.map((p) => [p, 0]));
  let total = 0;
  for (const e of expenses) {
    const amt = Number(e.amountHome) || 0;
    total += amt;
    if (e.paidBy in paid) paid[e.paidBy] += amt;
  }
  const share = total / people.length;
  const balances = people.map((p) => ({ person: p, balance: paid[p] - share }));
  const owe = balances.filter((b) => b.balance < -0.5).map((b) => ({ ...b }));
  const get = balances.filter((b) => b.balance > 0.5).map((b) => ({ ...b }));
  const transfers = [];
  for (const o of owe) {
    for (const g of get) {
      if (o.balance >= -0.5) break;
      if (g.balance <= 0.5) continue;
      const amt = Math.min(-o.balance, g.balance);
      transfers.push({ from: o.person, to: g.person, amount: Math.round(amt * 100) / 100 });
      o.balance += amt;
      g.balance -= amt;
    }
  }
  return transfers;
}

export function formatMoney(amount, currency = 'CAD', decimals = 0) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(Number(amount) || 0);
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPARTURE_CITIES } from '../src/data/cities.js';
import { DESTINATIONS, findDestination } from '../src/data/destinations.js';
import {
  budgetSummary, buildItinerary, estimateTrip, flightSearchLinks, haversineKm,
  sampleFlights, settleUp, suggestDestinations, tripLength,
} from '../src/lib/planner.js';

const toronto = DEPARTURE_CITIES[0];
const plan = {
  origin: 'toronto', startDate: '2027-05-01', endDate: '2027-05-08', travelers: 2,
  budget: 4000, style: 'comfort', interests: ['food', 'history'],
};

test('trip length counts nights and days', () => {
  assert.deepEqual(tripLength('2027-05-01', '2027-05-08'), { nights: 7, days: 8 });
  assert.deepEqual(tripLength('2027-05-08', '2027-05-01'), { nights: 0, days: 0 });
});

test('distance from Toronto to Lisbon is about 5,700 kilometres', () => {
  const km = haversineKm(toronto, findDestination('lisbon'));
  assert.ok(km > 5500 && km < 5900, `got ${km}`);
});

test('every destination has enough activities and valid data', () => {
  for (const d of DESTINATIONS) {
    assert.ok(d.activities.length >= 6, d.id);
    assert.ok(d.bestMonths.every((m) => m >= 1 && m <= 12), d.id);
    for (const a of d.activities) assert.ok(['morning', 'afternoon', 'evening', 'any'].includes(a.slot), a.name);
  }
});

test('estimate adds up and scales with travel style', () => {
  const lisbon = findDestination('lisbon');
  const comfort = estimateTrip(plan, lisbon, toronto);
  const sum = Object.values(comfort.categories).reduce((a, b) => a + b, 0);
  assert.equal(sum, comfort.total);
  const budget = estimateTrip({ ...plan, style: 'budget' }, lisbon, toronto);
  const luxury = estimateTrip({ ...plan, style: 'luxury' }, lisbon, toronto);
  assert.ok(budget.total < comfort.total && comfort.total < luxury.total);
});

test('suggestions skip the home city and are sorted by score', () => {
  const list = suggestDestinations({ ...plan, origin: 'montreal' }, DEPARTURE_CITIES[1]);
  assert.ok(!list.some((s) => s.dest.id === 'montreal'));
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].score >= list[i].score);
});

test('itinerary has one day per date, starts with arrival and ends with going home', () => {
  const days = buildItinerary(plan, findDestination('rome'));
  assert.equal(days.length, 8);
  assert.match(days[0].items[0].name, /Fly in/);
  assert.match(days.at(-1).items.at(-1).name, /Fly home/);
  const names = days.flatMap((d) => d.items.filter((i) => i.kind === 'activity').map((i) => i.name));
  assert.equal(new Set(names).size, names.length, 'no activity repeats');
});

test('sample flights are repeatable and labelled cheapest', () => {
  const a = sampleFlights(plan, findDestination('tokyo'), toronto);
  const b = sampleFlights(plan, findDestination('tokyo'), toronto);
  assert.deepEqual(a.map((f) => f.pricePerPerson), b.map((f) => f.pricePerPerson));
  assert.ok(a[0].cheapest);
  assert.equal(sampleFlights(plan, findDestination('cusco'), toronto).filter((f) => f.outbound.stops === 0).length, 0);
});

test('flight search links carry the route and dates', () => {
  const links = flightSearchLinks(plan, findDestination('lisbon'), toronto);
  assert.ok(links[1].url.includes('YYZ-LIS/2027-05-01/2027-05-08/2adults'));
  assert.ok(links[2].url.includes('/yyz/lis/270501/270508/'));
});

test('budget summary and settle up', () => {
  const expenses = [
    { category: 'food', amountHome: 60, paidBy: 'Ana' },
    { category: 'stay', amountHome: 300, paidBy: 'Ana' },
    { category: 'food', amountHome: 0, paidBy: 'Ben' },
  ];
  const s = budgetSummary({ food: 100, stay: 400 }, expenses);
  assert.equal(s.spentTotal, 360);
  assert.equal(s.remaining, 140);
  assert.deepEqual(settleUp(expenses, ['Ana', 'Ben']), [{ from: 'Ben', to: 'Ana', amount: 180 }]);
});

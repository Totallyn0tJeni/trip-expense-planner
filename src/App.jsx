import { useEffect, useMemo, useState } from 'react';
import { DEPARTURE_CITIES } from './data/cities.js';
import { findDestination } from './data/destinations.js';
import {
  buildItinerary,
  budgetSummary,
  estimateTrip,
  formatMoney,
  newId,
  toDateString,
  tripLength,
} from './lib/planner.js';
import { exportTrip, loadTrips, saveTrips } from './lib/storage.js';
import { loadRates, FALLBACK_RATES } from './lib/rates.js';
import PlanForm from './components/PlanForm.jsx';
import Destinations from './components/Destinations.jsx';
import Itinerary from './components/Itinerary.jsx';
import Flights from './components/Flights.jsx';
import Budget from './components/Budget.jsx';

const TABS = [
  { id: 'plan', label: 'Plan', step: 1 },
  { id: 'destinations', label: 'Destinations', step: 2 },
  { id: 'itinerary', label: 'Itinerary', step: 3 },
  { id: 'flights', label: 'Flights', step: 4 },
  { id: 'budget', label: 'Budget', step: 5 },
];

function addDays(days) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return toDateString(new Date(d.getTime() + days * 86400000));
}

export function blankTrip() {
  return {
    id: newId('trip'),
    name: 'My next trip',
    createdAt: Date.now(),
    plan: {
      origin: 'toronto',
      startDate: addDays(60),
      endDate: addDays(67),
      travelers: 2,
      budget: 4000,
      style: 'comfort',
      interests: ['food', 'culture'],
    },
    destinationId: null,
    itinerary: [],
    flightId: null,
    planned: { flights: 0, stay: 0, food: 0, transport: 0, activities: 0, extras: 0 },
    expenses: [],
    people: ['Me', 'Friend'],
  };
}

// Rename the trip after its destination, unless the traveller has typed their own name.
function keepsDefaultName(t) {
  const previous = findDestination(t.destinationId);
  return t.name === 'My next trip' || (previous && t.name === `${previous.city} trip`);
}

const tabFromHash = () => {
  const id = window.location.hash.replace('#', '');
  return TABS.some((t) => t.id === id) ? id : 'plan';
};

export default function App() {
  const [trips, setTrips] = useState(() => {
    const saved = loadTrips();
    return saved.length ? saved : [blankTrip()];
  });
  const [currentId, setCurrentId] = useState(() => trips[0].id);
  const [tab, setTab] = useState(tabFromHash);
  const [rates, setRates] = useState({ rates: FALLBACK_RATES, live: [], date: null });

  useEffect(() => saveTrips(trips), [trips]);
  useEffect(() => {
    loadRates().then(setRates);
  }, []);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (id) => {
    window.location.hash = id;
    setTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const trip = trips.find((t) => t.id === currentId) || trips[0];
  const origin = DEPARTURE_CITIES.find((c) => c.id === trip.plan.origin) || DEPARTURE_CITIES[0];
  const dest = findDestination(trip.destinationId);

  const updateTrip = (changes) =>
    setTrips((all) =>
      all.map((t) => (t.id === trip.id ? { ...t, ...(typeof changes === 'function' ? changes(t) : changes) } : t)),
    );

  const chooseDestination = (destination) => {
    const estimate = estimateTrip(trip.plan, destination, origin);
    updateTrip((t) => ({
      destinationId: destination.id,
      name: keepsDefaultName(t) ? `${destination.city} trip` : t.name,
      itinerary: buildItinerary(t.plan, destination),
      planned: { ...estimate.categories },
      flightId: null,
    }));
    go('itinerary');
  };

  const newTrip = () => {
    const t = blankTrip();
    setTrips((all) => [t, ...all]);
    setCurrentId(t.id);
    go('plan');
  };

  const deleteTrip = () => {
    if (!window.confirm(`Delete “${trip.name}”? This cannot be undone.`)) return;
    setTrips((all) => {
      const rest = all.filter((t) => t.id !== trip.id);
      const next = rest.length ? rest : [blankTrip()];
      setCurrentId(next[0].id);
      return next;
    });
  };

  const summary = useMemo(() => budgetSummary(trip.planned, trip.expenses), [trip.planned, trip.expenses]);
  const { nights } = tripLength(trip.plan.startDate, trip.plan.endDate);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>✈</span>
          <div>
            <h1>Trip Expense Planner</h1>
            <p>Pick a place, plan the days, find flights, keep the budget honest.</p>
          </div>
        </div>
        <div className="trip-switcher">
          <label className="sr-only" htmlFor="trip-select">Saved trips</label>
          <select id="trip-select" value={trip.id} onChange={(e) => setCurrentId(e.target.value)}>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button className="btn ghost" onClick={newTrip}>+ New trip</button>
          <button className="btn ghost" onClick={() => exportTrip(trip)} title="Download this trip as a file">
            Export
          </button>
          <button className="btn ghost danger" onClick={deleteTrip}>Delete</button>
        </div>
      </header>

      <section className="trip-strip">
        <input
          className="trip-name"
          value={trip.name}
          onChange={(e) => updateTrip({ name: e.target.value })}
          aria-label="Trip name"
        />
        <div className="strip-facts">
          <span>📍 {dest ? `${dest.city}, ${dest.country}` : 'No destination yet'}</span>
          <span>🛫 From {origin.name}</span>
          <span>🗓️ {nights} {nights === 1 ? 'night' : 'nights'}</span>
          <span>👥 {trip.plan.travelers}</span>
          <span>
            💰 {formatMoney(summary.spentTotal)} spent of {formatMoney(summary.plannedTotal || trip.plan.budget)}
          </span>
        </div>
      </section>

      <nav className="tabs" aria-label="Planner steps">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => go(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            <span className="tab-step">{t.step}</span>
            {t.label}
          </button>
        ))}
      </nav>

      <main className="page">
        {tab === 'plan' && (
          <PlanForm
            plan={trip.plan}
            onChange={(plan) => updateTrip((t) => ({ plan: { ...t.plan, ...plan } }))}
            onSubmit={() => go('destinations')}
          />
        )}
        {tab === 'destinations' && (
          <Destinations
            plan={trip.plan}
            origin={origin}
            chosenId={trip.destinationId}
            onChoose={chooseDestination}
            onEditPlan={() => go('plan')}
          />
        )}
        {tab === 'itinerary' && (
          <Itinerary
            trip={trip}
            dest={dest}
            onChange={(itinerary) => updateTrip({ itinerary })}
            onRebuild={() => dest && updateTrip((t) => ({ itinerary: buildItinerary(t.plan, dest) }))}
            onUseForBudget={(amount) => updateTrip((t) => ({ planned: { ...t.planned, activities: amount } }))}
            onPickDestination={() => go('destinations')}
            onNext={() => go('flights')}
          />
        )}
        {tab === 'flights' && (
          <Flights
            trip={trip}
            dest={dest}
            origin={origin}
            onChoose={(flight) =>
              updateTrip((t) => ({
                flightId: flight.id,
                planned: { ...t.planned, flights: flight.pricePerPerson * t.plan.travelers },
              }))
            }
            onPickDestination={() => go('destinations')}
            onNext={() => go('budget')}
          />
        )}
        {tab === 'budget' && (
          <Budget
            trip={trip}
            dest={dest}
            origin={origin}
            rates={rates}
            summary={summary}
            onChange={updateTrip}
          />
        )}
      </main>

      <footer className="footer">
        Built by Jenisha Patel · Prices are estimates for planning, not quotes · Your trips are saved in this
        browser only
      </footer>
    </div>
  );
}

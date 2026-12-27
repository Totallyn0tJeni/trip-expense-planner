import { useMemo } from 'react';
import { flightSearchLinks, formatMoney, haversineKm, parseDate, sampleFlights } from '../lib/planner.js';

const shortDate = (iso) =>
  parseDate(iso)?.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

function Leg({ label, leg, from, to, date }) {
  return (
    <div className="leg">
      <div className="leg-label">{label} · {shortDate(date)}</div>
      <div className="leg-route">
        <div>
          <strong>{from}</strong>
          <small>Leaves {leg.departs}</small>
        </div>
        <div className="leg-line">
          <span>{leg.duration}</span>
          <i />
          <span>{leg.stops === 0 ? 'Nonstop' : `${leg.stops} ${leg.stops === 1 ? 'stop' : 'stops'} · via ${leg.via.join(', ')}`}</span>
        </div>
        <div>
          <strong>{to}</strong>
        </div>
      </div>
    </div>
  );
}

export default function Flights({ trip, dest, origin, onChoose, onPickDestination, onNext }) {
  const flights = useMemo(
    () => (dest ? sampleFlights(trip.plan, dest, origin) : []),
    [trip.plan, dest, origin],
  );

  if (!dest) {
    return (
      <div className="empty card">
        <h2>No destination yet</h2>
        <p>Choose where you are going and the planner will show flight options from {origin.name}.</p>
        <button className="btn primary" onClick={onPickDestination}>
          See destinations
        </button>
      </div>
    );
  }

  const links = flightSearchLinks(trip.plan, dest, origin);
  const km = Math.round(haversineKm(origin, dest));
  const travelers = trip.plan.travelers;

  if (!flights.length) {
    return (
      <div className="empty card">
        <h2>No flight needed</h2>
        <p>
          {dest.city} is close to {origin.name}, so plan on a train, bus or road trip instead.
        </p>
      </div>
    );
  }

  return (
    <div className="flights">
      <div className="section-head row">
        <div>
          <h2>
            Flights from {origin.name} to {dest.city}
          </h2>
          <p>
            Round trip for {travelers} {travelers === 1 ? 'traveller' : 'travellers'} · about {km.toLocaleString('en-CA')}{' '}
            kilometres each way
          </p>
        </div>
        <button className="btn primary" onClick={onNext}>
          Next: budget →
        </button>
      </div>

      <div className="notice">
        <strong>These are sample flights.</strong> Prices and times are estimates built from the distance and the
        season, so you can plan a budget. Check real prices before you book:
        <span className="search-links">
          {links.map((l) => (
            <a key={l.label} className="btn small" href={l.url} target="_blank" rel="noreferrer">
              Search {l.label} ↗
            </a>
          ))}
        </span>
      </div>

      <div className="boarding-passes">
        {flights.map((f) => {
          const chosen = trip.flightId === f.id;
          return (
            <article key={f.id} className={`pass ${chosen ? 'chosen' : ''}`}>
              <div className="pass-main">
                <div className="pass-top">
                  <span className="airline">{f.airline}</span>
                  <span className="badges">
                    {f.cheapest && <span className="badge good">Cheapest</span>}
                    {f.fastest && <span className="badge gold">Fastest</span>}
                    <span className="badge meh">Sample</span>
                  </span>
                </div>
                <Leg label="Going" leg={f.outbound} from={origin.name} to={dest.city} date={trip.plan.startDate} />
                <Leg label="Coming home" leg={f.inbound} from={dest.city} to={origin.name} date={trip.plan.endDate} />
              </div>
              <div className="pass-stub">
                <small>Per person</small>
                <strong>{formatMoney(f.pricePerPerson)}</strong>
                <small>
                  {formatMoney(f.pricePerPerson * travelers)} for {travelers}
                </small>
                <button className={`btn ${chosen ? 'chosen-btn' : 'primary'}`} onClick={() => onChoose(f)}>
                  {chosen ? '✓ In my budget' : 'Add to budget'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

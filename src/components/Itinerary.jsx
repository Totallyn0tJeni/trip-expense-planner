import { useState } from 'react';
import { INTERESTS } from '../data/cities.js';
import { SLOTS, SLOT_LABELS, formatMoney, itineraryCost, newId, parseDate } from '../lib/planner.js';
import { Postcard } from './Destinations.jsx';

const dayLabel = (iso) =>
  parseDate(iso).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const iconFor = (tag) =>
  tag === 'travel' ? '🧳' : tag === 'free' ? '☕' : INTERESTS.find((i) => i.id === tag)?.icon || '📌';

function AddItem({ onAdd, suggestions }) {
  const [name, setName] = useState('');
  const [slot, setSlot] = useState('afternoon');
  const [cost, setCost] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const known = suggestions.find((s) => s.name === name);
    onAdd({
      id: newId('item'),
      name: name.trim(),
      slot,
      cost: Number(cost) || 0,
      tag: known?.tag || 'culture',
      kind: 'activity',
    });
    setName('');
    setCost('');
  };

  return (
    <form className="add-item" onSubmit={submit}>
      <input
        list="activity-ideas"
        placeholder="Add a plan, for example a museum or a dinner"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          const known = suggestions.find((s) => s.name === e.target.value);
          if (known) {
            setCost(String(known.cost));
            if (known.slot !== 'any') setSlot(known.slot);
          }
        }}
      />
      <select value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="Part of the day">
        {SLOTS.map((s) => (
          <option key={s} value={s}>
            {SLOT_LABELS[s]}
          </option>
        ))}
      </select>
      <input
        type="number"
        min="0"
        placeholder="Cost each"
        value={cost}
        onChange={(e) => setCost(e.target.value)}
        aria-label="Cost per person in Canadian dollars"
      />
      <button className="btn" type="submit">
        Add
      </button>
    </form>
  );
}

export default function Itinerary({ trip, dest, onChange, onRebuild, onUseForBudget, onPickDestination, onNext }) {
  if (!dest) {
    return (
      <div className="empty card">
        <h2>No destination yet</h2>
        <p>Choose a destination first and the planner will lay out each day for you.</p>
        <button className="btn primary" onClick={onPickDestination}>
          See destinations
        </button>
      </div>
    );
  }

  const itinerary = trip.itinerary || [];
  const travelers = trip.plan.travelers;
  const total = itineraryCost(itinerary, travelers);
  const usedNames = new Set(itinerary.flatMap((d) => d.items.map((i) => i.name)));
  const unused = dest.activities.filter((a) => !usedNames.has(a.name));

  const setDay = (dayId, fn) => onChange(itinerary.map((d) => (d.id === dayId ? { ...d, items: fn(d.items) } : d)));
  const order = (items) => [...items].sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));

  const move = (dayId, index, delta) =>
    setDay(dayId, (items) => {
      const next = [...items];
      const target = index + delta;
      if (target < 0 || target >= next.length) return items;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  return (
    <div className="itinerary">
      <div className="itin-hero card">
        <Postcard dest={dest} small />
        <div>
          <h2>Your days in {dest.city}</h2>
          <p className="muted">
            Built around your interests. Edit anything: change the cost, move plans around, delete what you skip or
            add your own.
          </p>
          <div className="itin-totals">
            <span>
              Activities and tours: <strong>{formatMoney(total)}</strong> for {travelers}{' '}
              {travelers === 1 ? 'person' : 'people'}
            </span>
            {Math.round(total) !== Math.round(trip.planned.activities) && (
              <button className="btn small" onClick={() => onUseForBudget(total)}>
                Use this in my budget (now {formatMoney(trip.planned.activities)})
              </button>
            )}
          </div>
        </div>
        <div className="itin-hero-actions">
          <button
            className="btn ghost"
            onClick={() => window.confirm('Replace your edits with a fresh plan?') && onRebuild()}
          >
            ↻ Start the plan over
          </button>
          <button className="btn primary" onClick={onNext}>
            Next: flights →
          </button>
        </div>
      </div>

      <datalist id="activity-ideas">
        {dest.activities.map((a) => (
          <option key={a.name} value={a.name} />
        ))}
      </datalist>

      <ol className="days">
        {itinerary.map((day, dayIndex) => {
          const dayCost = day.items.reduce((s, i) => s + (Number(i.cost) || 0), 0);
          return (
            <li key={day.id} className="day card">
              <header className="day-head">
                <div className="day-number">Day {dayIndex + 1}</div>
                <h3>{dayLabel(day.date)}</h3>
                <span className="muted">{formatMoney(dayCost)} each</span>
              </header>
              <ul className="items">
                {day.items.map((item, i) => (
                  <li key={item.id} className={`item kind-${item.kind}`}>
                    <span className="slot">{SLOT_LABELS[item.slot]}</span>
                    <span className="item-icon" aria-hidden>
                      {iconFor(item.tag)}
                    </span>
                    <input
                      className="item-name"
                      value={item.name}
                      aria-label="Plan"
                      onChange={(e) =>
                        setDay(day.id, (items) => items.map((x) => (x.id === item.id ? { ...x, name: e.target.value } : x)))
                      }
                    />
                    <label className="item-cost">
                      $
                      <input
                        type="number"
                        min="0"
                        value={item.cost}
                        aria-label="Cost per person"
                        onChange={(e) =>
                          setDay(day.id, (items) =>
                            items.map((x) => (x.id === item.id ? { ...x, cost: Number(e.target.value) } : x)),
                          )
                        }
                      />
                    </label>
                    <span className="item-tools">
                      <button title="Move up" onClick={() => move(day.id, i, -1)} disabled={i === 0}>
                        ↑
                      </button>
                      <button title="Move down" onClick={() => move(day.id, i, 1)} disabled={i === day.items.length - 1}>
                        ↓
                      </button>
                      <button
                        title="Remove"
                        onClick={() => setDay(day.id, (items) => items.filter((x) => x.id !== item.id))}
                      >
                        ✕
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <AddItem suggestions={dest.activities} onAdd={(item) => setDay(day.id, (items) => order([...items, item]))} />
            </li>
          );
        })}
      </ol>

      {unused.length > 0 && (
        <section className="card ideas">
          <h3>More ideas in {dest.city}</h3>
          <p className="muted">Not in your plan yet. Add one to any day above by typing its name.</p>
          <ul>
            {unused.map((a) => (
              <li key={a.name}>
                <span aria-hidden>{iconFor(a.tag)}</span> {a.name} <span className="muted">· {formatMoney(a.cost)} each</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

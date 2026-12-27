import { DEPARTURE_CITIES, INTERESTS, TRAVEL_STYLES } from '../data/cities.js';
import { tripLength } from '../lib/planner.js';

export default function PlanForm({ plan, onChange, onSubmit }) {
  const { nights } = tripLength(plan.startDate, plan.endDate);
  const datesOk = nights > 0;

  const toggleInterest = (id) => {
    const set = new Set(plan.interests);
    set.has(id) ? set.delete(id) : set.add(id);
    onChange({ interests: [...set] });
  };

  return (
    <form
      className="card plan-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (datesOk) onSubmit();
      }}
    >
      <div className="section-head">
        <h2>Where should you go?</h2>
        <p>Tell the planner about the trip and it will suggest destinations that fit your money, dates and interests.</p>
      </div>

      <div className="grid-2">
        <label className="field">
          <span>Flying from</span>
          <select value={plan.origin} onChange={(e) => onChange({ origin: e.target.value })}>
            {DEPARTURE_CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}, {c.country}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Total budget for everyone (Canadian dollars)</span>
          <input
            type="number"
            min="0"
            step="100"
            value={plan.budget}
            onChange={(e) => onChange({ budget: Number(e.target.value) })}
          />
        </label>

        <label className="field">
          <span>Leaving on</span>
          <input type="date" value={plan.startDate} onChange={(e) => onChange({ startDate: e.target.value })} />
        </label>

        <label className="field">
          <span>Coming home on</span>
          <input
            type="date"
            value={plan.endDate}
            min={plan.startDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
          />
        </label>

        <label className="field">
          <span>Travellers</span>
          <div className="stepper">
            <button type="button" onClick={() => onChange({ travelers: Math.max(1, plan.travelers - 1) })}>
              −
            </button>
            <output>{plan.travelers}</output>
            <button type="button" onClick={() => onChange({ travelers: Math.min(12, plan.travelers + 1) })}>
              +
            </button>
          </div>
        </label>

        <div className="field">
          <span>Travel style</span>
          <div className="segmented">
            {TRAVEL_STYLES.map((s) => (
              <button
                type="button"
                key={s.id}
                className={plan.style === s.id ? 'on' : ''}
                onClick={() => onChange({ style: s.id })}
                title={s.note}
              >
                {s.label}
                <small>{s.note}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="field">
        <span>What do you want to do there?</span>
        <div className="chips">
          {INTERESTS.map((i) => (
            <button
              type="button"
              key={i.id}
              className={`chip ${plan.interests.includes(i.id) ? 'on' : ''}`}
              onClick={() => toggleInterest(i.id)}
              aria-pressed={plan.interests.includes(i.id)}
            >
              <span aria-hidden>{i.icon}</span> {i.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-foot">
        <p className={datesOk ? 'muted' : 'warn'}>
          {datesOk
            ? `${nights} ${nights === 1 ? 'night' : 'nights'} away · ${plan.travelers} ${
                plan.travelers === 1 ? 'traveller' : 'travellers'
              }`
            : 'Pick a return date after the day you leave.'}
        </p>
        <button className="btn primary" type="submit" disabled={!datesOk}>
          Suggest destinations →
        </button>
      </div>
    </form>
  );
}

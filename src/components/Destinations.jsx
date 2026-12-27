import { useMemo, useState } from 'react';
import { INTERESTS } from '../data/cities.js';
import { CATEGORIES, formatMoney, suggestDestinations } from '../lib/planner.js';

const interestLabel = (id) => INTERESTS.find((i) => i.id === id)?.label || id;

export function CostBar({ categories, total }) {
  return (
    <div className="cost-bar" role="img" aria-label="Cost breakdown">
      {CATEGORIES.map((c) =>
        categories[c.id] > 0 ? (
          <span
            key={c.id}
            style={{ width: `${(categories[c.id] / total) * 100}%`, background: c.color }}
            title={`${c.label}: ${formatMoney(categories[c.id])}`}
          />
        ) : null,
      )}
    </div>
  );
}

export function Postcard({ dest, small }) {
  return (
    <div
      className={`postcard ${small ? 'small' : ''}`}
      style={{
        background: `linear-gradient(135deg, hsl(${dest.hue} 70% 62%), hsl(${(dest.hue + 40) % 360} 65% 45%))`,
      }}
    >
      <span className="postcard-greeting">Greetings from</span>
      <span className="postcard-city">{dest.city}</span>
      <span className="postcard-stamp" aria-hidden>
        {INTERESTS.find((i) => i.id === dest.tags[0])?.icon || '✈️'}
      </span>
    </div>
  );
}

export default function Destinations({ plan, origin, chosenId, onChoose, onEditPlan }) {
  const [onlyFits, setOnlyFits] = useState(false);
  const [region, setRegion] = useState('all');
  const [openId, setOpenId] = useState(null);

  const all = useMemo(() => suggestDestinations(plan, origin), [plan, origin]);
  const regions = [...new Set(all.map((s) => s.dest.region))].sort();
  const shown = all.filter(
    (s) => (!onlyFits || s.fitsBudget !== false) && (region === 'all' || s.dest.region === region),
  );
  const fitting = all.filter((s) => s.fitsBudget).length;

  return (
    <div>
      <div className="section-head row">
        <div>
          <h2>Suggested destinations</h2>
          <p>
            Ranked for {plan.interests.length ? plan.interests.map(interestLabel).join(', ').toLowerCase() : 'any interest'},
            leaving from {origin.name}. {plan.budget > 0 && `${fitting} of ${all.length} fit your ${formatMoney(plan.budget)} budget.`}
          </p>
        </div>
        <button className="btn ghost" onClick={onEditPlan}>
          ← Change my answers
        </button>
      </div>

      <div className="filters">
        <label className="toggle">
          <input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} />
          Only show trips within budget
        </label>
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
          <option value="all">All regions</option>
          {regions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>

      {shown.length === 0 && (
        <div className="empty card">
          <p>Nothing matches yet. Try a bigger budget, a shorter trip, or the budget travel style.</p>
        </div>
      )}

      <div className="dest-grid">
        {shown.map((s, index) => {
          const open = openId === s.dest.id;
          return (
            <article key={s.dest.id} className={`dest-card ${chosenId === s.dest.id ? 'chosen' : ''}`}>
              <Postcard dest={s.dest} />
              <div className="dest-body">
                <div className="dest-title">
                  <div>
                    <h3>
                      {s.dest.city}
                      {index === 0 && !onlyFits && region === 'all' && <span className="badge gold">Top match</span>}
                    </h3>
                    <p className="muted">{s.dest.country}</p>
                  </div>
                  <div className="match" title="How well this fits your interests, budget and dates">
                    <strong>{s.score}</strong>
                    <small>match</small>
                  </div>
                </div>
                <p>{s.dest.blurb}</p>
                <div className="badges">
                  {s.fitsBudget === true && <span className="badge good">Fits budget</span>}
                  {s.fitsBudget === false && <span className="badge bad">{formatMoney(s.overBy)} over budget</span>}
                  <span className={`badge ${s.inSeason ? 'good' : 'meh'}`}>
                    {s.inSeason ? 'Great time to go' : 'Off season'}
                  </span>
                  {s.matched.map((t) => (
                    <span key={t} className="badge">
                      {interestLabel(t)}
                    </span>
                  ))}
                </div>

                <div className="dest-cost">
                  <div>
                    <strong>{formatMoney(s.estimate.total)}</strong>
                    <small> estimated total · {formatMoney(s.estimate.perPerson)} each</small>
                  </div>
                  <CostBar categories={s.estimate.categories} total={s.estimate.total} />
                </div>

                {open && (
                  <dl className="breakdown">
                    {CATEGORIES.map((c) => (
                      <div key={c.id}>
                        <dt>
                          <i style={{ background: c.color }} /> {c.label}
                        </dt>
                        <dd>{formatMoney(s.estimate.categories[c.id])}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div className="dest-actions">
                  <button className="btn link" onClick={() => setOpenId(open ? null : s.dest.id)}>
                    {open ? 'Hide costs' : 'See the cost breakdown'}
                  </button>
                  <button className="btn primary" onClick={() => onChoose(s.dest)}>
                    {chosenId === s.dest.id ? 'Plan again' : 'Plan this trip'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

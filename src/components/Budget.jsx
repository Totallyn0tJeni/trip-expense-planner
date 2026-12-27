import { useState } from 'react';
import { CATEGORIES, estimateTrip, formatMoney, newId, settleUp, toDateString } from '../lib/planner.js';
import { CURRENCIES, toHome } from '../lib/rates.js';

const currencyName = (code) => CURRENCIES.find((c) => c.code === code)?.name || code;

function ExpenseForm({ trip, dest, rates, onAdd }) {
  const today = toDateString(new Date());
  const [form, setForm] = useState({
    description: '',
    category: 'food',
    amount: '',
    currency: 'CAD',
    date: today,
    paidBy: trip.people[0] || 'Me',
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const converted = toHome(form.amount, form.currency, rates.rates);
  const paidBy = trip.people.includes(form.paidBy) ? form.paidBy : trip.people[0];

  const submit = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.description.trim() || !(amount > 0)) return;
    onAdd({
      id: newId('expense'),
      ...form,
      paidBy,
      description: form.description.trim(),
      amount,
      amountHome: Math.round(converted * 100) / 100,
    });
    setForm((f) => ({ ...f, description: '', amount: '' }));
  };

  const quickCurrencies = [...new Set(['CAD', dest?.currency].filter(Boolean))];

  return (
    <form className="card expense-form" onSubmit={submit}>
      <h3>Add an expense</h3>
      <div className="grid-3">
        <label className="field span-2">
          <span>What was it?</span>
          <input value={form.description} onChange={set('description')} placeholder="Dinner, museum tickets, taxi…" />
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Amount</span>
          <input type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} />
        </label>
        <label className="field">
          <span>Currency</span>
          <select value={form.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Date</span>
          <input type="date" value={form.date} onChange={set('date')} />
        </label>
        <label className="field">
          <span>Paid by</span>
          <select value={paidBy} onChange={set('paidBy')}>
            {trip.people.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-foot">
        <div className="quick-currency">
          {quickCurrencies.map((code) => (
            <button
              type="button"
              key={code}
              className={`chip small ${form.currency === code ? 'on' : ''}`}
              onClick={() => setForm((f) => ({ ...f, currency: code }))}
            >
              {currencyName(code)}
            </button>
          ))}
          {form.currency !== 'CAD' && Number(form.amount) > 0 && (
            <span className="muted">≈ {formatMoney(converted, 'CAD', 2)}</span>
          )}
        </div>
        <button className="btn primary" type="submit">
          Add expense
        </button>
      </div>
    </form>
  );
}

function People({ people, onChange }) {
  const [name, setName] = useState('');
  return (
    <div className="people">
      {people.map((p) => (
        <span key={p} className="chip on">
          {p}
          {people.length > 1 && (
            <button aria-label={`Remove ${p}`} onClick={() => onChange(people.filter((x) => x !== p))}>
              ✕
            </button>
          )}
        </span>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (n && !people.includes(n)) onChange([...people, n]);
          setName('');
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a person" />
      </form>
    </div>
  );
}

export default function Budget({ trip, dest, origin, rates, summary, onChange }) {
  const [filter, setFilter] = useState('all');
  const { spent, plannedTotal, spentTotal, remaining } = summary;
  const budget = Number(trip.plan.budget) || 0;
  const travelers = Math.max(1, trip.plan.travelers);
  const transfers = settleUp(trip.expenses, trip.people);
  const expenses = [...trip.expenses]
    .filter((e) => filter === 'all' || e.category === filter)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const setPlanned = (id, value) => onChange((t) => ({ planned: { ...t.planned, [id]: Number(value) || 0 } }));
  const resetToEstimate = () =>
    dest && onChange((t) => ({ planned: { ...estimateTrip(t.plan, dest, origin).categories } }));

  const pct = plannedTotal > 0 ? Math.min(100, (spentTotal / plannedTotal) * 100) : 0;

  return (
    <div className="budget">
      <div className="stat-row">
        <div className="stat card">
          <small>Planned</small>
          <strong>{formatMoney(plannedTotal)}</strong>
          <span className={plannedTotal > budget && budget ? 'warn' : 'muted'}>
            {budget
              ? plannedTotal > budget
                ? `${formatMoney(plannedTotal - budget)} over your ${formatMoney(budget)} budget`
                : `${formatMoney(budget - plannedTotal)} under your ${formatMoney(budget)} budget`
              : 'No budget set'}
          </span>
        </div>
        <div className="stat card">
          <small>Spent so far</small>
          <strong>{formatMoney(spentTotal)}</strong>
          <div className="meter">
            <span style={{ width: `${pct}%` }} className={spentTotal > plannedTotal ? 'over' : ''} />
          </div>
        </div>
        <div className="stat card">
          <small>Left to spend</small>
          <strong className={remaining < 0 ? 'warn' : ''}>{formatMoney(remaining)}</strong>
          <span className="muted">{formatMoney(remaining / travelers)} per person</span>
        </div>
      </div>

      <section className="card">
        <div className="section-head row">
          <div>
            <h3>Budget by category</h3>
            <p className="muted">Type over any planned amount. All amounts are in Canadian dollars.</p>
          </div>
          {dest && (
            <button className="btn ghost" onClick={resetToEstimate}>
              Reset to the {dest.city} estimate
            </button>
          )}
        </div>
        <div className="cat-table">
          {CATEGORIES.map((c) => {
            const planned = Number(trip.planned[c.id]) || 0;
            const used = spent[c.id] || 0;
            const ratio = planned > 0 ? used / planned : used > 0 ? 2 : 0;
            return (
              <div key={c.id} className="cat-row">
                <span className="cat-name">
                  <i style={{ background: c.color }} />
                  {c.label}
                </span>
                <label className="cat-planned">
                  $
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={planned}
                    aria-label={`Planned for ${c.label}`}
                    onChange={(e) => setPlanned(c.id, e.target.value)}
                  />
                </label>
                <div className="cat-meter">
                  <span
                    style={{ width: `${Math.min(100, ratio * 100)}%`, background: ratio > 1 ? '#c8452f' : c.color }}
                  />
                </div>
                <span className={`cat-left ${used > planned ? 'warn' : ''}`}>
                  {formatMoney(used)} spent ·{' '}
                  {used > planned ? `${formatMoney(used - planned)} over` : `${formatMoney(planned - used)} left`}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <ExpenseForm
        key={trip.id}
        trip={trip}
        dest={dest}
        rates={rates}
        onAdd={(expense) => onChange((t) => ({ expenses: [...t.expenses, expense] }))}
      />

      <section className="card">
        <div className="section-head row">
          <h3>Expenses ({trip.expenses.length})</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by category">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        {expenses.length === 0 ? (
          <p className="muted">No expenses yet. Add your first one above, like a flight deposit or a hotel booking.</p>
        ) : (
          <ul className="expense-list">
            {expenses.map((e) => {
              const cat = CATEGORIES.find((c) => c.id === e.category);
              return (
                <li key={e.id}>
                  <i style={{ background: cat?.color }} />
                  <div className="exp-main">
                    <strong>{e.description}</strong>
                    <small>
                      {e.date} · {cat?.label} · paid by {e.paidBy}
                    </small>
                  </div>
                  <div className="exp-amount">
                    <strong>{formatMoney(e.amountHome, 'CAD', 2)}</strong>
                    {e.currency !== 'CAD' && (
                      <small>
                        {Number(e.amount).toLocaleString('en-CA')} {currencyName(e.currency)}
                      </small>
                    )}
                  </div>
                  <button
                    className="icon-btn"
                    aria-label={`Delete ${e.description}`}
                    onClick={() => onChange((t) => ({ expenses: t.expenses.filter((x) => x.id !== e.id) }))}
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Split costs with your group</h3>
        <p className="muted">Everyone pays an equal share. Pick who paid when you add each expense.</p>
        <People
          people={trip.people}
          onChange={(people) => onChange({ people })}
        />
        {trip.expenses.length > 0 && (
          <div className="settle">
            <p>
              Each person’s share: <strong>{formatMoney(spentTotal / Math.max(1, trip.people.length), 'CAD', 2)}</strong>
            </p>
            {transfers.length === 0 ? (
              <p className="muted">Everyone is even.</p>
            ) : (
              <ul>
                {transfers.map((t, i) => (
                  <li key={i}>
                    <strong>{t.from}</strong> pays <strong>{t.to}</strong> {formatMoney(t.amount, 'CAD', 2)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <p className="muted small-print">
        {rates.date
          ? `Exchange rates from the European Central Bank via Frankfurter, ${rates.date}. Currencies it does not cover use rough built-in rates.`
          : 'Exchange rates could not be loaded, so the planner is using rough built-in rates.'}
      </p>
    </div>
  );
}

import { useState } from 'react';

const STATUS_META = {
  blank: { label: 'Blank Counter', dotClass: 'blank' },
  running: { label: 'Running Bill', dotClass: 'running' },
  printed: { label: 'Printed Bill', dotClass: 'printed' },
  paid: { label: 'Paid Counter', dotClass: 'paid' },
  held: { label: 'Held / Token', dotClass: 'held' },
};

export default function CounterView({
  counters,
  activeCounterId,
  onSelectCounter,
  onAddCounter,
  onStartModeOrder,
  onRefresh,
}) {
  const [filterStatus, setFilterStatus] = useState('all');

  const sections = Array.from(new Set(counters.map((c) => c.section)));

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <div className="d-flex align-items-center gap-3">
          <h4 className="mb-0 fw-semibold">Counter &amp; Lane View</h4>
          <span className="badge text-bg-light border text-secondary">
            {counters.filter((c) => c.status !== 'blank').length} Active
          </span>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={onRefresh}
            title="Refresh Counter Status"
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          <button
            type="button"
            className="btn pos-btn-crimson btn-sm px-3"
            onClick={onAddCounter}
          >
            Add Counter
          </button>
          <button
            type="button"
            className="btn pos-btn-crimson btn-sm px-3"
            onClick={() => onStartModeOrder('Delivery')}
          >
            Delivery
          </button>
          <button
            type="button"
            className="btn pos-btn-crimson btn-sm px-3"
            onClick={() => onStartModeOrder('Pick Up')}
          >
            Pick Up
          </button>
        </div>
      </div>

      <div className="pos-counter-legend-bar">
        <button
          type="button"
          className={`btn btn-sm ${filterStatus === 'all' ? 'btn-secondary' : 'btn-outline-secondary'}`}
          onClick={() => setFilterStatus('all')}
        >
          All Counters
        </button>

        <div className="pos-legend-items">
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={`pos-legend-chip ${filterStatus === key ? 'active' : ''}`}
              onClick={() => setFilterStatus(filterStatus === key ? 'all' : key)}
            >
              <span className={`pos-legend-dot ${meta.dotClass}`}></span>
              <span>{meta.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pos-ops-scroll">
        {sections.map((sectionName) => {
          const sectionCounters = counters.filter(
            (c) => c.section === sectionName && (filterStatus === 'all' || c.status === filterStatus)
          );
          if (sectionCounters.length === 0) return null;
          return (
            <section key={sectionName} className="mb-4">
              <h6 className="pos-ops-section-title">{sectionName}</h6>
              <div className="pos-counter-grid">
                {sectionCounters.map((counter) => {
                  const isCurrent = counter.id === activeCounterId;
                  return (
                    <button
                      key={counter.id}
                      type="button"
                      className={`pos-counter-tile status-${counter.status} ${isCurrent ? 'selected' : ''}`}
                      onClick={() => onSelectCounter(counter)}
                    >
                      <span className="pos-counter-tile-name">{counter.name}</span>
                      {counter.activeBillNo && (
                        <span className="text-muted" style={{ fontSize: '10px', fontWeight: 600 }}>
                          {counter.activeBillNo}
                        </span>
                      )}
                      {counter.amount > 0 ? (
                        <span className="pos-counter-tile-meta">
                          ₹{counter.amount} &middot; {counter.itemsCount} items
                        </span>
                      ) : (
                        <span className="pos-counter-tile-empty">Available</span>
                      )}
                      {counter.status !== 'blank' && (
                        <span className="pos-counter-mode-pill">{counter.mode}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

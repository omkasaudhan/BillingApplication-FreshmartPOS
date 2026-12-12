import { OPERATIONS_SECTIONS, STORE_INFO } from '../data/groceryData';

export default function OperationsView({ onOperationAction }) {
  return (
    <div className="pos-page-shell">
      <div className="pos-ops-header">
        <h4 className="mb-0 fw-semibold">Operations</h4>
        <span className="text-muted small">Version: {STORE_INFO.version}</span>
      </div>

      <div className="pos-ops-scroll">
        {OPERATIONS_SECTIONS.map((section) => (
          <section key={section.title} className="pos-ops-section">
            <h6 className="pos-ops-section-title">{section.title}</h6>
            <div className="pos-ops-grid">
              {section.items.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  className="pos-ops-card"
                  onClick={() => onOperationAction(op)}
                >
                  <i className={`bi ${op.icon} pos-ops-icon`}></i>
                  <span className="pos-ops-label">{op.label}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

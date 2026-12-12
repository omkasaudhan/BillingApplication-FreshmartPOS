import { useState } from 'react';

const QUICK_PROFILES = [
  { username: 'neha.cash', label: 'Neha (Cashier)', hint: 'PIN: 7788' },
  { username: 'aarav.pos', label: 'Aarav (Senior)', hint: 'PIN: 2211' },
  { username: 'priya.sup', label: 'Priya (Supervisor)', hint: 'PIN: 4580' },
  { username: 'rajesh.mgr', label: 'Rajesh (Manager)', hint: 'PIN: 9001' },
  { username: 'karan.del', label: 'Karan (Custom)', hint: 'Pass: Karan#3301' },
];

export default function BillerAuthModal({
  billerName,
  billerSession,
  counters = [],
  activeCounter,
  backendConnected,
  adminConnected,
  onClose,
  onLoginSuccess,
  onChangeLocalBillerName,
  onLogoutBiller,
}) {
  const [tab, setTab] = useState('login'); // 'login' | 'quick-name'
  const [username, setUsername] = useState('');
  const [credentialMode, setCredentialMode] = useState('pin'); // 'pin' | 'password'
  const [quickPin, setQuickPin] = useState('');
  const [password, setPassword] = useState('');
  const [counterId, setCounterId] = useState(activeCounter?.id ? String(activeCounter.id) : '1');
  const [localName, setLocalName] = useState(billerName || 'biller');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorMsg('Enter biller username (e.g. neha.cash or priya.sup).');
      return;
    }
    if (credentialMode === 'pin' && !quickPin.trim()) {
      setErrorMsg('Enter Quick Counter PIN.');
      return;
    }
    if (credentialMode === 'password' && !password.trim()) {
      setErrorMsg('Enter Biller Password.');
      return;
    }

    setSubmitting(true);
    try {
      await onLoginSuccess({
        username: cleanUser,
        password: credentialMode === 'password' ? password : '',
        quickPin: credentialMode === 'pin' ? quickPin.trim() : '',
        counterId: counterId ? Number(counterId) : null,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to sign in biller.');
      setSubmitting(false);
    }
  };

  const handleSubmitLocalName = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = localName.trim();
    if (!clean) {
      setErrorMsg('Enter a biller display name.');
      return;
    }
    setSubmitting(true);
    try {
      await onChangeLocalBillerName(clean);
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to change biller name.');
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Login or Change Biller"
        style={{ maxWidth: 540 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <div>
            <h6 className="mb-0 fw-bold">
              <i className="bi bi-person-badge me-2 text-danger"></i>
              Biller Login &amp; Shift Switch
            </h6>
            <small className="text-muted">
              Active Cashier:{' '}
              <strong>
                {billerSession?.fullName
                  ? `${billerSession.fullName} (@${billerSession.username})`
                  : billerName}
              </strong>
              {' · '}
              {adminConnected
                ? 'Admin Policy Linked'
                : backendConnected
                ? 'Admin Offline'
                : 'Local Demo Mode'}
            </small>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <div className="px-3 pt-2 border-bottom bg-light d-flex justify-content-between align-items-center">
          <div className="nav nav-tabs border-bottom-0 small">
            <button
              type="button"
              className={`nav-link py-1.5 px-3 fw-semibold ${tab === 'login' ? 'active text-danger' : 'text-secondary'}`}
              onClick={() => {
                setTab('login');
                setErrorMsg('');
              }}
            >
              <i className="bi bi-shield-lock me-1"></i>
              Login Biller Account
            </button>
            <button
              type="button"
              className={`nav-link py-1.5 px-3 fw-semibold ${tab === 'quick-name' ? 'active text-danger' : 'text-secondary'}`}
              onClick={() => {
                setTab('quick-name');
                setErrorMsg('');
              }}
            >
              <i className="bi bi-pencil-square me-1"></i>
              Change Biller Name
            </button>
          </div>

          {billerSession && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm py-0 px-2 mb-1"
              style={{ fontSize: '11px' }}
              onClick={async () => {
                await onLogoutBiller();
                onClose();
              }}
            >
              <i className="bi bi-box-arrow-right me-1"></i>Sign Out
            </button>
          )}
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleSubmitLogin}>
            <div className="pos-modal-body d-flex flex-column gap-3">
              {billerSession?.permissions && (
                <div className="alert alert-light border py-2 px-3 small mb-0">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong>Current Role: {billerSession.roleId}</strong>
                    <span className="badge text-bg-success">Authenticated</span>
                  </div>
                  <div className="d-flex flex-wrap gap-1" style={{ fontSize: '11px' }}>
                    <span className="badge text-bg-light border">
                      Max Disc: {billerSession.permissions.billing?.maxDiscountPercent ?? 0}%
                    </span>
                    <span className="badge text-bg-light border">
                      After-Print Edit:{' '}
                      {billerSession.permissions.billEditAfterPrint?.editItemsAfterPrint
                        ? billerSession.permissions.billEditAfterPrint.authGate
                        : 'Blocked'}
                    </span>
                    <span className="badge text-bg-light border">
                      Reprint Pass: {billerSession.permissions.printAndReprint?.reprintPasswordPolicy}
                    </span>
                    <span className="badge text-bg-light border">
                      Pay Change Post-Print:{' '}
                      {billerSession.permissions.paymentControl?.changePaymentAfterPrint
                        ? billerSession.permissions.paymentControl.changePaymentAuthGate
                        : 'Blocked'}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <div className="small fw-semibold text-secondary mb-1">Quick Select Staff</div>
                <div className="d-flex flex-wrap gap-1">
                  {QUICK_PROFILES.map((p) => (
                    <button
                      key={p.username}
                      type="button"
                      className={`btn btn-sm py-1 px-2 ${
                        username === p.username ? 'pos-btn-navy' : 'btn-outline-secondary'
                      }`}
                      style={{ fontSize: '11px' }}
                      onClick={() => {
                        setUsername(p.username);
                        setErrorMsg('');
                        if (p.hint.startsWith('Pass:')) {
                          setCredentialMode('password');
                        } else {
                          setCredentialMode('pin');
                        }
                      }}
                      title={p.hint}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row g-2">
                <div className="col-sm-7">
                  <label className="form-label small fw-bold mb-1">Biller Username *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="e.g. neha.cash, priya.sup"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="col-sm-5">
                  <label className="form-label small fw-bold mb-1">Assign Counter</label>
                  <select
                    className="form-select form-select-sm"
                    value={counterId}
                    onChange={(e) => setCounterId(e.target.value)}
                  >
                    {counters.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label small fw-bold mb-0">
                    {credentialMode === 'pin' ? 'Quick Counter PIN' : 'Login Password'} *
                  </label>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn py-0 px-2 ${
                        credentialMode === 'pin' ? 'pos-btn-crimson' : 'btn-outline-secondary'
                      }`}
                      style={{ fontSize: '11px' }}
                      onClick={() => setCredentialMode('pin')}
                    >
                      Quick PIN
                    </button>
                    <button
                      type="button"
                      className={`btn py-0 px-2 ${
                        credentialMode === 'password' ? 'pos-btn-crimson' : 'btn-outline-secondary'
                      }`}
                      style={{ fontSize: '11px' }}
                      onClick={() => setCredentialMode('password')}
                    >
                      Password
                    </button>
                  </div>
                </div>

                {credentialMode === 'pin' ? (
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-control form-control-sm"
                    placeholder="Enter 4–6 digit Counter PIN (e.g. 7788)"
                    value={quickPin}
                    onChange={(e) => setQuickPin(e.target.value.replace(/\D/g, ''))}
                  />
                ) : (
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    placeholder="Enter Admin-assigned password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                )}
              </div>

              {errorMsg && (
                <div className="alert alert-danger py-2 px-3 small mb-0">{errorMsg}</div>
              )}
            </div>

            <div className="pos-modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn pos-btn-crimson btn-sm px-3"
                disabled={submitting}
              >
                <i className="bi bi-box-arrow-in-right me-1"></i>
                {submitting ? 'Signing In...' : 'Login & Switch Biller'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitLocalName}>
            <div className="pos-modal-body d-flex flex-column gap-3">
              <div className="alert alert-info py-2 px-3 small mb-0">
                Updates the displayed <strong>Cashier / Biller Name</strong> across the navbar,
                sidebar, and store settings (clears any admin-locked user session if changed to a
                local display name).
              </div>

              <div>
                <label className="form-label small fw-bold mb-1">Biller Name *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Enter cashier / biller name..."
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                />
              </div>

              {errorMsg && (
                <div className="alert alert-danger py-2 px-3 small mb-0">{errorMsg}</div>
              )}
            </div>

            <div className="pos-modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn pos-btn-navy btn-sm px-3"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Update Biller Name'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

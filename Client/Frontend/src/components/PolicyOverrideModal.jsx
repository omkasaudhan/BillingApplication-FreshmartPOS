import { useState } from 'react';

export default function PolicyOverrideModal({
  challenge,
  onClose,
  onRetryWithOverride,
}) {
  const [secret, setSecret] = useState('');
  const [reason, setReason] = useState(challenge?.defaultReason || '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!challenge) return null;

  const isSupervisor = challenge.authGate === 'supervisor_password';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!secret.trim()) {
      setErrorMsg(
        isSupervisor
          ? 'Enter an active Supervisor / Manager password or PIN.'
          : 'Enter your biller password or Quick PIN.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onRetryWithOverride({
        overrideSecret: secret.trim(),
        auditReason: reason.trim(),
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Authorization failed. Check password/PIN.');
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Authorization Required"
        style={{ maxWidth: 440 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <div>
            <h6 className="mb-0 fw-bold text-danger">
              <i className="bi bi-shield-lock-fill me-2"></i>
              {isSupervisor ? 'Supervisor Password Required' : 'Biller Password Required'}
            </h6>
            <small className="text-muted">{challenge.actionLabel || 'Protected POS Action'}</small>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="pos-modal-body d-flex flex-column gap-3">
            <div className="alert alert-warning py-2 px-3 small mb-0">
              {challenge.message}
            </div>

            <div>
              <label className="form-label small fw-bold mb-1">
                {isSupervisor
                  ? 'Supervisor / Manager Password or Quick PIN *'
                  : 'Your Password or Quick PIN *'}
              </label>
              <input
                type="password"
                className="form-control form-control-sm"
                placeholder={isSupervisor ? 'e.g. Priya PIN 4580 or Fresh@2026' : 'Enter your PIN or password'}
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                autoFocus
              />
            </div>

            {challenge.askReason && (
              <div>
                <label className="form-label small fw-bold mb-1">Audit Reason Note</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Reason for post-print edit or override..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            )}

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
              {submitting ? 'Verifying...' : 'Authorize & Proceed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

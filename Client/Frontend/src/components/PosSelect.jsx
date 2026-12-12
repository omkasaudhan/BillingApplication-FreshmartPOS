import { useState, useEffect, useRef } from 'react';

/**
 * Custom single-line accessible dropdown button without browser native select artifacts.
 */
export default function PosSelect({ ariaLabel, value, options, onChange, align = 'left' }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const current = options.find((opt) => String(opt.value) === String(value)) || options[0];

  return (
    <div ref={rootRef} className="pos-dropdown">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`pos-dropdown-btn ${open ? 'open' : ''}`}
        onClick={() => setOpen((p) => !p)}
      >
        <span className="text-truncate">{current?.label}</span>
        <i className={`bi ${open ? 'bi-chevron-up' : 'bi-chevron-down'} pos-dropdown-caret`}></i>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`pos-dropdown-menu ${align === 'right' ? 'align-right' : ''}`}
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`pos-dropdown-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {active && <i className="bi bi-check2 text-danger"></i>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

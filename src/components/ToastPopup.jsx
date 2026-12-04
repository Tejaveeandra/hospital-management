import React, { useState, useEffect } from 'react';

export const showToast = (message, type = 'success') => {
  if (!message) return;
  window.dispatchEvent(new CustomEvent('app:toast', { detail: { message, type } }));
};

const ToastPopup = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (e) => {
      const { message, type = 'success' } = e.detail || {};
      if (!message) return;
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    };
    window.addEventListener('app:toast', handler);
    return () => window.removeEventListener('app:toast', handler);
  }, []);

  if (toasts.length === 0) return null;

  const dismiss = (id) => setToasts((prev) => prev.filter((x) => x.id !== id));

  return (
    <div
      onClick={() => setToasts([])}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        padding: '16px',
        background: 'rgba(15, 23, 42, 0.35)',
        backdropFilter: 'blur(2px)'
      }}
    >
      {toasts.map((t) => {
        const isError = t.type === 'error';
        return (
          <div
            key={t.id}
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-live="assertive"
            style={{
              background: '#ffffff',
              border: `1px solid ${isError ? '#fecaca' : '#bbf7d0'}`,
              borderTop: `4px solid ${isError ? '#dc2626' : '#16a34a'}`,
              color: '#0f172a',
              padding: '22px 24px',
              borderRadius: '14px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.22)',
              maxWidth: '420px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '12px'
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: isError ? '#fef2f2' : '#f0fdf4',
              color: isError ? '#dc2626' : '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.35rem'
            }}>
              {isError ? '❌' : '✅'}
            </div>
            <div style={{
              fontSize: '1rem',
              fontWeight: 600,
              color: isError ? '#991b1b' : '#166534'
            }}>
              {isError ? 'Error' : 'Success'}
            </div>
            <div style={{
              fontSize: '0.94rem',
              color: '#334155',
              lineHeight: 1.5
            }}>
              {t.message}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              style={{
                marginTop: '4px',
                background: isError ? '#dc2626' : '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 24px',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              OK
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastPopup;


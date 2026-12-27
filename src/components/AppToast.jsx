import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Floating Toast Notification positioned cleanly above the mobile bottom bar
 * with optional one-tap action button (e.g. Send SMS / Send WA Link).
 */
export default function AppToast({ open, message, tone = 'success', actionLabel, onAction, onClose }) {
  const palette = {
    success: { bg: '#059669', border: '#10b981' },
    error:   { bg: '#e11d48', border: '#f43f5e' },
    warning: { bg: '#d97706', border: '#f59e0b' },
    info:    { bg: '#4f46e5', border: '#6366f1' },
  }[tone] || { bg: '#059669', border: '#10b981' };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          style={{
            position: 'fixed',
            bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1600,
            maxWidth: 'calc(100vw - 24px)',
            width: 'max-content',
            minWidth: 260,
            padding: '11px 14px',
            borderRadius: 16,
            background: '#0f172a',
            color: '#f8fafc',
            border: `1px solid ${palette.border}`,
            boxShadow: '0 14px 36px rgba(15,23,42,0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: palette.border,
              boxShadow: `0 0 8px ${palette.border}`,
              flexShrink: 0,
            }}
          />
          <span style={{ flex: 1 }}>{message}</span>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              style={{
                padding: '6px 12px',
                borderRadius: 10,
                border: 'none',
                background: palette.bg,
                color: '#fff',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {actionLabel}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss"
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                fontSize: 14,
                cursor: 'pointer',
                padding: 4,
              }}
            >
              ✕
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

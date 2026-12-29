import React, { useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeContext } from '../contexts/ThemeContext';

/**
 * Responsive Bottom-Sheet Modal:
 * - Mobile (<640px): slides up cleanly from bottom with rounded-t-3xl & drag handle
 * - Desktop (>=640px): centered rounded-2xl dialog
 */
export default function BottomSheetModal({ open, onClose, title, subtitle, children, maxWidth = 520 }) {
  const { mode } = useContext(ThemeContext);
  const isDark = mode === 'dark';

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <style>{`
            .bs-backdrop {
              position: fixed;
              inset: 0;
              z-index: 1400;
              background: rgba(20, 23, 30, 0.55);
              backdrop-filter: blur(6px);
              -webkit-backdrop-filter: blur(6px);
            }
            .bs-container {
              position: fixed;
              inset: 0;
              z-index: 1401;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 16px;
              pointer-events: none;
            }
            .bs-panel {
              width: 100%;
              max-height: 90vh;
              display: flex;
              flex-direction: column;
              border-radius: 20px;
              overflow: hidden;
              pointer-events: auto;
            }
            .bs-handle {
              display: none;
            }
            @media (max-width: 639px) {
              .bs-container {
                align-items: flex-end;
                padding: 0;
              }
              .bs-panel {
                border-radius: 24px 24px 0 0;
                max-width: 100% !important;
                max-height: 92vh;
                padding-bottom: env(safe-area-inset-bottom, 0px);
              }
              .bs-handle {
                display: flex;
                justify-content: center;
                padding: 10px 0 2px;
              }
            }
          `}</style>

          <motion.div
            className="bs-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          <div className="bs-container">
            <motion.div
              className="bs-panel"
              initial={{ opacity: 0, y: 60, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 60, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              style={{
                maxWidth,
                background: isDark ? '#0f172a' : '#ffffff',
                border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(226,232,240,0.9)',
                boxShadow: isDark
                  ? '0 24px 64px rgba(0,0,0,0.75)'
                  : '0 24px 60px rgba(16, 20, 28, 0.18)',
                color: isDark ? '#f8fafc' : '#0f172a',
              }}
            >
              {/* Mobile drag handle */}
              <div className="bs-handle">
                <div
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: 999,
                    background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(16, 20, 28, 0.18)',
                  }}
                />
              </div>

              {/* Header */}
              {(title || onClose) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '16px 20px 14px',
                    borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                  }}
                >
                  <div>
                    {title && (
                      <h3
                        style={{
                          margin: 0,
                          fontSize: 17,
                          fontWeight: 800,
                          fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                          color: isDark ? '#f8fafc' : '#0f172a',
                        }}
                      >
                        {title}
                      </h3>
                    )}
                    {subtitle && (
                      <div
                        style={{
                          fontSize: 12.5,
                          color: isDark ? '#94a3b8' : '#64748b',
                          marginTop: 2,
                        }}
                      >
                        {subtitle}
                      </div>
                    )}
                  </div>

                  {onClose && (
                    <button
                      onClick={onClose}
                      aria-label="Close"
                      style={{
                        width: 36,
                        height: 36,
                        minWidth: 36,
                        borderRadius: 12,
                        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
                        background: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc',
                        color: isDark ? '#cbd5e1' : '#475569',
                        fontSize: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}

              {/* Body */}
              <div style={{ padding: '18px 20px 22px', overflowY: 'auto', flex: 1 }}>
                {children}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

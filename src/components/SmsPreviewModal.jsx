import React, { useState, useEffect, useContext } from 'react';
import BottomSheetModal from './BottomSheetModal';
import { ThemeContext } from '../contexts/ThemeContext';
import {
  detectCarrier,
  formatPhone,
  buildSmsLink,
  buildWhatsAppLink,
  getSmsSegmentInfo,
  SMS_PRESETS,
} from '../utils/carrierUtils';

/**
 * Shared SMS Preview Modal:
 * - Recipient + carrier detection pill (Mobitel / Dialog / Hutch / Airtel)
 * - One-tap English / සිංහල / Singlish presets
 * - Editable textarea + live SMS segment counter (chars · N SMS)
 * - Open SMS App & Send, WhatsApp, Copy
 */
export default function SmsPreviewModal({
  open,
  onClose,
  recipientName = 'Parent / Student',
  mobile = '',
  initialMessage = '',
  presetType = 'reminder', // 'reminder' | 'absent' | 'receipt'
  variables = {},
  onSent,
}) {
  const { mode } = useContext(ThemeContext);
  const isDark = mode === 'dark';
  const [message, setMessage] = useState(initialMessage);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setMessage(initialMessage || '');
      setCopied(false);
    }
  }, [open, initialMessage]);

  const carrier = detectCarrier(mobile);
  const formattedMobile = formatPhone(mobile);
  const seg = getSmsSegmentInfo(message);

  const applyPreset = (langKey) => {
    const template = SMS_PRESETS[langKey]?.[presetType] || SMS_PRESETS[langKey]?.reminder || '';
    const filled = template
      .replace(/{studentName}/g, variables.studentName || recipientName)
      .replace(/{className}/g, variables.className || 'Class')
      .replace(/{date}/g, variables.date || new Date().toLocaleDateString())
      .replace(/{month}/g, variables.month || new Date().toLocaleString('en-US', { month: 'long' }))
      .replace(/{amount}/g, variables.amount || '0')
      .replace(/{balance}/g, variables.balance || variables.amount || '0');
    setMessage(filled);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  };

  const handleOpenSms = () => {
    if (!mobile) return;
    window.location.href = buildSmsLink(mobile, message);
    onSent?.();
  };

  const handleOpenWhatsApp = () => {
    if (!mobile) return;
    window.open(buildWhatsAppLink(mobile, message), '_blank', 'noopener,noreferrer');
    onSent?.();
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="SMS Preview & Send"
      subtitle="Check message length before sending from your SIM"
    >
      {/* Recipient & Carrier Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 14px',
          borderRadius: 16,
          background: isDark ? 'rgba(28, 32, 42,0.75)' : '#f8fafc',
          border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5, color: isDark ? '#f8fafc' : '#0f172a' }}>
            {recipientName}
          </div>
          <div
            style={{
              fontSize: 13,
              fontFamily: "'Inter', sans-serif",
              color: isDark ? '#94a3b8' : '#475569',
              marginTop: 2,
            }}
          >
            {formattedMobile || 'No mobile number'}
          </div>
        </div>

        <span
          style={{
            padding: '5px 11px',
            borderRadius: 999,
            fontSize: 11.5,
            fontWeight: 700,
            color: carrier.color,
            background: carrier.bg,
            border: `1px solid ${carrier.border}`,
          }}
        >
          {carrier.name} SIM
        </span>
      </div>

      {/* Quick Language Preset Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b' }}>
          Template:
        </span>
        {Object.entries(SMS_PRESETS).map(([key, item]) => (
          <button
            key={key}
            type="button"
            onClick={() => applyPreset(key)}
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              background: isDark ? 'rgba(59, 108, 230,0.16)' : '#eef2ff',
              color: isDark ? '#a5b4fc' : '#3b6ce6',
              border: isDark ? '1px solid rgba(91, 141, 239,0.35)' : '1px solid #c7d2fe',
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Editable Textarea */}
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={5}
        placeholder="Type your SMS message..."
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 14,
          fontSize: 14,
          lineHeight: 1.55,
          fontFamily: "'Inter', sans-serif",
          background: isDark ? 'rgba(3,7,18,0.65)' : '#ffffff',
          color: isDark ? '#f8fafc' : '#0f172a',
          border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
          outline: 'none',
          resize: 'vertical',
        }}
      />

      {/* Live Segment Counter */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 8,
          marginBottom: 18,
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        <span style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
          {seg.isUnicode ? 'Unicode (Sinhala/Emoji)' : 'Standard GSM-7'}
        </span>
        <span
          style={{
            color: seg.segments > 1 ? '#f0a534' : '#22c58b',
            background: seg.segments > 1 ? 'rgba(245,158,11,0.12)' : 'rgba(16,185,129,0.12)',
            padding: '3px 10px',
            borderRadius: 999,
          }}
        >
          {seg.chars} chars · {seg.segments} SMS
        </span>
      </div>

      {/* Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button
          type="button"
          onClick={handleOpenSms}
          disabled={!mobile}
          style={{
            gridColumn: '1 / -1',
            minHeight: 46,
            borderRadius: 14,
            border: 'none',
            background: mobile ? 'linear-gradient(135deg, #3b6ce6 0%, #5f6ee0 100%)' : '#94a3b8',
            color: '#fff',
            fontWeight: 700,
            fontSize: 14.5,
            cursor: mobile ? 'pointer' : 'not-allowed',
            boxShadow: mobile ? '0 8px 20px -4px rgba(59, 108, 230,0.45)' : 'none',
          }}
        >
          Open SMS App & Send
        </button>

        <button
          type="button"
          onClick={handleOpenWhatsApp}
          disabled={!mobile}
          style={{
            minHeight: 42,
            borderRadius: 12,
            border: '1px solid rgba(16,185,129,0.35)',
            background: 'rgba(16,185,129,0.12)',
            color: '#059669',
            fontWeight: 700,
            fontSize: 13,
            cursor: mobile ? 'pointer' : 'not-allowed',
          }}
        >
          Send via WhatsApp
        </button>

        <button
          type="button"
          onClick={handleCopy}
          style={{
            minHeight: 42,
            borderRadius: 12,
            border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
            background: isDark ? 'rgba(255,255,255,0.06)' : '#f8fafc',
            color: isDark ? '#f8fafc' : '#334155',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          {copied ? 'Copied!' : 'Copy Message'}
        </button>
      </div>
    </BottomSheetModal>
  );
}

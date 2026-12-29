import React, { useState, useEffect, useMemo, useContext } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import API_BASE_URL from '../config';
import { ThemeContext } from '../contexts/ThemeContext';
import AppToast from '../components/AppToast';

const STORAGE_KEY_LINKS = 'eduflex_whatsapp_group_links_v1';
const STORAGE_KEY_TEMPLATES = 'eduflex_whatsapp_custom_note_v1';

const PRESET_TEMPLATES = {
  class_and_fee: {
    label: 'Class + Fee Reminder',
    si:
`📢 *{grade} — {subject} පන්තිය*
📅 දිනය: {date}
⏰ වේලාව: {time}

{feeLine}{customNote}
කරුණාකර නියමිත වේලාවට පන්තියට සම්බන්ධ වන්න. ස්තූතියි! 🙏`,
    en:
`📢 *{grade} — {subject} Class*
📅 Date: {date}
⏰ Time: {time}

{feeLine}{customNote}
Please attend on time. Thank you! 🙏`,
    singlish:
`📢 *{grade} — {subject} Class*
📅 Date: {date}
⏰ Time: {time}

{feeLine}{customNote}
Karunakara time ekata class ekata enna. Thank you! 🙏`,
  },
  class_notice: {
    label: 'Class Time Notice',
    si:
`📚 *{grade} — {subject} පන්ති දැනුම්දීම*
📅 දිනය: {date}
⏰ වේලාව: {time}

{customNote}කරුණාකර නියමිත වේලාවට පැමිණෙන්න. ස්තූතියි!`,
    en:
`📚 *{grade} — {subject} Class Notice*
📅 Date: {date}
⏰ Time: {time}

{customNote}Please be on time. Thank you!`,
    singlish:
`📚 *{grade} — {subject} Class Notice*
📅 Date: {date}
⏰ Time: {time}

{customNote}Karunakara time ekata enna. Thank you!`,
  },
  fee_only: {
    label: 'Fee Reminder',
    si:
`💰 *{grade} — {subject} පන්ති ගාස්තු සිහිකැඳවීම*

{month} මාසය සඳහා පන්ති ගාස්තු තවමත් ගෙවා නොමැති සිසුන් කරුණාකර හැකි ඉක්මනින් ගෙවා නිම කරන්න.
{customNote}ස්තූතියි! 🙏`,
    en:
`💰 *{grade} — {subject} Fee Reminder*

Students who have not yet settled class fees for {month}, please pay at your earliest convenience.
{customNote}Thank you! 🙏`,
    singlish:
`💰 *{grade} — {subject} Fee Reminder*

{month} month class fees thama pay karapu nathi students la karunakara ikmanin settle karanna.
{customNote}Thank you! 🙏`,
  },
  cancelled: {
    label: 'Class Postponed / Off',
    si:
`⚠️ *වැදගත් දැනුම්දීමයි — {grade} ({subject})*

{date} දින පැවැත්වීමට නියමිතව තිබූ පන්තිය නොපැවැත්වේ.
{customNote}නව දිනය/වේලාව පසුව දැනුම් දෙනු ලැබේ. ස්තූතියි!`,
    en:
`⚠️ *Important Notice — {grade} ({subject})*

The class scheduled for {date} will not be held.
{customNote}The rescheduled date/time will be informed shortly. Thank you!`,
    singlish:
`⚠️ *Important Notice — {grade} ({subject})*

{date} thiyenna thibba class eka ada na.
{customNote}Next date/time passe danum dennam. Thank you!`,
  },
  custom: {
    label: 'Custom Message',
    si: `{customNote}`,
    en: `{customNote}`,
    singlish: `{customNote}`,
  },
};

const FEE_LINES = {
  si: '💰 *පන්ති ගාස්තු:* {month} මාසය සඳහා පන්ති ගාස්තු ගෙවා නොමැති සිසුන් කරුණාකර ගෙවා නිම කරන්න.\n',
  en: '💰 *Class Fees:* Students with pending fees for {month}, please settle them on time.\n',
  singlish: '💰 *Class Fees:* {month} month fees thama gewala nathi aya karunakara settle karanna.\n',
};

function formatReadableDate(isoDate) {
  if (!isoDate) return '';
  try {
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  } catch {
    return isoDate;
  }
}

export default function WhatsAppGroups() {
  const { mode } = useContext(ThemeContext);
  const isDark = mode === 'dark';

  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [groupLinks, setGroupLinks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_LINKS) || '{}');
    } catch {
      return {};
    }
  });
  const [linkInput, setLinkInput] = useState('');

  // Composer state
  const [templateKey, setTemplateKey] = useState('class_and_fee');
  const [lang, setLang] = useState('si');
  const [classDate, setClassDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [classTime, setClassTime] = useState('03:30 PM');
  const [monthName, setMonthName] = useState(() =>
    new Date().toLocaleString('en-US', { month: 'long' })
  );
  const [includeFeeReminder, setIncludeFeeReminder] = useState(true);
  const [customNote, setCustomNote] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_TEMPLATES) || '';
    } catch {
      return '';
    }
  });
  const [manualOverride, setManualOverride] = useState('');
  const [isManualEdit, setIsManualEdit] = useState(false);

  const [toast, setToast] = useState({ open: false, message: '', tone: 'success' });

  const showToast = (message, tone = 'success') => {
    setToast({ open: true, message, tone });
    setTimeout(() => setToast(prev => ({ ...prev, open: false })), 2800);
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [gRes, sRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/students/grades`),
          axios.get(`${API_BASE_URL}/api/subjects`),
        ]);
        const normalizedGrades = (gRes.data || [])
          .map(g => (typeof g === 'string' ? g : g?.name))
          .filter(Boolean);
        setGrades(normalizedGrades);
        setSubjects(sRes.data || []);
        if (normalizedGrades.length > 0) setSelectedGrade(normalizedGrades[0]);
        if (sRes.data?.length > 0) setSelectedSubject(sRes.data[0].name);
      } catch (err) {
        console.error('Failed to load grades/subjects:', err);
        showToast('Could not load grades from server', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Key for saving link per Grade + Subject (or Grade)
  const linkKey = selectedGrade ? `${selectedGrade}__${selectedSubject || 'ALL'}` : '';
  const fallbackGradeKey = selectedGrade ? `${selectedGrade}__ALL` : '';
  const savedLink = groupLinks[linkKey] || groupLinks[fallbackGradeKey] || '';

  useEffect(() => {
    setLinkInput(savedLink);
  }, [savedLink, linkKey]);

  const handleSaveLink = () => {
    if (!selectedGrade) return;
    const trimmed = linkInput.trim();
    if (trimmed && !trimmed.startsWith('https://chat.whatsapp.com/') && !trimmed.startsWith('https://wa.me/')) {
      showToast('Please enter a valid WhatsApp group invite link (https://chat.whatsapp.com/...)', 'warning');
      return;
    }
    const next = { ...groupLinks, [linkKey]: trimmed };
    setGroupLinks(next);
    localStorage.setItem(STORAGE_KEY_LINKS, JSON.stringify(next));
    showToast(trimmed ? `Group link saved for ${selectedGrade}!` : 'Group link cleared', 'success');
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TEMPLATES, customNote);
    } catch {
      // ignore storage errors
    }
  }, [customNote]);

  // Build message from template
  const generatedMessage = useMemo(() => {
    const tpl = PRESET_TEMPLATES[templateKey]?.[lang] || PRESET_TEMPLATES.class_and_fee.si;
    const feeLine = includeFeeReminder && templateKey === 'class_and_fee'
      ? (FEE_LINES[lang] || FEE_LINES.si).replace(/{month}/g, monthName)
      : '';
    const noteLine = customNote.trim() ? `${customNote.trim()}\n` : '';
    return tpl
      .replace(/{grade}/g, selectedGrade || 'Class')
      .replace(/{subject}/g, selectedSubject || '')
      .replace(/{date}/g, formatReadableDate(classDate))
      .replace(/{time}/g, classTime || '')
      .replace(/{month}/g, monthName || '')
      .replace(/{feeLine}/g, feeLine)
      .replace(/{customNote}/g, noteLine)
      .trim();
  }, [templateKey, lang, selectedGrade, selectedSubject, classDate, classTime, monthName, includeFeeReminder, customNote]);

  const finalMessage = isManualEdit ? manualOverride : generatedMessage;

  const handleCopyMessage = async () => {
    if (!finalMessage) return false;
    try {
      await navigator.clipboard.writeText(finalMessage);
      showToast('Message copied! Paste it into the WhatsApp group.', 'success');
      return true;
    } catch {
      showToast('Failed to copy automatically — please select and copy', 'warning');
      return false;
    }
  };

  // Recommended flow for WhatsApp Groups:
  // WhatsApp does not prefill text into group invite URLs, so we copy automatically and open the group!
  const handleCopyAndOpenGroup = async () => {
    if (!savedLink) {
      showToast('Please save the WhatsApp Group link for this grade first!', 'warning');
      return;
    }
    await handleCopyMessage();
    window.open(savedLink, '_blank', 'noopener,noreferrer');
  };

  // Direct WhatsApp Share (opens WhatsApp contact/group picker with message pre-filled!)
  const handleShareDirectWhatsApp = () => {
    if (!finalMessage) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(finalMessage)}`, '_blank', 'noopener,noreferrer');
  };

  // Surface styles
  const cardStyle = {
    background: isDark ? 'rgba(20, 23, 30, 0.84)' : '#ffffff',
    border: isDark ? '1px solid rgba(255,255,255,0.09)' : '1px solid #e2e8f0',
    borderRadius: 20,
    padding: 20,
    boxShadow: isDark ? '0 14px 36px rgba(0,0,0,0.4)' : '0 8px 24px rgba(16, 20, 28, 0.04)',
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 700,
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
    color: isDark ? '#94a3b8' : '#64748b',
    marginBottom: 6,
  };

  const inputStyle = {
    width: '100%',
    minHeight: 42,
    padding: '9px 13px',
    borderRadius: 12,
    fontSize: 14,
    fontFamily: "'Inter', sans-serif",
    background: isDark ? 'rgba(3,7,18,0.65)' : '#f8fafc',
    color: isDark ? '#f8fafc' : '#0f172a',
    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
    outline: 'none',
  };

  const configuredCount = grades.filter(g => {
    return Object.entries(groupLinks).some(([k, v]) => k.startsWith(`${g}__`) && Boolean(v));
  }).length;

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', paddingBottom: 40 }}>
      <style>{`
        .wa-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 20px;
          align-items: start;
        }
        .wa-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (max-width: 900px) {
          .wa-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 560px) {
          .wa-form-row { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          borderRadius: 22,
          padding: '22px 24px',
          marginBottom: 22,
          background: isDark
            ? 'linear-gradient(135deg, rgba(16,185,129,0.2) 0%, rgba(20, 23, 30, 0.88) 100%)'
            : 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 70%, #eef2ff 100%)',
          border: isDark ? '1px solid rgba(16,185,129,0.3)' : '1px solid #a7f3d0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{
              padding: '4px 10px',
              borderRadius: 999,
              background: 'rgba(16,185,129,0.16)',
              color: '#059669',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.6px',
              textTransform: 'uppercase',
            }}>
              WhatsApp Group Broadcaster
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b' }}>
              {configuredCount} / {grades.length} Grades Linked
            </span>
          </div>
          <h1 style={{
            margin: 0,
            fontSize: 'clamp(22px, 3vw, 30px)',
            fontWeight: 800,
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
            color: isDark ? '#f8fafc' : '#0f172a',
          }}>
            WhatsApp Group Messages
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: isDark ? '#94a3b8' : '#475569' }}>
            Send customized class date, time &amp; fee reminders directly to each grade&apos;s WhatsApp group.
          </p>
        </div>
      </motion.div>

      <div className="wa-grid">
        {/* LEFT COLUMN: Controls & Composer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 1. Target Grade & Group Link Card */}
          <div style={cardStyle}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: isDark ? '#f8fafc' : '#0f172a' }}>
              1. Select Grade &amp; Group Link
            </div>

            <div className="wa-form-row" style={{ marginBottom: 14 }}>
              <div>
                <label style={labelStyle}>Grade</label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  style={inputStyle}
                  disabled={loading}
                >
                  {grades.length === 0 && <option value="">Loading grades...</option>}
                  {grades.map((g) => {
                    const hasLink = Object.entries(groupLinks).some(([k, v]) => k.startsWith(`${g}__`) && Boolean(v));
                    return (
                      <option key={g} value={g}>
                        {hasLink ? `✓ ${g}` : g}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Subject</label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  style={inputStyle}
                  disabled={loading}
                >
                  {subjects.length === 0 && <option value="">All Subjects</option>}
                  {subjects.map((s) => (
                    <option key={s._id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>
                  WhatsApp Group Invite Link ({selectedGrade || 'Grade'})
                </label>
                {savedLink && (
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#059669',
                    background: 'rgba(16,185,129,0.12)',
                    padding: '2px 8px',
                    borderRadius: 999,
                  }}>
                    Group Ready
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  style={{ ...inputStyle, flex: 1, minWidth: 210 }}
                />
                <button
                  type="button"
                  onClick={handleSaveLink}
                  style={{
                    minHeight: 42,
                    padding: '0 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #3b6ce6, #5f6ee0)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  Save Link
                </button>
              </div>
              <div style={{ fontSize: 11.5, color: isDark ? '#64748b' : '#94a3b8', marginTop: 6 }}>
                Links are saved securely in your browser (localStorage) — zero database changes.
              </div>
            </div>
          </div>

          {/* 2. Customize Message Card */}
          <div style={cardStyle}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: isDark ? '#f8fafc' : '#0f172a' }}>
              2. Customize Message
            </div>

            {/* Template selector pills */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Message Type</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {Object.entries(PRESET_TEMPLATES).map(([key, tpl]) => {
                  const active = templateKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => { setTemplateKey(key); setIsManualEdit(false); }}
                      style={{
                        minHeight: 36,
                        padding: '6px 12px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: active ? '1px solid #3b6ce6' : (isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1'),
                        background: active ? '#3b6ce6' : 'transparent',
                        color: active ? '#fff' : (isDark ? '#cbd5e1' : '#334155'),
                      }}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language toggle */}
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Language</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { key: 'si', label: 'සිංහල' },
                  { key: 'en', label: 'English' },
                  { key: 'singlish', label: 'Singlish' },
                ].map((item) => {
                  const active = lang === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => { setLang(item.key); setIsManualEdit(false); }}
                      style={{
                        minHeight: 36,
                        padding: '6px 14px',
                        borderRadius: 10,
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: active ? '1px solid #22c58b' : (isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1'),
                        background: active ? 'rgba(16,185,129,0.16)' : 'transparent',
                        color: active ? '#059669' : (isDark ? '#cbd5e1' : '#475569'),
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date & Time */}
            {templateKey !== 'fee_only' && templateKey !== 'custom' && (
              <div className="wa-form-row" style={{ marginBottom: 14 }}>
                <div>
                  <label style={labelStyle}>Class Date</label>
                  <input
                    type="date"
                    value={classDate}
                    onChange={(e) => { setClassDate(e.target.value); setIsManualEdit(false); }}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Class Time</label>
                  <input
                    type="text"
                    value={classTime}
                    onChange={(e) => { setClassTime(e.target.value); setIsManualEdit(false); }}
                    placeholder="e.g. 03:30 PM - 05:30 PM"
                    style={inputStyle}
                  />
                </div>
              </div>
            )}

            {/* Fee Reminder Toggle + Month */}
            {(templateKey === 'class_and_fee' || templateKey === 'fee_only') && (
              <div style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: isDark ? 'rgba(245,158,11,0.1)' : '#fffbeb',
                border: isDark ? '1px solid rgba(245,158,11,0.28)' : '1px solid #fde68a',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13.5, fontWeight: 700, color: isDark ? '#fcd34d' : '#b45309' }}>
                  <input
                    type="checkbox"
                    checked={templateKey === 'fee_only' ? true : includeFeeReminder}
                    disabled={templateKey === 'fee_only'}
                    onChange={(e) => { setIncludeFeeReminder(e.target.checked); setIsManualEdit(false); }}
                    style={{ width: 17, height: 17, accentColor: '#f0a534' }}
                  />
                  Include Class Fee Reminder (පන්ති ගාස්තු)
                </label>

                <input
                  type="text"
                  value={monthName}
                  onChange={(e) => { setMonthName(e.target.value); setIsManualEdit(false); }}
                  placeholder="Month (e.g. January)"
                  style={{ ...inputStyle, width: 150, minHeight: 36, padding: '6px 10px' }}
                />
              </div>
            )}

            {/* Extra Custom Note */}
            <div>
              <label style={labelStyle}>Extra Custom Note (optional)</label>
              <textarea
                rows={3}
                value={customNote}
                onChange={(e) => { setCustomNote(e.target.value); setIsManualEdit(false); }}
                placeholder="e.g. අද tute එක අනිවාර්යයෙන් අරගෙන එන්න / Bring your past papers..."
                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live WhatsApp Preview & Send Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: isDark ? '#f8fafc' : '#0f172a' }}>
                3. Live WhatsApp Preview
              </div>
              {isManualEdit && (
                <button
                  type="button"
                  onClick={() => setIsManualEdit(false)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: '#3b6ce6',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  ↺ Reset to Template
                </button>
              )}
            </div>

            {/* Authentic WhatsApp Bubble Preview */}
            <div style={{
              borderRadius: 18,
              padding: 16,
              background: isDark ? '#0b141a' : '#efeae2',
              border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #d1d5db',
              marginBottom: 14,
            }}>
              <div style={{
                background: isDark ? '#005c4b' : '#d9fdd3',
                color: isDark ? '#e9edef' : '#111b21',
                borderRadius: '14px 14px 4px 14px',
                padding: '12px 14px',
                fontSize: 13.8,
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap',
                boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
              }}>
                {finalMessage || 'Type your message...'}
                <div style={{ textAlign: 'right', fontSize: 10.5, opacity: 0.65, marginTop: 6 }}>
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ✓✓
                </div>
              </div>
            </div>

            {/* Editable final message box */}
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Edit Final Text Directly (Optional)</label>
              <textarea
                rows={5}
                value={finalMessage}
                onChange={(e) => {
                  setIsManualEdit(true);
                  setManualOverride(e.target.value);
                }}
                style={{ ...inputStyle, fontSize: 13, lineHeight: 1.5, resize: 'vertical' }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleCopyAndOpenGroup}
                style={{
                  width: '100%',
                  minHeight: 48,
                  borderRadius: 14,
                  border: 'none',
                  background: savedLink
                    ? 'linear-gradient(135deg, #22c58b 0%, #059669 100%)'
                    : (isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'),
                  color: '#fff',
                  fontSize: 14.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: savedLink ? '0 8px 22px -4px rgba(16,185,129,0.45)' : 'none',
                }}
              >
                Copy &amp; Open {selectedGrade || 'Grade'} Group
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleShareDirectWhatsApp}
                style={{
                  width: '100%',
                  minHeight: 44,
                  borderRadius: 12,
                  border: '1px solid rgba(16,185,129,0.4)',
                  background: 'rgba(16,185,129,0.12)',
                  color: '#059669',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Share via WhatsApp (Pre-filled Picker)
              </motion.button>

              <button
                type="button"
                onClick={handleCopyMessage}
                style={{
                  width: '100%',
                  minHeight: 42,
                  borderRadius: 12,
                  border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1',
                  background: 'transparent',
                  color: isDark ? '#e2e8f0' : '#334155',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Copy Message Only
              </button>
            </div>
          </div>

          {/* Saved Grade Groups Quick Switcher */}
          <div style={cardStyle}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 10, color: isDark ? '#f8fafc' : '#0f172a' }}>
              Quick Grade Switcher
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {grades.map((g) => {
                const active = g === selectedGrade;
                const linked = Object.entries(groupLinks).some(([k, v]) => k.startsWith(`${g}__`) && Boolean(v));
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: active
                        ? '1.5px solid #22c58b'
                        : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0'),
                      background: active
                        ? 'rgba(16,185,129,0.16)'
                        : (isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc'),
                      color: active ? '#059669' : (isDark ? '#cbd5e1' : '#334155'),
                    }}
                  >
                    {linked ? '● ' : ''}{g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <AppToast
        open={toast.open}
        message={toast.message}
        tone={toast.tone}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
      />
    </div>
  );
}

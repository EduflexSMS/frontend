// Sri Lankan Mobile Carrier Detection & Formatting Utilities (Pure frontend, zero DB changes)

export const CARRIER_INFO = {
  Mobitel: { name: 'Mobitel', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)', border: 'rgba(2, 132, 199, 0.28)' },
  Dialog:  { name: 'Dialog',  color: '#e11d48', bg: 'rgba(225, 29, 72, 0.12)',  border: 'rgba(225, 29, 72, 0.28)' },
  Hutch:   { name: 'Hutch',   color: '#f97316', bg: 'rgba(249, 115, 22, 0.12)', border: 'rgba(249, 115, 22, 0.28)' },
  Airtel:  { name: 'Airtel',  color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)',  border: 'rgba(220, 38, 38, 0.28)' },
  SLT:     { name: 'SLT',     color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)',  border: 'rgba(37, 99, 235, 0.28)' },
  Unknown: { name: 'Mobile',  color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)', border: 'rgba(100, 116, 139, 0.24)' },
};

/**
 * Normalize a Sri Lankan phone number to 10-digit local format (07XXXXXXXX)
 */
export function normalizeLocalPhone(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/[^\d+]/g, '').trim();
  if (digits.startsWith('+94')) digits = '0' + digits.slice(3);
  else if (digits.startsWith('94') && digits.length === 11) digits = '0' + digits.slice(2);
  else if (digits.length === 9 && digits.startsWith('7')) digits = '0' + digits;
  return digits.replace(/\D/g, '');
}

/**
 * Format phone number nicely as 07X XXX XXXX
 */
export function formatPhone(raw) {
  const local = normalizeLocalPhone(raw);
  if (local.length === 10) {
    return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return raw || '';
}

/**
 * Detect Sri Lankan carrier from mobile prefix
 */
export function detectCarrier(raw) {
  const local = normalizeLocalPhone(raw);
  if (!local || local.length < 3) return CARRIER_INFO.Unknown;
  const prefix = local.slice(0, 3);
  if (prefix === '070' || prefix === '071') return CARRIER_INFO.Mobitel;
  if (prefix === '074' || prefix === '076' || prefix === '077') return CARRIER_INFO.Dialog;
  if (prefix === '072' || prefix === '078') return CARRIER_INFO.Hutch;
  if (prefix === '075') return CARRIER_INFO.Airtel;
  if (prefix.startsWith('01') || prefix.startsWith('03') || prefix.startsWith('04') || prefix.startsWith('05') || prefix.startsWith('06') || prefix.startsWith('08') || prefix.startsWith('09')) {
    return CARRIER_INFO.SLT;
  }
  return CARRIER_INFO.Unknown;
}

/**
 * Build native sms: deep link
 */
export function buildSmsLink(rawMobile, message = '') {
  const local = normalizeLocalPhone(rawMobile);
  if (!local) return '#';
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const sep = isIOS ? '&' : '?';
  return `sms:${local}${sep}body=${encodeURIComponent(message)}`;
}

/**
 * Build WhatsApp wa.me deep link with country code (+94 default)
 */
export function buildWhatsAppLink(rawMobile, message = '', countryCode = '94') {
  const local = normalizeLocalPhone(rawMobile);
  if (!local) return '#';
  const intl = local.startsWith('0') ? `${countryCode}${local.slice(1)}` : local;
  return `https://wa.me/${intl}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/**
 * Compute live SMS segment count (GSM-7 vs Unicode/Sinhala)
 */
export function getSmsSegmentInfo(text = '') {
  const len = text.length;
  // Detect non-ASCII / Sinhala characters
  const isUnicode = /[^\x00-\x7F]/.test(text);
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;

  let segments = 1;
  if (len === 0) segments = 0;
  else if (len > singleLimit) segments = Math.ceil(len / multiLimit);

  return {
    chars: len,
    segments,
    isUnicode,
    limit: segments <= 1 ? singleLimit : segments * multiLimit,
  };
}

/**
 * Built-in SMS Template Presets (English, Sinhala, Singlish)
 */
export const SMS_PRESETS = {
  en: {
    label: 'English',
    reminder: 'EduFlex Reminder: Dear Parent, class fee of Rs. {amount} for {studentName} ({month}) is pending. Please settle at your earliest. Thank you!',
    absent: 'EduFlex Alert: Dear Parent, {studentName} was absent from {className} on {date}. Please contact us if needed.',
    receipt: 'EduFlex Receipt: Payment of Rs. {amount} received for {studentName} ({month}). Thank you!',
  },
  si: {
    label: 'සිංහල',
    reminder: 'EduFlex සිහිකැඳවීම: {studentName} සිසුවාගේ {month} මාසයේ පන්ති ගාස්තුව (රු. {amount}) තවමත් ගෙවා නොමැත. කරුණාකර හැකි ඉක්මනින් ගෙවන්න. ස්තූතියි!',
    absent: 'EduFlex දැනුම්දීම: {studentName} සිසුවා {date} දින {className} පන්තියට පැමිණ නැත.',
    receipt: 'EduFlex රිසිට්පත: {studentName} සිසුවාගේ {month} මාසය සඳහා රු. {amount} ක ගෙවීම සාර්ථකව ලැබුණි. ස්තූතියි!',
  },
  singlish: {
    label: 'Singlish',
    reminder: 'EduFlex Reminder: {studentName} ge {month} month class fee (Rs. {amount}) thama pay karala na. Karunakara ikmanin settle karanna. Thank you!',
    absent: 'EduFlex Alert: {studentName} ada ({date}) {className} class ekata awe na.',
    receipt: 'EduFlex Receipt: {studentName} ge {month} fee Rs. {amount} labuna. Bohoma sthuthi!',
  },
};

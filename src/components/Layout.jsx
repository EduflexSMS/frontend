import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, Outlet, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { ThemeContext } from '../contexts/ThemeContext';
import API_BASE_URL from '../config';
import logo from '../assets/logo.jpg';
import AdminSettingsDialog from './AdminSettingsDialog';
import FeeRemindersDialog from './FeeRemindersDialog';
import { EASE_GLIDE, EASE_EXIT, springPill } from '../utils/animations';

// ─── OBSIDIAN / FROSTED MICA GLASS TOKENS ─────────────────────────────────────
const T = {
  dark: {
    bg: '#090a0e',
    sidebar: 'rgba(16, 18, 24, 0.78)',
    sidebarBorder: 'rgba(255, 255, 255, 0.075)',
    card: 'rgba(22, 25, 34, 0.78)',
    glass: 'rgba(16, 18, 24, 0.8)',
    border: 'rgba(255, 255, 255, 0.075)',
    borderStrong: 'rgba(255, 255, 255, 0.12)',
    text: '#f2f4f8',
    muted: '#697386',
    sub: '#9aa3b2',
    activeText: '#ffffff',
    surface: 'rgba(255, 255, 255, 0.045)',
    accent: '#5b8def',
    accentBg: 'linear-gradient(180deg, #6b98f2 0%, #4879e5 100%)',
    accentShadow: '0 1px 2px rgba(0,0,0,0.28), 0 6px 18px -6px rgba(91,141,239,0.45), inset 0 1px 0 0 rgba(255,255,255,0.26)',
    inputBg: 'rgba(255, 255, 255, 0.045)',
  },
  light: {
    bg: '#f3f5f9',
    sidebar: 'rgba(255, 255, 255, 0.8)',
    sidebarBorder: 'rgba(16, 20, 28, 0.075)',
    card: 'rgba(255, 255, 255, 0.88)',
    glass: 'rgba(255, 255, 255, 0.84)',
    border: 'rgba(16, 20, 28, 0.075)',
    borderStrong: 'rgba(16, 20, 28, 0.12)',
    text: '#10141c',
    muted: '#7c8698',
    sub: '#4f596b',
    activeText: '#ffffff',
    surface: 'rgba(16, 20, 28, 0.04)',
    accent: '#3b6ce6',
    accentBg: 'linear-gradient(180deg, #4b7ce6 0%, #3563d8 100%)',
    accentShadow: '0 1px 2px rgba(16,20,28,0.12), 0 6px 16px -6px rgba(59,108,230,0.4), inset 0 1px 0 0 rgba(255,255,255,0.28)',
    inputBg: 'rgba(16, 20, 28, 0.04)',
  },
};

const A = {
  primary: '#5b8def',
  indigo: '#5b8def',
  violet: '#7c8cf8',
  cyan: '#38bdf8',
  emerald: '#22c58b',
  amber: '#f0a534',
  rose: '#f05d76',
  coral: '#f05d76',
};

// ─── NAV ITEMS ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { path: '/',             icon: HomeIcon,     label: 'Home'     },
  { path: '/students',     icon: UsersIcon,    label: 'Students' },
  { path: '/reports',      icon: ChartIcon,    label: 'Reports'  },
  { path: '/pos',          icon: CartIcon,     label: 'POS'      },
  { path: '/daily-report', icon: CalIcon,      label: 'Daily'    },
];

const SIDEBAR_EXTRA = [
  { path: '/whatsapp',     icon: WhatsAppIcon, label: 'WhatsApp Groups' },
  { path: '/tutes',        icon: BookIcon,     label: 'Tutes'           },
  { path: '/exams',        icon: BookIcon,     label: 'Exams'           },
  { path: '/add-student',  icon: PlusIcon,     label: 'Add Student'     },
  { path: '/add-subject',  icon: BookIcon,     label: 'Add Subject'     },
  { path: '/teachers',     icon: CapIcon,      label: 'Teachers'        },
  { path: '/qr-scanner',   icon: QrIcon,       label: 'QR Scanner'      },
];

// ─── SVG ICON COMPONENTS ──────────────────────────────────────────────────────
function WhatsAppIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
    </svg>
  );
}
function HomeIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}
function UsersIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
    </svg>
  );
}
function ChartIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
      <line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  );
}
function CartIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 001.95-1.57L23 6H6"/>
    </svg>
  );
}
function CalIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
function PlusIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="16"/>
      <line x1="8" y1="12" x2="16" y2="12"/>
    </svg>
  );
}
function BookIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
    </svg>
  );
}
function QrIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="3" y="14" width="7" height="7"/>
      <line x1="14" y1="14" x2="14" y2="14"/><line x1="17" y1="14" x2="17" y2="14"/>
      <line x1="20" y1="14" x2="20" y2="14"/><line x1="20" y1="17" x2="20" y2="17"/>
      <line x1="17" y1="20" x2="20" y2="20"/><line x1="14" y1="17" x2="14" y2="20"/>
    </svg>
  );
}
function CapIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
    </svg>
  );
}
function GlobeIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
    </svg>
  );
}
function MoonIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
    </svg>
  );
}
function SunIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}
function LogoutIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  );
}
function MenuIcon({ size = 20, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6"/>
      <line x1="3" y1="12" x2="16" y2="12"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  );
}
function LockIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
      <path d="M7 11V7a5 5 0 0110 0v4"/>
    </svg>
  );
}
function BellIcon({ size = 17, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  );
}

// ─── SIDEBAR NAV ITEM (EQUAL GAPS, CENTERED ICON, GLIDING PILL) ──────────────
function SideNavItem({ item, active, onClick, theme, collapsed, pillLayoutId }) {
  const colors = T[theme];
  const IconComp = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={active ? '' : 'smooth-nav-item'}
      style={{
        width: collapsed ? 40 : '100%',
        height: 40,
        margin: collapsed ? '0 auto 2px' : '0 0 2px',
        display: 'flex',
        alignItems: 'center',
        gap: collapsed ? 0 : 12,
        justifyContent: collapsed ? 'center' : 'flex-start',
        padding: collapsed ? 0 : '0 12px',
        borderRadius: 11,
        cursor: 'pointer',
        border: 'none',
        outline: 'none',
        background: 'transparent',
        position: 'relative',
        color: active ? '#ffffff' : colors.sub,
        transition: 'background-color 140ms cubic-bezier(0.22, 1, 0.36, 1), color 140ms cubic-bezier(0.22, 1, 0.36, 1), transform 100ms cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      {/* Gliding Active Highlight Pill */}
      {active && (
        <motion.div
          layoutId={pillLayoutId}
          transition={springPill}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 11,
            background: colors.accentBg,
            boxShadow: colors.accentShadow,
            border: '1px solid rgba(255, 255, 255, 0.14)',
            zIndex: 0,
          }}
        />
      )}

      {/* Centered Icon Container */}
      <span style={{
        width: 20,
        height: 20,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        zIndex: 1,
      }}>
        <IconComp size={18} color={active ? '#ffffff' : colors.sub} />
      </span>

      {/* Label */}
      {!collapsed && (
        <span style={{
          fontWeight: active ? 600 : 500,
          fontSize: 13.5,
          letterSpacing: '-0.01em',
          position: 'relative',
          zIndex: 1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {item.label}
        </span>
      )}
    </button>
  );
}

// ─── SIDEBAR UTILITY BUTTON (MATCHES NAV ITEM GEOMETRY EXACTLY) ──────────────
function SideUtilButton({ icon, label, onClick, theme, collapsed, badgeCount = 0, tone = 'default' }) {
  const colors = T[theme];
  const isAmber = tone === 'amber';
  const isDanger = tone === 'danger';

  return (
    <button
      type="button"
      onClick={onClick}
      title={collapsed ? (badgeCount > 0 ? `${label} (${badgeCount})` : label) : undefined}
      className={isAmber || isDanger ? '' : 'smooth-nav-item'}
      style={{
        width: collapsed ? 40 : '100%',
        height: 40,
        margin: collapsed ? '0 auto 2px' : '0 0 2px',
        display: 'flex',
        alignItems: 'center',
        gap: collapsed ? 0 : 12,
        justifyContent: collapsed ? 'center' : 'flex-start',
        padding: collapsed ? 0 : '0 12px',
        borderRadius: 11,
        cursor: 'pointer',
        border: isAmber
          ? '1px solid rgba(240, 165, 52, 0.24)'
          : isDanger
          ? '1px solid rgba(240, 93, 118, 0.18)'
          : '1px solid transparent',
        outline: 'none',
        background: isAmber
          ? 'rgba(240, 165, 52, 0.09)'
          : isDanger
          ? 'rgba(240, 93, 118, 0.08)'
          : 'transparent',
        color: isAmber ? A.amber : isDanger ? A.rose : colors.sub,
        position: 'relative',
        transition: 'background-color 140ms cubic-bezier(0.22, 1, 0.36, 1), border-color 140ms cubic-bezier(0.22, 1, 0.36, 1), transform 100ms cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      <span style={{
        width: 20,
        height: 20,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {icon}
      </span>

      {!collapsed && (
        <span style={{
          fontWeight: isAmber || isDanger ? 600 : 500,
          fontSize: 13.5,
          letterSpacing: '-0.01em',
          whiteSpace: 'nowrap',
        }}>
          {label}
        </span>
      )}

      {!collapsed && badgeCount > 0 && (
        <span style={{
          marginLeft: 'auto',
          minWidth: 20,
          height: 20,
          padding: '0 6px',
          borderRadius: 999,
          background: A.amber,
          color: '#10141c',
          fontSize: 11,
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {badgeCount}
        </span>
      )}

      {collapsed && badgeCount > 0 && (
        <span style={{
          position: 'absolute',
          top: 7,
          right: 7,
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: A.amber,
        }} />
      )}
    </button>
  );
}

// ─── STABLE SIDEBAR COMPONENT (NEVER REMOUNTS ON PARENT SCROLL) ───────────────
function SidebarContent({
  collapsed = false,
  theme,
  mode,
  isActive,
  onNav,
  onOpenReminders,
  pendingRemindersCount,
  i18n,
  toggleColorMode,
  onOpenAdminSettings,
  onLogout,
  logoutLabel,
  pillLayoutId,
}) {
  const colors = T[theme];

  return (
    <div style={{
      width: collapsed ? 68 : 244,
      height: '100%',
      background: colors.sidebar,
      backdropFilter: 'blur(20px) saturate(140%)',
      WebkitBackdropFilter: 'blur(20px) saturate(140%)',
      display: 'flex',
      flexDirection: 'column',
      borderRight: `1px solid ${colors.sidebarBorder}`,
      transition: 'width 240ms cubic-bezier(0.22, 1, 0.36, 1)',
      overflow: 'hidden',
    }}>
      {/* ── Brand ── */}
      <div style={{
        height: 64,
        padding: collapsed ? '0' : '0 18px',
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        justifyContent: collapsed ? 'center' : 'flex-start',
        flexShrink: 0,
      }}>
        <div style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          overflow: 'hidden',
          flexShrink: 0,
          border: `1px solid ${colors.borderStrong}`,
          boxShadow: theme === 'dark' ? '0 2px 10px rgba(0,0,0,0.4)' : '0 2px 8px rgba(16,20,28,0.08)',
        }}>
          <img
            src={logo}
            alt="logo"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        {!collapsed && (
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontWeight: 800,
              fontSize: 16,
              color: colors.text,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
            }}>EduFlex</div>
            <div style={{
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.12em',
              color: colors.accent,
              textTransform: 'uppercase',
              marginTop: 2,
            }}>Institute OS</div>
          </div>
        )}
      </div>

      {/* ── Nav List ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '14px 12px',
      }}>
        {!collapsed && (
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: colors.muted,
            textTransform: 'uppercase',
            padding: '0 12px',
            marginBottom: 8,
          }}>Menu</div>
        )}

        {NAV_ITEMS.map((item) => (
          <SideNavItem
            key={item.path}
            item={item}
            active={isActive(item.path)}
            onClick={() => onNav(item.path)}
            theme={theme}
            collapsed={collapsed}
            pillLayoutId={pillLayoutId}
          />
        ))}

        <div style={{ height: 1, background: colors.border, margin: '12px 4px' }} />

        {!collapsed && (
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: colors.muted,
            textTransform: 'uppercase',
            padding: '0 12px',
            marginBottom: 8,
          }}>Manage</div>
        )}

        {SIDEBAR_EXTRA.map((item) => (
          <SideNavItem
            key={item.path}
            item={item}
            active={isActive(item.path)}
            onClick={() => onNav(item.path)}
            theme={theme}
            collapsed={collapsed}
            pillLayoutId={pillLayoutId}
          />
        ))}

        <div style={{ marginTop: 6 }}>
          <SideUtilButton
            icon={<BellIcon size={17} color={A.amber} />}
            label="Fee Reminders"
            onClick={onOpenReminders}
            theme={theme}
            collapsed={collapsed}
            badgeCount={pendingRemindersCount}
            tone="amber"
          />
        </div>

        <div style={{ height: 1, background: colors.border, margin: '12px 4px' }} />

        {!collapsed && (
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: colors.muted,
            textTransform: 'uppercase',
            padding: '0 12px',
            marginBottom: 8,
          }}>System</div>
        )}

        <SideUtilButton
          icon={<GlobeIcon size={17} color={colors.sub} />}
          label={i18n.language === 'si' ? 'සිංහල' : 'English'}
          onClick={() => i18n.changeLanguage(i18n.language === 'en' ? 'si' : 'en')}
          theme={theme}
          collapsed={collapsed}
        />

        <SideUtilButton
          icon={mode === 'dark' ? <SunIcon size={17} color={colors.sub} /> : <MoonIcon size={17} color={colors.sub} />}
          label={mode === 'dark' ? 'Light Mode' : 'Dark Mode'}
          onClick={toggleColorMode}
          theme={theme}
          collapsed={collapsed}
        />

        <SideUtilButton
          icon={<LockIcon size={17} color={colors.sub} />}
          label={i18n.language === 'si' ? 'ගිණුම් සැකසුම්' : 'Admin Credentials'}
          onClick={onOpenAdminSettings}
          theme={theme}
          collapsed={collapsed}
        />
      </div>

      {/* ── Footer / Logout ── */}
      <div style={{
        padding: '12px 12px 16px',
        borderTop: `1px solid ${colors.border}`,
        flexShrink: 0,
      }}>
        <SideUtilButton
          icon={<LogoutIcon size={17} color={A.rose} />}
          label={logoutLabel}
          onClick={onLogout}
          theme={theme}
          collapsed={collapsed}
          tone="danger"
        />

        {!collapsed && (
          <div style={{
            textAlign: 'center',
            marginTop: 10,
            fontSize: 10,
            fontWeight: 500,
            color: colors.muted,
            letterSpacing: '0.08em',
          }}>
            EDUFLEX v2.5
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BOTTOM NAV ITEM (EXACT CENTERED ICON INSIDE HIGHLIGHT PILL) ──────────────
function BottomNavItem({ item, active, onClick, theme }) {
  const colors = T[theme];
  const IconComp = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '6px 4px',
        position: 'relative',
      }}
    >
      {/* Fixed 44x34 centered highlight slot — icon sits dead center */}
      <span style={{
        position: 'relative',
        width: 44,
        height: 34,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {active && (
          <motion.div
            layoutId="activeTabBg"
            transition={springPill}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 11,
              background: colors.accentBg,
              boxShadow: colors.accentShadow,
              border: '1px solid rgba(255, 255, 255, 0.14)',
            }}
          />
        )}
        <span style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <IconComp size={18} color={active ? '#ffffff' : colors.muted} />
        </span>
      </span>

      <span style={{
        fontSize: 10,
        fontWeight: active ? 700 : 500,
        letterSpacing: '0.01em',
        color: active ? colors.accent : colors.muted,
        lineHeight: 1,
        transition: 'color 150ms ease',
      }}>
        {item.label}
      </span>
    </button>
  );
}

// ─── MAIN LAYOUT ──────────────────────────────────────────────────────────────
export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { toggleColorMode, mode } = React.useContext(ThemeContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [adminSettingsOpen, setAdminSettingsOpen] = useState(false);
  const [feeRemindersOpen, setFeeRemindersOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('syncing');
  const [pendingRemindersCount, setPendingRemindersCount] = useState(0);
  const theme = mode === 'dark' ? 'dark' : 'light';
  const colors = T[theme];

  const checkCloudSync = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      const currentMonth = new Date().getMonth();
      const res = await axios.get(`${API_BASE_URL}/api/fees/unpaid?month=${currentMonth}`, { timeout: 8000 });
      const list = res.data?.students || [];
      setPendingRemindersCount(list.length);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('offline');
    }
  }, []);

  useEffect(() => {
    checkCloudSync();
    const onOnline = () => checkCloudSync();
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [checkCloudSync]);

  // Passive scroll listener that only updates state on threshold crossing
  useEffect(() => {
    const el = document.querySelector('.main-scroll-area');
    if (!el) return;
    let last = el.scrollTop > 8;
    const onScroll = () => {
      const next = el.scrollTop > 8;
      if (next !== last) {
        last = next;
        setScrolled(next);
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const userInfo = (() => {
    try {
      const raw = sessionStorage.getItem('userInfo') || localStorage.getItem('userInfo');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const isActive = useCallback(
    (path) => (path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)),
    [location.pathname]
  );

  const handleNav = useCallback((path) => {
    navigate(path);
    setSidebarOpen(false);
  }, [navigate]);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('userInfo');
    localStorage.removeItem('userInfo');
    navigate('/login');
  }, [navigate]);

  const handleOpenReminders = useCallback(() => {
    setFeeRemindersOpen(true);
    setSidebarOpen(false);
  }, []);

  if (userInfo?.role === 'teacher') {
    if (location.pathname === '/exams' || location.pathname.startsWith('/exams')) {
      return <Navigate to="/teacher/exams" replace />;
    }
    return <Navigate to="/teacher-dashboard" replace />;
  }

  if (userInfo?.role === 'student') {
    return <Navigate to="/student-dashboard" replace />;
  }

  const pageTitle =
    [...NAV_ITEMS, ...SIDEBAR_EXTRA].find((i) => isActive(i.path))?.label || 'EduFlex';

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: 'transparent',
      fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
      color: colors.text,
      position: 'relative',
    }}>
      {/* ── DESKTOP SIDEBAR ── */}
      <div className="desktop-sidebar" style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        flexShrink: 0,
        display: 'none',
        zIndex: 40,
      }}>
        <SidebarContent
          collapsed={sidebarCollapsed}
          theme={theme}
          mode={mode}
          isActive={isActive}
          onNav={handleNav}
          onOpenReminders={handleOpenReminders}
          pendingRemindersCount={pendingRemindersCount}
          i18n={i18n}
          toggleColorMode={toggleColorMode}
          onOpenAdminSettings={() => setAdminSettingsOpen(true)}
          onLogout={handleLogout}
          logoutLabel={t('logout')}
          pillLayoutId="sidebarActivePillDesktop"
        />

        {/* Collapse Toggle */}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((p) => !p)}
          className="smooth-icon-btn"
          aria-label="Toggle sidebar"
          style={{
            position: 'absolute',
            top: 52,
            right: -12,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: theme === 'dark' ? '#181b23' : '#ffffff',
            border: `1px solid ${colors.borderStrong}`,
            boxShadow: theme === 'dark' ? '0 2px 8px rgba(0,0,0,0.45)' : '0 2px 6px rgba(16,20,28,0.1)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            outline: 'none',
            zIndex: 10,
            padding: 0,
            transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 140ms ease',
          }}
        >
          <svg
            width={12}
            height={12}
            viewBox="0 0 24 24"
            fill="none"
            stroke={colors.sub}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transform: sidebarCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      {/* ── MOBILE OVERLAY SIDEBAR ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: EASE_GLIDE }}
              onClick={() => setSidebarOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 200,
                background: theme === 'dark' ? 'rgba(5, 7, 12, 0.62)' : 'rgba(16, 20, 28, 0.34)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
              }}
            />
            <motion.div
              key="drawer"
              initial={{ x: -252 }}
              animate={{ x: 0 }}
              exit={{ x: -252 }}
              transition={{ duration: 0.24, ease: EASE_GLIDE }}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                zIndex: 201,
              }}
            >
              <SidebarContent
                collapsed={false}
                theme={theme}
                mode={mode}
                isActive={isActive}
                onNav={handleNav}
                onOpenReminders={handleOpenReminders}
                pendingRemindersCount={pendingRemindersCount}
                i18n={i18n}
                toggleColorMode={toggleColorMode}
                onOpenAdminSettings={() => { setAdminSettingsOpen(true); setSidebarOpen(false); }}
                onLogout={handleLogout}
                logoutLabel={t('logout')}
                pillLayoutId="sidebarActivePillMobile"
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── RIGHT SIDE (Header + Content) ── */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        minWidth: 0,
      }}>
        {/* ── TOP HEADER ── */}
        <header className="top-header" style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: colors.glass,
          backdropFilter: 'blur(18px) saturate(140%)',
          WebkitBackdropFilter: 'blur(18px) saturate(140%)',
          borderBottom: `1px solid ${scrolled ? colors.borderStrong : colors.border}`,
          padding: '0 22px',
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          transition: 'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}>
          {/* Left Actions & Breadcrumb */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
            <button
              type="button"
              className="smooth-icon-btn"
              onClick={() => navigate(-1)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                color: colors.sub,
                padding: 0,
              }}
              title="Go Back"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>

            <button
              type="button"
              className="mobile-menu-btn smooth-icon-btn"
              onClick={() => setSidebarOpen(true)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                color: colors.text,
                padding: 0,
              }}
            >
              <MenuIcon size={17} color={colors.text} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span className="header-brand-prefix" style={{
                fontSize: 12,
                fontWeight: 600,
                color: colors.muted,
              }}>
                EduFlex
              </span>
              <span className="header-brand-prefix" style={{ fontSize: 12, color: colors.muted, opacity: 0.5 }}>/</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={pageTitle}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.14, ease: EASE_GLIDE }}
                  style={{
                    fontWeight: 700,
                    fontSize: 15,
                    color: colors.text,
                    letterSpacing: '-0.02em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {pageTitle}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Right Controls (Equal Height 36px & Equal Gap 8px) */}
          <div className="header-right-controls" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              onClick={checkCloudSync}
              title={
                syncStatus === 'synced'
                  ? 'MongoDB Synced — tap to refresh'
                  : syncStatus === 'syncing'
                  ? 'Syncing with MongoDB...'
                  : 'Offline — tap to retry sync'
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                height: 34,
                padding: '0 12px',
                borderRadius: 999,
                cursor: 'pointer',
                fontSize: 11.5,
                fontWeight: 600,
                background:
                  syncStatus === 'synced'
                    ? 'rgba(34, 197, 139, 0.1)'
                    : syncStatus === 'syncing'
                    ? 'rgba(91, 141, 239, 0.1)'
                    : 'rgba(240, 165, 52, 0.12)',
                border:
                  syncStatus === 'synced'
                    ? '1px solid rgba(34, 197, 139, 0.24)'
                    : syncStatus === 'syncing'
                    ? '1px solid rgba(91, 141, 239, 0.24)'
                    : '1px solid rgba(240, 165, 52, 0.28)',
                color:
                  syncStatus === 'synced'
                    ? A.emerald
                    : syncStatus === 'syncing'
                    ? colors.accent
                    : A.amber,
                whiteSpace: 'nowrap',
              }}
              className="cloud-sync-pill"
            >
              <span style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background:
                  syncStatus === 'synced'
                    ? A.emerald
                    : syncStatus === 'syncing'
                    ? colors.accent
                    : A.amber,
                display: 'inline-block',
                animation: syncStatus === 'syncing' ? 'pulse 1s infinite ease-in-out' : 'none',
              }} />
              <span className="cloud-sync-label">
                {syncStatus === 'synced'
                  ? 'Synced'
                  : syncStatus === 'syncing'
                  ? 'Syncing…'
                  : 'Offline'}
              </span>
            </button>

            <button
              type="button"
              className="smooth-icon-btn"
              onClick={() => i18n.changeLanguage(i18n.language === 'en' ? 'si' : 'en')}
              title={`Switch to ${i18n.language === 'en' ? 'Sinhala' : 'English'}`}
              style={{
                height: 36,
                padding: '0 11px',
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                color: colors.text,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <GlobeIcon size={14} color={colors.accent} />
              <span>{i18n.language === 'si' ? 'සිං' : 'EN'}</span>
            </button>

            <button
              type="button"
              className="smooth-icon-btn"
              onClick={toggleColorMode}
              title={mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
                color: mode === 'dark' ? A.amber : colors.accent,
              }}
            >
              {mode === 'dark'
                ? <SunIcon size={16} color={A.amber} />
                : <MoonIcon size={16} color={colors.accent} />
              }
            </button>

            <button
              type="button"
              onClick={() => setAdminSettingsOpen(true)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                padding: 0,
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: colors.accentBg,
                boxShadow: colors.accentShadow,
                cursor: 'pointer',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 13,
                color: '#ffffff',
              }}
              title="Admin Profile & Credentials Settings"
            >
              A
            </button>
          </div>
        </header>

        {/* ── PAGE CONTENT ── */}
        <main
          className="main-scroll-area"
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '22px 22px 88px',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.1, ease: EASE_EXIT } }}
              transition={{ duration: 0.2, ease: EASE_GLIDE }}
              style={{ willChange: 'transform, opacity' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ── BOTTOM NAV (Mobile Only) ── */}
      <nav
        className="bottom-nav"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 150,
          background: colors.glass,
          backdropFilter: 'blur(20px) saturate(140%)',
          WebkitBackdropFilter: 'blur(20px) saturate(140%)',
          borderTop: `1px solid ${colors.borderStrong}`,
          display: 'flex',
          alignItems: 'center',
          padding: '4px 8px 8px',
        }}
      >
        {NAV_ITEMS.map((item) => (
          <BottomNavItem
            key={item.path}
            item={item}
            active={isActive(item.path)}
            onClick={() => handleNav(item.path)}
            theme={theme}
          />
        ))}
      </nav>

      {/* ── Responsive Rules ── */}
      <style>{`
        @media (min-width: 900px) {
          .desktop-sidebar { display: block !important; position: sticky !important; }
          .mobile-menu-btn { display: none !important; }
          .bottom-nav { display: none !important; }
        }
        @media (max-width: 899px) {
          .desktop-sidebar { display: none !important; }
          .top-header { padding: 0 14px !important; }
          .main-scroll-area { padding: 16px 14px calc(92px + env(safe-area-inset-bottom, 0px)) !important; }
          .bottom-nav { padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important; }
        }
        @media (max-width: 520px) {
          .top-header { padding: 0 10px !important; height: 58px !important; }
          .header-brand-prefix { display: none !important; }
          .header-right-controls { gap: 6px !important; }
          .main-scroll-area { padding: 14px 10px calc(88px + env(safe-area-inset-bottom, 0px)) !important; }
        }
      `}</style>

      <AdminSettingsDialog
        open={adminSettingsOpen}
        onClose={() => setAdminSettingsOpen(false)}
      />

      <FeeRemindersDialog
        open={feeRemindersOpen}
        onClose={() => { setFeeRemindersOpen(false); checkCloudSync(); }}
      />
    </div>
  );
}

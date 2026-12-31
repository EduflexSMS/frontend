// ─── EDUFLEX OBSIDIAN / FROSTED MICA GLASS THEME ────────────────────────────
// Refined neutral glass surfaces, crisp specular edges & exact-time motion.

export const getDesignTokens = (mode) => {
    const isDark = mode === 'dark';

    return {
        palette: {
            mode,
            ...(isDark
                ? {
                    primary: {
                        main: '#5b8def',
                        light: '#7fa7f5',
                        dark: '#3b6ce6',
                        contrastText: '#ffffff',
                    },
                    secondary: {
                        main: '#7c8cf8',
                        light: '#9ba7fb',
                        dark: '#5b6be6',
                        contrastText: '#ffffff',
                    },
                    background: {
                        default: '#090a0e',
                        paper: 'rgba(20, 23, 30, 0.84)',
                    },
                    text: {
                        primary: '#f2f4f8',
                        secondary: '#9aa3b2',
                    },
                    error: { main: '#f05d76' },
                    success: { main: '#22c58b' },
                    warning: { main: '#f0a534' },
                    info: { main: '#38bdf8' },
                    divider: 'rgba(255, 255, 255, 0.08)',
                }
                : {
                    primary: {
                        main: '#3b6ce6',
                        light: '#5b8def',
                        dark: '#2c55c4',
                        contrastText: '#ffffff',
                    },
                    secondary: {
                        main: '#5f6ee0',
                        light: '#7c8cf8',
                        dark: '#4755c9',
                        contrastText: '#ffffff',
                    },
                    background: {
                        default: '#f3f5f9',
                        paper: 'rgba(255, 255, 255, 0.88)',
                    },
                    text: {
                        primary: '#10141c',
                        secondary: '#4f596b',
                    },
                    error: { main: '#e14965' },
                    success: { main: '#16a374' },
                    warning: { main: '#d98c1f' },
                    info: { main: '#0284c7' },
                    divider: 'rgba(16, 20, 28, 0.08)',
                }),
        },
        typography: {
            fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            h1: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 800, letterSpacing: '-0.035em' },
            h2: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 800, letterSpacing: '-0.03em' },
            h3: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 700, letterSpacing: '-0.025em' },
            h4: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 700, letterSpacing: '-0.02em' },
            h5: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 700, letterSpacing: '-0.015em' },
            h6: { fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 700, letterSpacing: '-0.01em' },
            button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.005em' },
            body1: { lineHeight: 1.65, fontSize: '0.95rem' },
            body2: { lineHeight: 1.6, fontSize: '0.86rem' },
        },
        shape: {
            borderRadius: 14,
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        scrollbarColor: isDark ? 'rgba(255,255,255,0.16) transparent' : 'rgba(16,20,28,0.16) transparent',
                        '&::-webkit-scrollbar, & *::-webkit-scrollbar': {
                            backgroundColor: 'transparent',
                            width: '6px',
                            height: '6px',
                        },
                        '&::-webkit-scrollbar-thumb, & *::-webkit-scrollbar-thumb': {
                            borderRadius: 99,
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(16, 20, 28, 0.14)',
                        },
                        '&::-webkit-scrollbar-thumb:hover, & *::-webkit-scrollbar-thumb:hover': {
                            backgroundColor: isDark ? 'rgba(91, 141, 239, 0.45)' : 'rgba(59, 108, 230, 0.4)',
                        },
                        minHeight: '100vh',
                    },
                },
            },
            MuiButton: {
                defaultProps: {
                    disableElevation: true,
                },
                styleOverrides: {
                    root: {
                        borderRadius: '12px',
                        padding: '8px 18px',
                        fontWeight: 600,
                        letterSpacing: '-0.005em',
                        transition: 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
                        '&:hover': {
                            transform: 'translateY(-1px)',
                        },
                        '&:active': {
                            transform: 'scale(0.975)',
                            transition: 'transform 80ms cubic-bezier(0.2, 0, 0, 1)',
                        },
                    },
                    containedPrimary: {
                        background: isDark
                            ? 'linear-gradient(180deg, #6c99f2 0%, #4b7ce6 100%)'
                            : 'linear-gradient(180deg, #4b7ce6 0%, #3563d8 100%)',
                        color: '#fff',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.25)',
                        '&:hover': {
                            background: isDark
                                ? 'linear-gradient(180deg, #7aa4f5 0%, #5685ea 100%)'
                                : 'linear-gradient(180deg, #5685ea 0%, #3b6ce6 100%)',
                        },
                    },
                    containedSecondary: {
                        background: isDark
                            ? 'linear-gradient(180deg, #8b99fa 0%, #6d7cf0 100%)'
                            : 'linear-gradient(180deg, #6f7ef0 0%, #5564d8 100%)',
                        color: '#fff',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.16), inset 0 1px 0 0 rgba(255, 255, 255, 0.22)',
                    },
                    outlined: {
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(16, 20, 28, 0.12)',
                        background: isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(255, 255, 255, 0.72)',
                        '&:hover': {
                            borderColor: isDark ? 'rgba(91, 141, 239, 0.45)' : 'rgba(59, 108, 230, 0.4)',
                            background: isDark ? 'rgba(91, 141, 239, 0.1)' : 'rgba(59, 108, 230, 0.06)',
                        },
                    },
                },
            },
            MuiCard: {
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                        backgroundColor: isDark ? 'rgba(22, 25, 34, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.075)' : '1px solid rgba(16, 20, 28, 0.08)',
                        borderRadius: '16px',
                        boxShadow: isDark
                            ? '0 1px 2px rgba(0, 0, 0, 0.25), 0 12px 30px -12px rgba(0, 0, 0, 0.5), inset 0 1px 0 0 rgba(255, 255, 255, 0.07)'
                            : '0 1px 2px rgba(16, 20, 28, 0.04), 0 8px 22px -8px rgba(16, 20, 28, 0.06), inset 0 1px 0 0 rgba(255, 255, 255, 0.92)',
                        transition: 'border-color 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                        '&:hover': {
                            borderColor: isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(16, 20, 28, 0.13)',
                        },
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                        backgroundColor: isDark ? 'rgba(20, 23, 30, 0.86)' : 'rgba(255, 255, 255, 0.9)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.075)' : '1px solid rgba(16, 20, 28, 0.08)',
                        borderRadius: '16px',
                    },
                },
            },
            MuiTableRow: {
                styleOverrides: {
                    root: {
                        transition: 'background-color 120ms cubic-bezier(0.2, 0, 0, 1)',
                        '&:hover': {
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(16, 20, 28, 0.03)',
                        },
                    },
                },
            },
            MuiTableCell: {
                styleOverrides: {
                    root: {
                        borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(16, 20, 28, 0.06)',
                        padding: '13px 16px',
                    },
                    head: {
                        fontWeight: 700,
                        color: isDark ? '#9aa3b2' : '#4f596b',
                        background: isDark ? 'rgba(14, 16, 22, 0.92)' : 'rgba(243, 245, 249, 0.94)',
                        fontSize: '0.7rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                    },
                },
            },
            MuiDialog: {
                styleOverrides: {
                    container: {
                        '@media (max-width: 600px)': {
                            alignItems: 'center',
                        },
                    },
                    paper: {
                        backgroundColor: isDark ? 'rgba(18, 21, 28, 0.94)' : 'rgba(255, 255, 255, 0.97)',
                        backdropFilter: 'blur(24px) saturate(140%)',
                        WebkitBackdropFilter: 'blur(24px) saturate(140%)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(16, 20, 28, 0.1)',
                        borderRadius: '20px',
                        boxShadow: isDark
                            ? '0 28px 64px -16px rgba(0, 0, 0, 0.72), inset 0 1px 0 0 rgba(255, 255, 255, 0.1)'
                            : '0 24px 56px -14px rgba(16, 20, 28, 0.18), inset 0 1px 0 0 #ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: 'calc(100dvh - 32px)',
                        '@media (max-width: 600px)': {
                            margin: '10px',
                            width: 'calc(100% - 20px)',
                            maxWidth: 'calc(100% - 20px)',
                            maxHeight: 'calc(100dvh - 20px)',
                            borderRadius: '20px',
                        },
                    },
                    paperFullScreen: {
                        '@media (max-width: 600px)': {
                            margin: 0,
                            width: '100%',
                            maxWidth: '100%',
                            height: '100dvh',
                            maxHeight: '100dvh',
                            borderRadius: 0,
                            border: 'none',
                        },
                    },
                },
            },
            MuiDialogContent: {
                styleOverrides: {
                    root: {
                        WebkitOverflowScrolling: 'touch',
                        minHeight: 0,
                    },
                },
            },
            MuiDialogActions: {
                styleOverrides: {
                    root: {
                        flexShrink: 0,
                        flexWrap: 'wrap',
                        gap: '8px',
                        '@media (max-width: 600px)': {
                            padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
                        },
                    },
                },
            },
            MuiBackdrop: {
                styleOverrides: {
                    root: {
                        backgroundColor: isDark ? 'rgba(5, 7, 12, 0.66)' : 'rgba(16, 20, 28, 0.36)',
                        backdropFilter: 'blur(6px)',
                        WebkitBackdropFilter: 'blur(6px)',
                        transition: 'opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                    },
                },
            },
            MuiTextField: {
                styleOverrides: {
                    root: {
                        '& .MuiOutlinedInput-root': {
                            borderRadius: '12px',
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(16, 20, 28, 0.032)',
                            transition: 'background-color 140ms ease, box-shadow 140ms ease',
                            '& fieldset': {
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(16, 20, 28, 0.1)',
                            },
                            '&:hover fieldset': {
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(16, 20, 28, 0.18)',
                            },
                            '&.Mui-focused': {
                                backgroundColor: isDark ? 'rgba(22, 25, 34, 0.92)' : '#ffffff',
                                boxShadow: isDark
                                    ? '0 0 0 3px rgba(91, 141, 239, 0.2)'
                                    : '0 0 0 3px rgba(59, 108, 230, 0.14)',
                            },
                            '&.Mui-focused fieldset': {
                                borderColor: isDark ? '#5b8def' : '#3b6ce6',
                                borderWidth: '1.5px',
                            },
                        },
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        borderRadius: '10px',
                        fontWeight: 600,
                        transition: 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1), background-color 140ms ease',
                        '&:hover': {
                            transform: 'translateY(-1px)',
                        },
                    },
                },
            },
            MuiMenu: {
                styleOverrides: {
                    paper: {
                        backgroundColor: isDark ? 'rgba(20, 23, 30, 0.94)' : 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(20px) saturate(140%)',
                        WebkitBackdropFilter: 'blur(20px) saturate(140%)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(16, 20, 28, 0.09)',
                        borderRadius: '14px',
                        boxShadow: isDark
                            ? '0 18px 42px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)'
                            : '0 14px 32px -10px rgba(16, 20, 28, 0.16), inset 0 1px 0 0 #ffffff',
                    },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        backgroundColor: isDark ? 'rgba(26, 30, 40, 0.94)' : 'rgba(16, 20, 28, 0.92)',
                        backdropFilter: 'blur(12px)',
                        borderRadius: '9px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                    },
                },
            },
        },
    };
};

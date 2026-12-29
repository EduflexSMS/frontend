import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { motion } from 'framer-motion';

const AnalyticsChart = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const accent = isDark ? '#5b8def' : '#3b6ce6';
    const emerald = isDark ? '#22c58b' : '#16a374';

    const data = [10, 25, 18, 40, 35, 60, 55, 90];
    const maxVal = 100;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 100 - (val / maxVal) * 100;
        return `${x},${y}`;
    }).join(' ');

    const polylinePoints = `0,100 ${points} 100,100`;

    return (
        <Box sx={{
            position: 'relative',
            height: 204,
            width: '100%',
            overflow: 'hidden',
            borderRadius: '16px',
            backgroundColor: isDark ? 'rgba(22, 25, 34, 0.78)' : 'rgba(255, 255, 255, 0.88)',
            border: '1px solid',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.075)' : 'rgba(16, 20, 28, 0.08)',
            boxShadow: isDark
                ? '0 1px 2px rgba(0, 0, 0, 0.25), inset 0 1px 0 0 rgba(255, 255, 255, 0.07)'
                : '0 1px 2px rgba(16, 20, 28, 0.04), inset 0 1px 0 0 rgba(255, 255, 255, 0.92)',
            p: 2.5,
            display: 'flex',
            flexDirection: 'column',
        }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, zIndex: 1 }}>
                <Box>
                    <Typography variant="h6" fontWeight={700} sx={{ letterSpacing: '-0.02em', fontSize: '1rem' }}>
                        Growth Projection
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                        Next 30 days forecast
                    </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="h5" fontWeight={800} sx={{ color: emerald, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
                        +24%
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, letterSpacing: '0.06em', fontSize: '0.68rem' }}>
                        98% CONFIDENCE
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ flexGrow: 1, position: 'relative' }}>
                <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        overflow: 'visible',
                    }}
                >
                    <defs>
                        <linearGradient id="smoothChartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.28' : '0.2'} />
                            <stop offset="100%" stopColor={accent} stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    <motion.polygon
                        points={polylinePoints}
                        fill="url(#smoothChartGradient)"
                        initial={{ opacity: 0, scaleY: 0 }}
                        animate={{ opacity: 1, scaleY: 1 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: 'bottom' }}
                    />

                    <motion.polyline
                        points={points}
                        fill="none"
                        stroke={accent}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />

                    {data.map((val, i) => {
                        const x = (i / (data.length - 1)) * 100;
                        const y = 100 - (val / maxVal) * 100;
                        return (
                            <motion.circle
                                key={i}
                                cx={x}
                                cy={y}
                                r="1.4"
                                fill={isDark ? '#f2f4f8' : accent}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.18, delay: 0.25 + (i * 0.04) }}
                            />
                        );
                    })}
                </svg>
            </Box>
        </Box>
    );
};

export default AnalyticsChart;

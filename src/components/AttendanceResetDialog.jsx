import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  Alert,
  Chip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import axios from 'axios';
import API_BASE_URL from '../config';

const MONTHS = [
  { idx: 0, short: 'Jan', full: 'January' },
  { idx: 1, short: 'Feb', full: 'February' },
  { idx: 2, short: 'Mar', full: 'March' },
  { idx: 3, short: 'Apr', full: 'April' },
  { idx: 4, short: 'May', full: 'May' },
  { idx: 5, short: 'Jun', full: 'June' },
  { idx: 6, short: 'Jul', full: 'July' },
  { idx: 7, short: 'Aug', full: 'August' },
  { idx: 8, short: 'Sep', full: 'September' },
  { idx: 9, short: 'Oct', full: 'October' },
  { idx: 10, short: 'Nov', full: 'November' },
  { idx: 11, short: 'Dec', full: 'December' }
];

export default function AttendanceResetDialog({ open, onClose, onResetComplete }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDark = theme.palette.mode === 'dark';

  const now = new Date();
  const defaultYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();

  const [selectedMonths, setSelectedMonths] = useState([0]);
  const [grade, setGrade] = useState('all');
  const [subject, setSubject] = useState('all');
  const [targetYear, setTargetYear] = useState(defaultYear);

  const [clearAttendance, setClearAttendance] = useState(true);
  const [clearMonthlyFees, setClearMonthlyFees] = useState(false);
  const [clearDailyFees, setClearDailyFees] = useState(false);
  const [clearTutes, setClearTutes] = useState(false);

  const [gradesList, setGradesList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [confirmStep, setConfirmStep] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [resultMsg, setResultMsg] = useState('');

  // Load grades & subjects when opened
  useEffect(() => {
    if (!open) return;
    setError('');
    setResultMsg('');
    setConfirmStep(false);

    Promise.all([
      axios.get(`${API_BASE_URL}/api/students/grades`).catch(() => ({ data: [] })),
      axios.get(`${API_BASE_URL}/api/subjects`).catch(() => ({ data: [] }))
    ]).then(([gRes, sRes]) => {
      setGradesList(Array.isArray(gRes.data) ? gRes.data : []);
      setSubjectsList(Array.isArray(sRes.data) ? sRes.data : []);
    });
  }, [open]);

  // Fetch live preview whenever filters or selectedMonths change
  const fetchPreview = useCallback(async () => {
    if (!open) return;
    if (selectedMonths.length === 0) {
      setPreview({
        studentCount: 0,
        matchingEnrollments: 0,
        markedAttendanceSlots: 0,
        paidMonthlyCount: 0,
        paidDailySlots: 0,
        issuedTutesCount: 0,
        sessionCount: 0
      });
      return;
    }

    setPreviewLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/attendance/reset-preview`, {
        params: {
          months: selectedMonths.join(','),
          grade,
          subject
        }
      });
      setPreview(res.data);
    } catch (err) {
      console.error('Failed to preview attendance reset:', err);
    } finally {
      setPreviewLoading(false);
    }
  }, [open, selectedMonths, grade, subject]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const toggleMonth = (mIdx) => {
    setConfirmStep(false);
    setResultMsg('');
    setError('');
    setSelectedMonths(prev =>
      prev.includes(mIdx)
        ? prev.filter(m => m !== mIdx)
        : [...prev, mIdx].sort((a, b) => a - b)
    );
  };

  const handleExecuteReset = async () => {
    if (selectedMonths.length === 0) {
      setError('Please select at least one month.');
      return;
    }
    if (!clearAttendance && !clearMonthlyFees && !clearDailyFees && !clearTutes) {
      setError('Please select at least one field to clear (e.g. Attendance Marks).');
      return;
    }

    setResetting(true);
    setError('');
    setResultMsg('');
    try {
      const res = await axios.post(`${API_BASE_URL}/api/attendance/reset`, {
        months: selectedMonths,
        grade,
        subject,
        targetYear,
        clearAttendance,
        clearMonthlyFees,
        clearDailyFees,
        clearTutes
      });

      const d = res.data || {};
      setResultMsg(
        `${d.message || 'Reset complete!'} Updated ${d.studentsUpdated || 0} student(s) (${d.enrollmentsReset || 0} enrollment(s)) and cleared ${d.sessionsCleared || 0} class session(s).`
      );
      setConfirmStep(false);
      fetchPreview();
      if (onResetComplete) onResetComplete(d);
    } catch (err) {
      console.error('Reset attendance failed:', err);
      setError(err.response?.data?.message || 'Failed to reset attendance.');
    } finally {
      setResetting(false);
    }
  };

  const yearOptions = Array.from(new Set([now.getFullYear(), now.getFullYear() + 1, now.getFullYear() + 2]));

  return (
    <Dialog
      open={open}
      onClose={resetting ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : '22px',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: isMobile ? '100dvh' : '90vh',
          bgcolor: isDark ? 'rgba(20, 23, 30, 0.97)' : '#ffffff',
          color: isDark ? '#f8fafc' : '#0f172a',
          border: isMobile ? 'none' : (isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(16, 20, 28, 0.1)'),
          backdropFilter: 'blur(20px)',
          boxShadow: isDark ? '0 25px 60px -12px rgba(0, 0, 0, 0.75)' : '0 25px 50px -12px rgba(16, 20, 28, 0.16)'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1.5,
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: '13px',
              bgcolor: 'rgba(6, 182, 212, 0.15)',
              border: '1.5px solid rgba(6, 182, 212, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem'
            }}
          >
            🔄
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.12rem', lineHeight: 1.2 }}>
              Reset Attendance (Month-by-Month)
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', display: 'block' }}>
              Clear previous year marks cleanly for {targetYear} (e.g. start fresh from January)
            </Typography>
          </Box>
        </Box>

        <IconButton
          onClick={onClose}
          disabled={resetting}
          size="small"
          sx={{
            color: isDark ? '#94a3b8' : '#64748b',
            borderRadius: '10px',
            border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)'
          }}
        >
          ✕
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2.5, pb: 2, display: 'flex', flexDirection: 'column', gap: 2.2 }}>
        {error && <Alert severity="error" sx={{ borderRadius: 2.5 }}>{error}</Alert>}
        {resultMsg && <Alert severity="success" sx={{ borderRadius: 2.5 }}>{resultMsg}</Alert>}

        {/* ── Target Year & Filters ── */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 1.5 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Target Year</InputLabel>
            <Select
              value={targetYear}
              label="Target Year"
              onChange={(e) => { setTargetYear(Number(e.target.value)); setConfirmStep(false); }}
            >
              {yearOptions.map(y => (
                <MenuItem key={y} value={y}>{y}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Grade</InputLabel>
            <Select
              value={grade}
              label="Grade"
              onChange={(e) => { setGrade(e.target.value); setConfirmStep(false); }}
            >
              <MenuItem value="all">All Grades</MenuItem>
              {gradesList.map(g => (
                <MenuItem key={g} value={g}>{g}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Subject</InputLabel>
            <Select
              value={subject}
              label="Subject"
              onChange={(e) => { setSubject(e.target.value); setConfirmStep(false); }}
            >
              <MenuItem value="all">All Subjects</MenuItem>
              {subjectsList.map(s => (
                <MenuItem key={s._id} value={s.name}>{s.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* ── Month-by-Month Selection ── */}
        <Box sx={{
          p: 1.8,
          borderRadius: '16px',
          bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(16, 20, 28, 0.03)',
          border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)'
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', color: isDark ? '#cbd5e1' : '#334155' }}>
              Select Months to Reset ({selectedMonths.length}/12)
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.7, flexWrap: 'wrap' }}>
              <Chip
                label="All 12"
                size="small"
                clickable
                onClick={() => { setSelectedMonths(MONTHS.map(m => m.idx)); setConfirmStep(false); }}
                color={selectedMonths.length === 12 ? 'primary' : 'default'}
                sx={{ fontWeight: 700, fontSize: '0.7rem' }}
              />
              <Chip
                label="Jan–Jun"
                size="small"
                clickable
                onClick={() => { setSelectedMonths([0, 1, 2, 3, 4, 5]); setConfirmStep(false); }}
                sx={{ fontWeight: 700, fontSize: '0.7rem' }}
              />
              <Chip
                label="Jul–Dec"
                size="small"
                clickable
                onClick={() => { setSelectedMonths([6, 7, 8, 9, 10, 11]); setConfirmStep(false); }}
                sx={{ fontWeight: 700, fontSize: '0.7rem' }}
              />
              <Chip
                label="Clear"
                size="small"
                clickable
                variant="outlined"
                onClick={() => { setSelectedMonths([]); setConfirmStep(false); }}
                sx={{ fontWeight: 700, fontSize: '0.7rem' }}
              />
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 1 }}>
            {MONTHS.map(m => {
              const isSelected = selectedMonths.includes(m.idx);
              return (
                <Button
                  key={m.idx}
                  type="button"
                  size="small"
                  variant={isSelected ? 'contained' : 'outlined'}
                  onClick={() => toggleMonth(m.idx)}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    py: 0.9,
                    bgcolor: isSelected ? '#5b8def' : 'transparent',
                    borderColor: isSelected ? '#5b8def' : (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(16, 20, 28, 0.15)'),
                    color: isSelected ? '#fff' : (isDark ? '#cbd5e1' : '#334155'),
                    '&:hover': {
                      bgcolor: isSelected ? '#3b6ce6' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16, 20, 28, 0.05)')
                    }
                  }}
                >
                  {isSelected ? `✓ ${m.short}` : m.short}
                </Button>
              );
            })}
          </Box>
        </Box>

        {/* ── Reset Options ── */}
        <Box sx={{
          p: 1.8,
          borderRadius: '16px',
          bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(16, 20, 28, 0.03)',
          border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: 0.4
        }}>
          <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', color: isDark ? '#cbd5e1' : '#334155', mb: 0.5 }}>
            What to Clear for Selected Month(s)
          </Typography>
          <FormControlLabel
            control={<Checkbox checked={clearAttendance} onChange={(e) => { setClearAttendance(e.target.checked); setConfirmStep(false); }} size="small" />}
            label={<Typography variant="body2" fontWeight={700}>Attendance marks (reset to pending & clear QR sessions for {targetYear})</Typography>}
          />
          <FormControlLabel
            control={<Checkbox checked={clearMonthlyFees} onChange={(e) => { setClearMonthlyFees(e.target.checked); setConfirmStep(false); }} size="small" color="warning" />}
            label={<Typography variant="body2" color="text.secondary">Also clear monthly fee paid flags</Typography>}
          />
          <FormControlLabel
            control={<Checkbox checked={clearDailyFees} onChange={(e) => { setClearDailyFees(e.target.checked); setConfirmStep(false); }} size="small" color="warning" />}
            label={<Typography variant="body2" color="text.secondary">Also clear daily fee paid marks</Typography>}
          />
          <FormControlLabel
            control={<Checkbox checked={clearTutes} onChange={(e) => { setClearTutes(e.target.checked); setConfirmStep(false); }} size="small" color="warning" />}
            label={<Typography variant="body2" color="text.secondary">Also clear monthly tutes issued flags</Typography>}
          />
        </Box>

        {/* ── Live Impact Preview ── */}
        <Box sx={{
          p: 1.8,
          borderRadius: '16px',
          bgcolor: 'rgba(6, 182, 212, 0.08)',
          border: '1px solid rgba(6, 182, 212, 0.25)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: '#38bdf8' }}>
              Live Impact Preview
            </Typography>
            {previewLoading && <CircularProgress size={14} sx={{ color: '#38bdf8' }} />}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }, gap: 1 }}>
            <Box sx={{ p: 1, borderRadius: '10px', bgcolor: isDark ? 'rgba(20, 23, 30, 0.55)' : '#fff', textAlign: 'center' }}>
              <Typography variant="h6" fontWeight={800}>{preview?.studentCount ?? 0}</Typography>
              <Typography variant="caption" color="text.secondary">Students</Typography>
            </Box>
            <Box sx={{ p: 1, borderRadius: '10px', bgcolor: isDark ? 'rgba(20, 23, 30, 0.55)' : '#fff', textAlign: 'center' }}>
              <Typography variant="h6" fontWeight={800}>{preview?.matchingEnrollments ?? 0}</Typography>
              <Typography variant="caption" color="text.secondary">Enrollments</Typography>
            </Box>
            <Box sx={{ p: 1, borderRadius: '10px', bgcolor: isDark ? 'rgba(20, 23, 30, 0.55)' : '#fff', textAlign: 'center' }}>
              <Typography variant="h6" fontWeight={800} sx={{ color: '#f0a534' }}>{preview?.markedAttendanceSlots ?? 0}</Typography>
              <Typography variant="caption" color="text.secondary">Att. Marks</Typography>
            </Box>
            <Box sx={{ p: 1, borderRadius: '10px', bgcolor: isDark ? 'rgba(20, 23, 30, 0.55)' : '#fff', textAlign: 'center' }}>
              <Typography variant="h6" fontWeight={800} sx={{ color: '#5b8def' }}>{preview?.sessionCount ?? 0}</Typography>
              <Typography variant="caption" color="text.secondary">QR Sessions</Typography>
            </Box>
          </Box>

          {(clearMonthlyFees || clearDailyFees || clearTutes) && preview && (
            <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#f0a534', fontWeight: 700 }}>
              ⚠️ Fee/tute records affected: {preview.paidMonthlyCount || 0} monthly fees, {preview.paidDailySlots || 0} daily fee slots, {preview.issuedTutesCount || 0} issued monthly tutes.
            </Typography>
          )}
        </Box>

        {confirmStep && (
          <Alert severity="warning" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
            Confirm reset for <strong>{selectedMonths.map(idx => MONTHS[idx]?.short).join(', ')}</strong> ({targetYear}) across{' '}
            <strong>{preview?.studentCount ?? 0} student(s)</strong>? This cannot be undone.
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onClose} disabled={resetting} sx={{ color: 'text.secondary', textTransform: 'none', fontWeight: 600 }}>
          Close
        </Button>

        <Box sx={{ display: 'flex', gap: 1 }}>
          {confirmStep ? (
            <>
              <Button
                variant="outlined"
                onClick={() => setConfirmStep(false)}
                disabled={resetting}
                sx={{ textTransform: 'none', borderRadius: 2 }}
              >
                Back
              </Button>
              <Button
                variant="contained"
                color="error"
                onClick={handleExecuteReset}
                disabled={resetting}
                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2, px: 2.5 }}
              >
                {resetting ? 'Resetting...' : 'Yes, Reset Selected Months'}
              </Button>
            </>
          ) : (
            <Button
              variant="contained"
              onClick={() => setConfirmStep(true)}
              disabled={resetting || selectedMonths.length === 0 || (!clearAttendance && !clearMonthlyFees && !clearDailyFees && !clearTutes)}
              sx={{
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: 2,
                px: 2.5,
                background: 'linear-gradient(135deg, #38bdf8 0%, #3b82f6 100%)',
                boxShadow: '0 4px 14px rgba(6, 182, 212, 0.35)'
              }}
            >
              Reset Selected Months ({selectedMonths.length})
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}

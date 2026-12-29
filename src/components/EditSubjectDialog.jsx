import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  CircularProgress,
  Tooltip,
  Checkbox,
  FormControlLabel,
  OutlinedInput,
  useTheme
} from '@mui/material';
import axios from 'axios';
import API_BASE_URL from '../config';

const COLOR_PRESETS = [
  { color: '#5b8def', label: 'Indigo' },
  { color: '#22d3ee', label: 'Cyan' },
  { color: '#22c58b', label: 'Emerald' },
  { color: '#f0a534', label: 'Amber' },
  { color: '#f05d76', label: 'Rose' },
  { color: '#ec4899', label: 'Pink' },
  { color: '#7c8cf8', label: 'Purple' },
  { color: '#3b82f6', label: 'Blue' },
  { color: '#14b8a6', label: 'Teal' },
  { color: '#fb923c', label: 'Orange' }
];

const ALL_GRADES = [
  'Grade 03', 'Grade 04', 'Grade 05', 'Grade 06',
  'Grade 07', 'Grade 08', 'Grade 09', 'Grade 10',
  'Grade 11', 'Rapid Revision'
];

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const getTeacherSubjectsList = (t) => {
  const raw = [];
  if (Array.isArray(t?.assignedSubjects)) raw.push(...t.assignedSubjects);
  if (t?.assignedSubject) raw.push(t.assignedSubject);
  return Array.from(new Set(raw.map(s => (typeof s === 'string' ? s.trim() : '')).filter(Boolean)));
};

export default function EditSubjectDialog({
  open,
  onClose,
  subject, // null if creating a new subject
  defaultGrade,
  onSaved,
  onDeleted
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isEditing = Boolean(subject && subject.name);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    fee: 0,
    tuteFee: 400,
    feeType: 'monthly',
    classDaysCount: 5,
    color: '#5b8def',
    teacherNames: []
  });

  // Array of { grade: string, day: string }
  const [selectedGrades, setSelectedGrades] = useState([]);
  const [gradesList, setGradesList] = useState(ALL_GRADES);
  const [teachers, setTeachers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingFromGrade, setRemovingFromGrade] = useState(false);
  const [confirmRemoveGrade, setConfirmRemoveGrade] = useState(false);
  const [unenrollOnRemove, setUnenrollOnRemove] = useState(false);
  const [error, setError] = useState(null);

  // Initialize form when opened or subject changes
  useEffect(() => {
    if (open) {
      setError(null);
      setConfirmRemoveGrade(false);
      setUnenrollOnRemove(false);
      fetchTeachers();
      fetchGradesList();

      if (subject) {
        setFormData({
          name: subject.name || '',
          description: subject.description || '',
          fee: subject.fee !== undefined ? subject.fee : 0,
          tuteFee: subject.tuteFee !== undefined ? subject.tuteFee : 400,
          feeType: subject.feeType || 'monthly',
          classDaysCount: subject.classDaysCount || 5,
          color: subject.color || '#5b8def',
          teacherNames: []
        });

        // Initialize grade schedules
        if (subject.gradeSchedules && subject.gradeSchedules.length > 0) {
          setSelectedGrades(
            subject.gradeSchedules.map(s => ({
              grade: s.grade,
              day: s.day || 'Monday'
            }))
          );
        } else if (defaultGrade) {
          setSelectedGrades([{ grade: defaultGrade, day: 'Monday' }]);
        } else {
          setSelectedGrades([]);
        }
      } else {
        // Create mode
        setFormData({
          name: '',
          description: '',
          fee: 0,
          tuteFee: 400,
          feeType: 'monthly',
          classDaysCount: 5,
          color: '#5b8def',
          teacherNames: []
        });
        setSelectedGrades(defaultGrade ? [{ grade: defaultGrade, day: 'Monday' }] : []);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subject, defaultGrade]);

  // Fetch teachers and preselect if assigned
  const fetchTeachers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/teachers`);
      const teacherList = res.data || [];
      setTeachers(teacherList);

      if (subject && subject.name) {
        const assignedNames = teacherList
          .filter(t => getTeacherSubjectsList(t).some(s => s.toLowerCase() === subject.name.toLowerCase()))
          .map(t => t.username);
        setFormData(prev => ({ ...prev, teacherNames: assignedNames }));
      }
    } catch (err) {
      console.error('Error fetching teachers:', err);
    }
  };

  const fetchGradesList = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/students/grades`);
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        setGradesList(res.data);
      }
    } catch (err) {
      console.error('Error fetching grades in EditSubjectDialog:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: (name === 'fee' || name === 'tuteFee' || name === 'classDaysCount') ? Number(value) : value
    }));
  };

  const handleToggleGrade = (grade) => {
    setSelectedGrades(prev => {
      const exists = prev.find(g => g.grade === grade);
      if (exists) {
        return prev.filter(g => g.grade !== grade);
      } else {
        return [...prev, { grade, day: 'Monday' }];
      }
    });
  };

  const handleGradeDayChange = (grade, newDay) => {
    setSelectedGrades(prev =>
      prev.map(g => (g.grade === grade ? { ...g, day: newDay } : g))
    );
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!formData.name.trim()) {
      setError('Subject name is required');
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      name: formData.name.trim(),
      description: formData.description,
      fee: Number(formData.fee) || 0,
      tuteFee: formData.tuteFee !== '' && formData.tuteFee !== undefined ? Number(formData.tuteFee) : 400,
      feeType: formData.feeType,
      classDaysCount: Number(formData.classDaysCount) || 5,
      color: formData.color,
      teacherNames: formData.teacherNames || [],
      gradeSchedules: selectedGrades
    };

    try {
      if (isEditing) {
        await axios.put(
          `${API_BASE_URL}/api/subjects/${encodeURIComponent(subject.name)}`,
          payload
        );
      } else {
        await axios.post(`${API_BASE_URL}/api/subjects`, payload);
      }

      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving subject:', err);
      setError(err.response?.data?.message || 'Failed to save subject. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFromGrade = async () => {
    if (!subject || !subject.name || !defaultGrade) return;
    setRemovingFromGrade(true);
    setError(null);
    try {
      await axios.post(
        `${API_BASE_URL}/api/subjects/${encodeURIComponent(subject.name)}/remove-grade`,
        { grade: defaultGrade, unenrollStudents: unenrollOnRemove }
      );
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error('Error removing subject from grade:', err);
      setError(err.response?.data?.message || 'Failed to remove subject from grade.');
    } finally {
      setRemovingFromGrade(false);
    }
  };

  const handleDelete = async () => {
    if (!subject || !subject.name) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${subject.name}" across ALL grades?\n\nThis will remove student enrollments for this subject. Teacher accounts and their other subjects will be preserved.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setError(null);

    try {
      await axios.delete(`${API_BASE_URL}/api/subjects/${encodeURIComponent(subject.name)}`);
      if (onDeleted) onDeleted(subject.name);
      onClose();
    } catch (err) {
      console.error('Error deleting subject:', err);
      setError(err.response?.data?.message || 'Failed to delete subject.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={!saving && !deleting ? onClose : undefined}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '20px',
          bgcolor: isDark ? 'rgba(20, 23, 30, 0.96)' : '#ffffff',
          color: isDark ? '#f8fafc' : '#0f172a',
          border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(16, 20, 28, 0.1)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.7)' : '0 25px 50px -12px rgba(16, 20, 28, 0.15)'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1,
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '12px',
              bgcolor: formData.color ? `${formData.color}22` : 'rgba(91, 141, 239,0.15)',
              border: `1.5px solid ${formData.color || '#5b8def'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.2rem',
              color: formData.color || '#5b8def'
            }}
          >
            📚
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: '1.15rem', color: 'inherit' }}>
              {isEditing ? 'Edit Subject' : 'Add New Subject'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text3, #94a3b8)', display: 'block' }}>
              {isEditing ? `Configure "${subject.name}" details and grades` : 'Create a new subject record'}
            </Typography>
          </Box>
        </Box>

        <IconButton
          onClick={onClose}
          disabled={saving || deleting}
          size="small"
          sx={{
            color: isDark ? '#94a3b8' : '#64748b',
            borderRadius: '10px',
            border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)',
            '&:hover': {
              color: isDark ? '#ffffff' : '#0f172a',
              bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16, 20, 28, 0.06)'
            }
          }}
        >
          ✕
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2.5, pb: 2, display: 'flex', flexDirection: 'column', gap: 2.2 }}>
        {error && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'rgba(244, 63, 94, 0.15)',
              border: '1px solid rgba(244, 63, 94, 0.4)',
              color: '#f05d76',
              fontSize: '0.85rem',
              fontWeight: 600
            }}
          >
            ⚠️ {error}
          </Box>
        )}

        {/* ── Subject Name ── */}
        <TextField
          label="Subject Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          fullWidth
          required
          size="small"
          placeholder="e.g. Mathematics, Science, English"
          sx={{
            '& .MuiInputBase-root': { color: 'inherit' },
            '& .MuiInputLabel-root': { color: 'var(--text2, #94a3b8)' },
            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--accent, #5b8def)' }
          }}
        />

        {/* ── Fee, Tute Fee & Class Days ── */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr 1fr' }, gap: 1.5 }}>
          <TextField
            label="Fee Amount (LKR)"
            name="fee"
            type="number"
            value={formData.fee}
            onChange={handleChange}
            size="small"
            InputProps={{ inputProps: { min: 0 } }}
            sx={{
              '& .MuiInputBase-root': { color: 'inherit' },
              '& .MuiInputLabel-root': { color: 'var(--text2, #94a3b8)' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' }
            }}
          />

          <TextField
            label="Default Tute Fee (LKR)"
            name="tuteFee"
            type="number"
            value={formData.tuteFee}
            onChange={handleChange}
            size="small"
            InputProps={{ inputProps: { min: 0 } }}
            sx={{
              '& .MuiInputBase-root': { color: 'inherit' },
              '& .MuiInputLabel-root': { color: 'var(--text2, #94a3b8)' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' }
            }}
          />

          <FormControl size="small">
            <InputLabel sx={{ color: 'var(--text2, #94a3b8)' }}>Fee Type</InputLabel>
            <Select
              name="feeType"
              value={formData.feeType}
              label="Fee Type"
              onChange={handleChange}
              sx={{
                color: 'inherit',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' }
              }}
            >
              <MenuItem value="monthly">Monthly</MenuItem>
              <MenuItem value="daily">Per Day</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Monthly Sessions"
            name="classDaysCount"
            type="number"
            value={formData.classDaysCount}
            onChange={handleChange}
            size="small"
            placeholder="e.g. 4 or 5"
            InputProps={{ inputProps: { min: 1, max: 31 } }}
            sx={{
              '& .MuiInputBase-root': { color: 'inherit' },
              '& .MuiInputLabel-root': { color: 'var(--text2, #94a3b8)' },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' }
            }}
          />
        </Box>

        {/* ── Assigned Teachers (Multi-select) ── */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: 'var(--text2, #94a3b8)' }}>Assigned Teachers (Multiple allowed)</InputLabel>
          <Select
            multiple
            value={formData.teacherNames || []}
            onChange={(e) => {
              const val = e.target.value;
              setFormData(prev => ({
                ...prev,
                teacherNames: typeof val === 'string' ? val.split(',') : val
              }));
            }}
            input={<OutlinedInput label="Assigned Teachers (Multiple allowed)" />}
            renderValue={(selected) => (
              selected.length === 0 ? (
                <Typography variant="body2" sx={{ color: 'var(--text3, #64748b)' }}>None / Unassigned</Typography>
              ) : (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                  {selected.map(name => (
                    <Chip key={name} label={`👤 ${name}`} size="small" color="primary" sx={{ fontWeight: 600 }} />
                  ))}
                </Box>
              )
            )}
            sx={{
              color: 'inherit',
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border2, rgba(255,255,255,0.15))' }
            }}
          >
            {teachers.map(t => {
              const tSubjects = getTeacherSubjectsList(t).filter(s => s !== subject?.name);
              return (
                <MenuItem key={t._id} value={t.username}>
                  👤 {t.username} {tSubjects.length > 0 ? `(${tSubjects.join(', ')})` : ''}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>

        {/* ── Theme Color ── */}
        <Box>
          <Typography variant="caption" sx={{ color: 'var(--text2, #94a3b8)', fontWeight: 700, mb: 1, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Theme Color
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'center', flexWrap: 'wrap' }}>
            {COLOR_PRESETS.map(p => (
              <Tooltip key={p.color} title={p.label}>
                <Box
                  onClick={() => setFormData(prev => ({ ...prev, color: p.color }))}
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    bgcolor: p.color,
                    cursor: 'pointer',
                    border: formData.color === p.color ? '3px solid #fff' : '2px solid transparent',
                    boxShadow: formData.color === p.color ? `0 0 12px ${p.color}` : 'none',
                    transform: formData.color === p.color ? 'scale(1.15)' : 'scale(1)',
                    transition: 'all 0.15s ease',
                    '&:hover': { transform: 'scale(1.2)' }
                  }}
                />
              </Tooltip>
            ))}
          </Box>
        </Box>

        {/* ── Applicable Grades & Schedule ── */}
        <Box sx={{ p: 1.8, borderRadius: 2.5, bgcolor: 'var(--surface, rgba(255,255,255,0.03))', border: '1px solid var(--border, rgba(255,255,255,0.08))' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.2 }}>
            <Typography variant="caption" sx={{ color: 'var(--text2, #94a3b8)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Applicable Grades & Schedule
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--accent, #5b8def)', fontWeight: 600 }}>
              {selectedGrades.length} Grades selected
            </Typography>
          </Box>
          
          <Typography variant="caption" sx={{ color: 'var(--text3, #64748b)', display: 'block', mb: 1.5, lineHeight: 1.3 }}>
            Select which grades offer this subject. Uncheck to remove this subject from other grades (e.g. Rapid Revision).
          </Typography>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {gradesList.map(grade => {
              const gradeItem = selectedGrades.find(g => g.grade === grade);
              const isSelected = Boolean(gradeItem);

              return (
                <Chip
                  key={grade}
                  label={grade}
                  clickable
                  onClick={() => handleToggleGrade(grade)}
                  sx={{
                    fontWeight: isSelected ? 700 : 500,
                    fontSize: '0.8rem',
                    bgcolor: isSelected ? 'var(--accent, #5b8def)' : 'rgba(255,255,255,0.05)',
                    color: isSelected ? '#fff' : 'var(--text2, #94a3b8)',
                    border: isSelected ? '1px solid var(--accent, #5b8def)' : '1px solid var(--border2, rgba(255,255,255,0.1))',
                    transition: 'all 0.15s ease',
                    '&:hover': {
                      bgcolor: isSelected ? 'var(--accent, #5b8def)' : 'rgba(255,255,255,0.1)'
                    }
                  }}
                />
              );
            })}
          </Box>

          {/* Day selection for selected grades */}
          {selectedGrades.length > 0 && (
            <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="caption" sx={{ color: 'var(--text3, #64748b)', fontWeight: 600 }}>
                Class Days:
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
                {selectedGrades.map(sg => (
                  <Box
                    key={sg.grade}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      p: '6px 10px',
                      borderRadius: 1.5,
                      bgcolor: 'var(--surface2, rgba(255,255,255,0.05))',
                      border: '1px solid var(--border, rgba(255,255,255,0.06))'
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--text, #fff)' }}>
                      {sg.grade}
                    </Typography>
                    <Select
                      size="small"
                      value={sg.day}
                      onChange={(e) => handleGradeDayChange(sg.grade, e.target.value)}
                      sx={{
                        fontSize: '0.75rem',
                        height: 28,
                        color: 'inherit',
                        '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                        bgcolor: 'rgba(0,0,0,0.15)',
                        borderRadius: 1
                      }}
                    >
                      {DAYS_OF_WEEK.map(d => (
                        <MenuItem key={d} value={d} sx={{ fontSize: '0.75rem' }}>
                          {d}
                        </MenuItem>
                      ))}
                    </Select>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Box>

        {/* ── Grade-Specific Removal Panel (Only when opened inside a Grade) ── */}
        {isEditing && defaultGrade && (
          <Box sx={{
            p: 1.8,
            borderRadius: 2.5,
            bgcolor: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: '#f0a534', display: 'block', textTransform: 'uppercase' }}>
                  Remove Only From {defaultGrade}
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--text3, #94a3b8)', display: 'block' }}>
                  Hides "{subject.name}" in {defaultGrade} while keeping teacher accounts & other grades intact.
                </Typography>
              </Box>
              {!confirmRemoveGrade && (
                <Button
                  size="small"
                  variant="outlined"
                  color="warning"
                  onClick={() => setConfirmRemoveGrade(true)}
                  disabled={saving || deleting || removingFromGrade}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                >
                  Remove from {defaultGrade}
                </Button>
              )}
            </Box>

            {confirmRemoveGrade && (
              <Box sx={{ mt: 1.5, pt: 1.5, borderTop: '1px dashed rgba(245, 158, 11, 0.3)' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={unenrollOnRemove}
                      onChange={(e) => setUnenrollOnRemove(e.target.checked)}
                      sx={{ color: '#f0a534', '&.Mui-checked': { color: '#f0a534' } }}
                    />
                  }
                  label={
                    <Typography variant="caption" sx={{ color: 'inherit', fontWeight: 600 }}>
                      Also unenroll existing {defaultGrade} students from "{subject.name}"
                    </Typography>
                  }
                />
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    onClick={handleRemoveFromGrade}
                    disabled={removingFromGrade}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                  >
                    {removingFromGrade ? 'Removing...' : `Confirm Remove from ${defaultGrade}`}
                  </Button>
                  <Button
                    size="small"
                    onClick={() => setConfirmRemoveGrade(false)}
                    disabled={removingFromGrade}
                    sx={{ textTransform: 'none', color: 'var(--text2, #94a3b8)' }}
                  >
                    Cancel
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          p: 2.2,
          borderTop: '1px solid var(--border, rgba(255,255,255,0.08))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        {isEditing ? (
          <Button
            onClick={handleDelete}
            disabled={saving || deleting}
            color="error"
            size="small"
            sx={{
              fontWeight: 700,
              textTransform: 'none',
              px: 1.5,
              color: '#f05d76',
              '&:hover': { bgcolor: 'rgba(244, 63, 94, 0.12)' }
            }}
          >
            {deleting ? 'Deleting...' : 'Delete Subject'}
          </Button>
        ) : (
          <div />
        )}

        <Box sx={{ display: 'flex', gap: 1.2 }}>
          <Button
            onClick={onClose}
            disabled={saving || deleting}
            size="small"
            sx={{
              color: 'var(--text2, #94a3b8)',
              fontWeight: 600,
              textTransform: 'none',
              px: 2
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || deleting}
            sx={{
              bgcolor: 'var(--accent, #5b8def)',
              color: '#fff',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: 2,
              px: 2.5,
              boxShadow: '0 4px 15px rgba(91, 141, 239,0.4)',
              '&:hover': { bgcolor: '#3b6ce6' }
            }}
          >
            {saving ? (
              <CircularProgress size={18} sx={{ color: '#fff', mr: 1 }} />
            ) : null}
            {isEditing ? 'Save Changes' : 'Create Subject'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}

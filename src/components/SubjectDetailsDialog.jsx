import React, { useEffect, useState, useRef } from 'react';
import {
    Dialog, DialogContent, DialogActions, Button,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    CircularProgress, Typography, Box, Chip, FormControl, InputLabel, Select, MenuItem,
    TextField, OutlinedInput, IconButton, Avatar, Divider, Tooltip,
    useTheme, useMediaQuery, alpha, Fade, Slide
} from '@mui/material';
import {
    Close as CloseIcon,
    Edit as EditIcon,
    DeleteOutline as DeleteIcon,
    Download as DownloadIcon,
    CalendarMonth as CalendarMonthIcon,
    Group as GroupIcon,
    CheckCircleRounded as PaidIcon,
    AccountBalanceWallet as WalletIcon,
    TrendingUp as TrendingUpIcon,
    Schedule as ScheduleIcon,
    ArrowForwardIos as ArrowIcon,
    Class as ClassIcon,
    BarChart as StatsIcon,
    Save as SaveIcon,
    Add as AddIcon,
    Payments as PaymentsIcon,
    School as SchoolIcon,
    Image as ImageIcon
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import API_BASE_URL from '../config';
import { downloadElementAsImage, downloadElementAsPDF } from '../utils/exportSnapshot';
import StudentListDialog from './StudentListDialog';
import { useTranslation } from 'react-i18next';
import { getTranslatedMonth, formatDate } from '../utils/pdfUtils';
import subjectModalBg from '../assets/subject-modal-bg.png';

const COLOR_PRESETS = [
    '#0ea5e9', '#7c8cf8', '#22c58b', '#f0a534',
    '#ec4899', '#ff5c7c', '#5b8def', '#14b8a6'
];

const FLUID_EASE = [0.22, 1, 0.36, 1];

const MobileSlideTransition = React.forwardRef(function MobileSlideTransition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const DesktopFadeTransition = React.forwardRef(function DesktopFadeTransition(props, ref) {
    return <Fade ref={ref} {...props} timeout={{ enter: 240, exit: 160 }} />;
});

const AnimatedBar = ({ pct = 0, color = '#3b82f6', height = 7 }) => {
    const safePct = Math.min(Math.max(pct, 0), 100);
    return (
        <Box
            sx={{
                width: '100%',
                height,
                borderRadius: 99,
                overflow: 'hidden',
                bgcolor: alpha(color, 0.14)
            }}
        >
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${safePct}%` }}
                transition={{ duration: 0.75, ease: FLUID_EASE }}
                style={{
                    height: '100%',
                    borderRadius: 99,
                    background: `linear-gradient(90deg, ${color}, ${alpha(color, 0.8)})`
                }}
            />
        </Box>
    );
};

export default function SubjectDetailsDialog({ open, onClose, subjectName, teacherName, onUpdate }) {
    const { t, i18n } = useTranslation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isDark = theme.palette.mode === 'dark';

    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [details, setDetails] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [subjectFee, setSubjectFee] = useState(0);
    const [subjectFeeType, setSubjectFeeType] = useState('monthly');
    const [subjectClassDaysCount, setSubjectClassDaysCount] = useState(5);
    const [editingFee, setEditingFee] = useState(false);
    const [newFee, setNewFee] = useState(0);
    const [newTuteFee, setNewTuteFee] = useState(400);
    const [newFeeType, setNewFeeType] = useState('monthly');
    const [newClassDaysCount, setNewClassDaysCount] = useState(5);
    const [showScheduleEditor, setShowScheduleEditor] = useState(false);
    const [showEditSubject, setShowEditSubject] = useState(false);
    const [schedules, setSchedules] = useState([]);
    const [allGrades, setAllGrades] = useState([]);
    const [newSchGrade, setNewSchGrade] = useState('');
    const [newSchDay, setNewSchDay] = useState('');
    const [newSchStartTime, setNewSchStartTime] = useState('');
    const [newSchEndTime, setNewSchEndTime] = useState('');
    const [newSchStartDate, setNewSchStartDate] = useState('');

    // Full edit states
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editColor, setEditColor] = useState('#3b82f6');
    const [editTeacherNames, setEditTeacherNames] = useState([]);
    const [teachersList, setTeachersList] = useState([]);
    const [savingSubject, setSavingSubject] = useState(false);

    const [studentListOpen, setStudentListOpen] = useState(false);
    const [selectedGradeData, setSelectedGradeData] = useState(null);
    const [fetchingStudents, setFetchingStudents] = useState(false);
    const [exporting, setExporting] = useState(null); // 'pdf' | 'image' | null
    const exportRef = useRef(null);

    const currentLang = i18n.language;
    const accent = editColor || '#3b82f6';

    const monthNames = [
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
    ];

    const totalStudents = details.reduce((sum, row) => sum + (row.totalStudents || 0), 0);
    const totalPaid = details.reduce((sum, row) => sum + (row.paidStudents || 0), 0);
    const totalCollected = details.reduce((sum, row) => sum + (row.collectedAmount !== undefined ? row.collectedAmount : ((row.paidStudents || 0) * subjectFee)), 0);
    const teacherShare = Math.round(totalCollected * 0.80);
    const instituteShare = totalCollected - teacherShare;
    const collectionPct = subjectFeeType === 'daily'
        ? (totalStudents * subjectClassDaysCount > 0 ? Math.round((totalPaid / (totalStudents * subjectClassDaysCount)) * 100) : 0)
        : (totalStudents > 0 ? Math.round((totalPaid / totalStudents) * 100) : 0);

    const activeView = showEditSubject ? 'edit' : (showScheduleEditor ? 'schedules' : 'stats');

    const getExportBaseName = () =>
        `${subjectName}${teacherName ? `_${teacherName}` : ''}_${getTranslatedMonth(selectedMonth, t)}_${t('grade_breakdown')}`;

    const handleDownloadPDF = async () => {
        if (!exportRef.current || exporting) return;
        try {
            setExporting('pdf');
            await downloadElementAsPDF(
                exportRef.current,
                `${getExportBaseName()}.pdf`,
                isDark ? '#0c1222' : '#f8fafc'
            );
        } catch (err) {
            console.error("PDF Generation Error:", err);
            alert(`Failed to generate PDF: ${err.message}`);
        } finally {
            setExporting(null);
        }
    };

    const handleDownloadImage = async () => {
        if (!exportRef.current || exporting) return;
        try {
            setExporting('image');
            await downloadElementAsImage(
                exportRef.current,
                `${getExportBaseName()}.png`,
                isDark ? '#0c1222' : '#f8fafc'
            );
        } catch (err) {
            console.error("Image Generation Error:", err);
            alert(`Failed to generate image: ${err.message}`);
        } finally {
            setExporting(null);
        }
    };

    useEffect(() => {
        if (open && subjectName) {
            setShowEditSubject(false);
            setShowScheduleEditor(false);
            setEditingFee(false);
            fetchDetails();
            fetchSubjectInfo();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, subjectName, teacherName]);

    useEffect(() => {
        if (open && subjectName) {
            fetchDetails();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedMonth]);

    const fetchDetails = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/dashboard/subject/${encodeURIComponent(subjectName)}`, {
                params: {
                    month: selectedMonth,
                    ...(teacherName ? { teacher: teacherName } : {})
                }
            });
            setDetails(response.data);
        } catch (err) {
            console.error("Error fetching subject details:", err);
            setError(t('failed_to_load'));
        } finally {
            setLoading(false);
        }
    };

    const fetchSubjectInfo = async () => {
        try {
            const [subRes, teachersRes, gradesRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/subjects`),
                axios.get(`${API_BASE_URL}/api/auth/teachers`),
                axios.get(`${API_BASE_URL}/api/students/grades`)
            ]);
            const sub = subRes.data.find(s => s.name === subjectName);
            if (sub) {
                setSubjectFee(sub.fee || 0);
                setNewFee(sub.fee || 0);
                setNewTuteFee(sub.tuteFee !== undefined ? sub.tuteFee : 400);
                setSubjectFeeType(sub.feeType || 'monthly');
                setNewFeeType(sub.feeType || 'monthly');
                setSubjectClassDaysCount(sub.classDaysCount || 5);
                setNewClassDaysCount(sub.classDaysCount || 5);
                setSchedules(sub.gradeSchedules || []);

                setEditName(sub.name);
                setEditDescription(sub.description || '');
                setEditColor(sub.color || '#3b82f6');
            }

            const tList = teachersRes.data || [];
            setTeachersList(tList);
            const assignedTeachers = tList
                .filter(teacher => {
                    const subs = [...(Array.isArray(teacher.assignedSubjects) ? teacher.assignedSubjects : []), ...(teacher.assignedSubject ? [teacher.assignedSubject] : [])];
                    return subs.some(s => s && s.toLowerCase() === subjectName.toLowerCase());
                })
                .map(teacher => teacher.username);
            setEditTeacherNames(assignedTeachers);
            setAllGrades(gradesRes.data || []);
        } catch (err) {
            console.error("Error fetching subject info", err);
        }
    };

    const handleSaveFullSubject = async () => {
        if (!editName.trim()) return alert("Subject name is required");
        setSavingSubject(true);
        try {
            await axios.put(`${API_BASE_URL}/api/subjects/${encodeURIComponent(subjectName)}`, {
                name: editName.trim(),
                description: editDescription,
                color: editColor,
                fee: newFee,
                tuteFee: newTuteFee,
                feeType: newFeeType,
                classDaysCount: newClassDaysCount,
                teacherNames: editTeacherNames
            });
            alert("Subject updated successfully!");
            setShowEditSubject(false);
            if (onUpdate) onUpdate();
            onClose();
        } catch (err) {
            console.error("Error updating subject", err);
            alert(err.response?.data?.message || "Failed to update subject");
        } finally {
            setSavingSubject(false);
        }
    };

    const handleDeleteSubject = async () => {
        if (!window.confirm(`Are you sure you want to permanently delete "${subjectName}"? This will unlink this subject from teachers (preserving their accounts) and remove enrollments.`)) return;
        try {
            await axios.delete(`${API_BASE_URL}/api/subjects/${encodeURIComponent(subjectName)}`);
            alert("Subject deleted successfully!");
            if (onUpdate) onUpdate();
            onClose();
        } catch (err) {
            console.error("Error deleting subject", err);
            alert(err.response?.data?.message || "Failed to delete subject");
        }
    };

    const handleGradeClick = async (grade) => {
        try {
            setFetchingStudents(true);
            const { data: report } = await axios.get(`${API_BASE_URL}/api/reports/class-report`, {
                params: {
                    subject: subjectName,
                    grade: grade,
                    month: selectedMonth
                }
            });

            setSelectedGradeData({
                name: `${subjectName} - ${grade}`,
                studentList: report
            });
            setStudentListOpen(true);
        } catch (err) {
            console.error("Failed to fetch student list", err);
            alert(t('failed_to_load_students'));
        } finally {
            setFetchingStudents(false);
        }
    };

    const handleSaveFee = async () => {
        try {
            await axios.put(`${API_BASE_URL}/api/subjects/${encodeURIComponent(subjectName)}`, {
                fee: newFee,
                feeType: newFeeType,
                classDaysCount: newClassDaysCount
            });
            setSubjectFee(newFee);
            setSubjectFeeType(newFeeType);
            setSubjectClassDaysCount(newClassDaysCount);
            setEditingFee(false);
            fetchDetails();
        } catch (err) {
            console.error("Error updating fee", err);
            alert(t('failed_to_update'));
        }
    };

    const handleSaveSchedules = async (updatedSchedules) => {
        try {
            await axios.put(`${API_BASE_URL}/api/subjects/${encodeURIComponent(subjectName)}`, {
                gradeSchedules: updatedSchedules
            });
            setSchedules(updatedSchedules);
            fetchDetails();
        } catch (err) {
            console.error("Error saving schedules", err);
            alert("Failed to save schedules.");
        }
    };

    const handleDeleteSchedule = (indexToDelete) => {
        const updated = schedules.filter((_, idx) => idx !== indexToDelete);
        handleSaveSchedules(updated);
    };

    const handleAddSchedule = () => {
        if (!newSchGrade || !newSchDay) {
            alert("Please select Grade and Day");
            return;
        }
        const newEntry = {
            grade: newSchGrade,
            day: newSchDay,
            startTime: newSchStartTime || '',
            endTime: newSchEndTime || '',
            startDate: newSchStartDate ? new Date(newSchStartDate).toISOString().split('T')[0] : null
        };
        const updated = [...schedules, newEntry];
        handleSaveSchedules(updated);

        setNewSchGrade('');
        setNewSchDay('');
        setNewSchStartTime('');
        setNewSchEndTime('');
        setNewSchStartDate('');
    };

    const subjectInitials = (subjectName || 'S').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            fullScreen={isMobile}
            TransitionComponent={isMobile ? MobileSlideTransition : DesktopFadeTransition}
            BackdropProps={{
                sx: {
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    bgcolor: isDark ? 'rgba(4, 8, 22, 0.72)' : 'rgba(15, 23, 42, 0.38)'
                }
            }}
            PaperProps={{
                sx: {
                    borderRadius: isMobile ? 0 : '26px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    height: isMobile ? '100dvh' : 'auto',
                    maxHeight: isMobile ? '100dvh' : '90vh',
                    width: '100%',
                    m: isMobile ? 0 : 3,
                    bgcolor: isDark ? '#0c1222' : '#f8fafc',
                    backgroundImage: 'none',
                    border: isMobile ? 'none' : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)'}`,
                    boxShadow: isDark
                        ? `0 32px 80px rgba(0,0,0,0.65), 0 0 0 1px ${alpha(accent, 0.16)}`
                        : `0 32px 80px rgba(15,23,42,0.18), 0 0 0 1px ${alpha(accent, 0.12)}`
                }
            }}
        >
            {/* ── Hero Header Banner with Decorative PNG Background ── */}
            <Box
                sx={{
                    position: 'relative',
                    overflow: 'hidden',
                    flexShrink: 0,
                    px: { xs: 2, sm: 4 },
                    pt: { xs: 1.75, sm: 3.5 },
                    pb: { xs: 1.5, sm: 3 },
                    borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`
                }}
            >
                {/* Background PNG layer */}
                <Box
                    component={motion.div}
                    animate={{ scale: [1, 1.04, 1], x: [0, -10, 0] }}
                    transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
                    sx={{
                        position: 'absolute',
                        inset: -16,
                        backgroundImage: `url(${subjectModalBg})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center bottom',
                        opacity: isDark ? 0.22 : 0.92,
                        filter: isDark ? 'saturate(1.2) contrast(1.05)' : 'saturate(1.08)',
                        pointerEvents: 'none'
                    }}
                />

                {/* Soft Scrim for High Readability */}
                <Box
                    sx={{
                        position: 'absolute',
                        inset: 0,
                        background: isDark
                            ? `linear-gradient(135deg, ${alpha('#0b1224', 0.90)} 0%, ${alpha('#0f172a', 0.78)} 55%, ${alpha(accent, 0.18)} 100%)`
                            : `linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.68) 55%, ${alpha(accent, 0.12)} 100%)`,
                        pointerEvents: 'none'
                    }}
                />

                {/* Header Content */}
                <Box sx={{ position: 'relative', zIndex: 1 }}>
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: { xs: 'flex-start', md: 'center' },
                            justifyContent: 'space-between',
                            gap: { xs: 1, sm: 2 }
                        }}
                    >
                        {/* Left: Emblem + Title + Teacher/Fee Meta */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.25, sm: 2.2 }, minWidth: 0, flex: 1 }}>
                            <motion.div
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.05, duration: 0.3, ease: FLUID_EASE }}
                            >
                                <Avatar
                                    sx={{
                                        width: { xs: 42, sm: 62 },
                                        height: { xs: 42, sm: 62 },
                                        borderRadius: { xs: '13px', sm: '18px' },
                                        background: `linear-gradient(135deg, ${accent}, ${alpha(accent, 0.72)})`,
                                        color: '#fff',
                                        fontWeight: 800,
                                        fontSize: { xs: '0.95rem', sm: '1.35rem' },
                                        boxShadow: `0 10px 22px ${alpha(accent, 0.35)}`,
                                        border: '2px solid rgba(255,255,255,0.65)'
                                    }}
                                >
                                    {subjectInitials}
                                </Avatar>
                            </motion.div>

                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
                                    <Typography
                                        variant="h4"
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: { xs: '1.1rem', sm: '1.75rem' },
                                            letterSpacing: '-0.02em',
                                            color: 'text.primary',
                                            lineHeight: 1.15,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: { xs: 'nowrap', sm: 'normal' },
                                            maxWidth: '100%'
                                        }}
                                    >
                                        {subjectName}
                                    </Typography>
                                    {teacherName && (
                                        <Chip
                                            icon={<SchoolIcon sx={{ fontSize: '13px !important' }} />}
                                            label={teacherName}
                                            size="small"
                                            sx={{
                                                fontWeight: 700,
                                                height: { xs: 22, sm: 24 },
                                                fontSize: { xs: '0.68rem', sm: '0.78rem' },
                                                borderRadius: '8px',
                                                bgcolor: alpha(accent, isDark ? 0.22 : 0.12),
                                                color: isDark ? '#fff' : accent,
                                                border: `1px solid ${alpha(accent, 0.28)}`
                                            }}
                                        />
                                    )}
                                </Box>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: { xs: 0.4, sm: 0.9 }, flexWrap: 'wrap' }}>
                                    <Chip
                                        icon={<PaymentsIcon sx={{ fontSize: '13px !important' }} />}
                                        label={`LKR ${subjectFee.toLocaleString()} • ${subjectFeeType === 'daily' ? `Day (${subjectClassDaysCount}d)` : 'Monthly'}`}
                                        size="small"
                                        sx={{
                                            fontWeight: 600,
                                            height: { xs: 22, sm: 24 },
                                            fontSize: { xs: '0.68rem', sm: '0.76rem' },
                                            borderRadius: '8px',
                                            bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)'}`
                                        }}
                                    />
                                    {!showEditSubject && !editingFee && (
                                        <Button
                                            size="small"
                                            onClick={() => setEditingFee(true)}
                                            sx={{
                                                fontSize: { xs: '0.7rem', sm: '0.75rem' },
                                                fontWeight: 700,
                                                textTransform: 'none',
                                                px: 1,
                                                py: 0.15,
                                                minHeight: 22,
                                                minWidth: 0,
                                                borderRadius: '8px',
                                                color: accent,
                                                '&:hover': { bgcolor: alpha(accent, 0.1) }
                                            }}
                                        >
                                            {t('edit_fee')}
                                        </Button>
                                    )}
                                </Box>
                            </Box>
                        </Box>

                        {/* Right: Actions + Close (Close always pinned top-right on mobile) */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.6, sm: 1 }, flexShrink: 0 }}>
                            {!isMobile && (
                                <Button
                                    size="small"
                                    variant={showEditSubject ? 'contained' : 'outlined'}
                                    startIcon={showEditSubject ? <StatsIcon /> : <EditIcon />}
                                    onClick={() => {
                                        setShowEditSubject(!showEditSubject);
                                        setShowScheduleEditor(false);
                                    }}
                                    sx={{
                                        borderRadius: '12px',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        px: 2,
                                        py: 0.85,
                                        bgcolor: showEditSubject ? accent : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.82)'),
                                        borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
                                        backdropFilter: 'blur(8px)',
                                        '&:hover': {
                                            bgcolor: showEditSubject ? accent : (isDark ? 'rgba(255,255,255,0.12)' : '#fff')
                                        }
                                    }}
                                >
                                    {showEditSubject ? 'View Stats' : 'Edit Subject'}
                                </Button>
                            )}

                            {isMobile ? (
                                <Tooltip title="Delete Subject">
                                    <IconButton
                                        size="small"
                                        color="error"
                                        onClick={handleDeleteSubject}
                                        sx={{
                                            width: 34,
                                            height: 34,
                                            borderRadius: '10px',
                                            bgcolor: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.85)',
                                            border: `1px solid ${alpha('#ef4444', 0.25)}`
                                        }}
                                    >
                                        <DeleteIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                </Tooltip>
                            ) : (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={handleDeleteSubject}
                                    sx={{
                                        borderRadius: '12px',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        px: 1.8,
                                        py: 0.85,
                                        bgcolor: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.82)',
                                        backdropFilter: 'blur(8px)'
                                    }}
                                >
                                    Delete
                                </Button>
                            )}

                            <IconButton
                                onClick={onClose}
                                aria-label="Close"
                                sx={{
                                    ml: { xs: 0, sm: 0.5 },
                                    width: { xs: 34, sm: 38 },
                                    height: { xs: 34, sm: 38 },
                                    borderRadius: { xs: '10px', sm: '12px' },
                                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
                                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)'}`,
                                    backdropFilter: 'blur(8px)',
                                    transition: 'all 0.2s ease',
                                    '&:hover': {
                                        transform: 'rotate(90deg)',
                                        bgcolor: isDark ? 'rgba(255,255,255,0.16)' : '#fff'
                                    }
                                }}
                            >
                                <CloseIcon fontSize="small" />
                            </IconButton>
                        </Box>
                    </Box>

                    {/* Inline Fee Editor Slide-Down */}
                    <AnimatePresence>
                        {editingFee && !showEditSubject && (
                            <motion.div
                                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                                transition={{ duration: 0.25, ease: FLUID_EASE }}
                                style={{ overflow: 'hidden' }}
                            >
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: '130px 145px 120px auto auto' },
                                        alignItems: 'center',
                                        gap: 1.2,
                                        p: { xs: 1.5, sm: 2 },
                                        borderRadius: '14px',
                                        bgcolor: isDark ? 'rgba(15,23,42,0.75)' : 'rgba(255,255,255,0.92)',
                                        border: `1px solid ${alpha(accent, 0.25)}`,
                                        backdropFilter: 'blur(12px)'
                                    }}
                                >
                                    <TextField
                                        size="small"
                                        label="Fee (LKR)"
                                        type="number"
                                        fullWidth
                                        value={newFee}
                                        onChange={(e) => setNewFee(parseFloat(e.target.value) || 0)}
                                    />
                                    <FormControl size="small" fullWidth>
                                        <InputLabel>Fee Type</InputLabel>
                                        <Select
                                            value={newFeeType}
                                            label="Fee Type"
                                            onChange={(e) => setNewFeeType(e.target.value)}
                                        >
                                            <MenuItem value="monthly">Monthly Fee</MenuItem>
                                            <MenuItem value="daily">Day Fee</MenuItem>
                                        </Select>
                                    </FormControl>
                                    <TextField
                                        size="small"
                                        label="Days / Month"
                                        type="number"
                                        fullWidth
                                        value={newClassDaysCount}
                                        onChange={(e) => setNewClassDaysCount(parseInt(e.target.value) || 5)}
                                        sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                                    />
                                    <Button
                                        size="small"
                                        variant="contained"
                                        startIcon={<SaveIcon />}
                                        onClick={handleSaveFee}
                                        sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                                    >
                                        {t('save')}
                                    </Button>
                                    <Button
                                        size="small"
                                        onClick={() => setEditingFee(false)}
                                        sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
                                    >
                                        {t('cancel')}
                                    </Button>
                                </Box>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* View Switcher & Month Selector Toolbar */}
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', sm: 'row' },
                            alignItems: { xs: 'stretch', sm: 'center' },
                            justifyContent: 'space-between',
                            gap: { xs: 1, sm: 1.5 },
                            mt: { xs: 1.25, sm: 2.5 }
                        }}
                    >
                        <Box
                            sx={{
                                display: 'flex',
                                width: { xs: '100%', sm: 'auto' },
                                overflowX: 'auto',
                                WebkitOverflowScrolling: 'touch',
                                '&::-webkit-scrollbar': { display: 'none' },
                                p: 0.45,
                                borderRadius: '12px',
                                bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)'}`,
                                backdropFilter: 'blur(8px)',
                                gap: 0.5
                            }}
                        >
                            {[
                                { id: 'stats', label: 'Fee Breakdown', shortLabel: 'Breakdown', icon: <StatsIcon sx={{ fontSize: 15 }} /> },
                                { id: 'schedules', label: `Grade Schedules (${schedules.length})`, shortLabel: `Schedules (${schedules.length})`, icon: <ScheduleIcon sx={{ fontSize: 15 }} /> },
                                { id: 'edit', label: 'Subject Settings', shortLabel: 'Settings', icon: <EditIcon sx={{ fontSize: 15 }} /> }
                            ].map((tab) => {
                                const isActive = activeView === tab.id;
                                return (
                                    <Button
                                        key={tab.id}
                                        size="small"
                                        startIcon={tab.icon}
                                        onClick={() => {
                                            setShowEditSubject(tab.id === 'edit');
                                            setShowScheduleEditor(tab.id === 'schedules');
                                        }}
                                        sx={{
                                            flex: { xs: 1, sm: 'none' },
                                            whiteSpace: 'nowrap',
                                            borderRadius: '9px',
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: { xs: '0.73rem', sm: '0.8rem' },
                                            px: { xs: 1, sm: 2 },
                                            py: { xs: 0.55, sm: 0.65 },
                                            minWidth: 0,
                                            color: isActive ? '#fff' : 'text.secondary',
                                            bgcolor: isActive ? accent : 'transparent',
                                            boxShadow: isActive ? `0 4px 14px ${alpha(accent, 0.35)}` : 'none',
                                            transition: 'all 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
                                            '& .MuiButton-startIcon': { mr: { xs: 0.5, sm: 0.8 } },
                                            '&:hover': {
                                                bgcolor: isActive ? accent : alpha(accent, 0.1)
                                            }
                                        }}
                                    >
                                        {isMobile ? tab.shortLabel : tab.label}
                                    </Button>
                                );
                            })}
                        </Box>

                        {!showEditSubject && (
                            <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 165 } }}>
                                <Select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    startAdornment={<CalendarMonthIcon sx={{ mr: 1, color: accent, fontSize: 18 }} />}
                                    sx={{
                                        borderRadius: '11px',
                                        fontWeight: 700,
                                        height: { xs: 36, sm: 40 },
                                        fontSize: { xs: '0.85rem', sm: '0.9rem' },
                                        bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)',
                                        backdropFilter: 'blur(8px)',
                                        '& .MuiOutlinedInput-notchedOutline': {
                                            borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)'
                                        }
                                    }}
                                >
                                    {monthNames.map((m, index) => (
                                        <MenuItem key={index} value={index} sx={{ fontWeight: 600 }}>
                                            {t(m)}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                    </Box>
                </Box>
            </Box>

            {/* ── Main Content Area ── */}
            <DialogContent
                sx={{
                    p: { xs: 1.5, sm: 3.5 },
                    bgcolor: isDark ? '#0c1222' : '#f8fafc',
                    overflowY: 'auto',
                    flex: 1,
                    minHeight: 0,
                    WebkitOverflowScrolling: 'touch'
                }}
            >
                <AnimatePresence mode="wait">
                    {/* ══ VIEW 1: EDIT SUBJECT ══ */}
                    {showEditSubject && (
                        <motion.div
                            key="edit-view"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.24, ease: FLUID_EASE }}
                        >
                            <Box
                                sx={{
                                    p: { xs: 2.5, sm: 3.5 },
                                    borderRadius: '20px',
                                    bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 2.5
                                }}
                            >
                                <Typography variant="h6" fontWeight={800}>
                                    Edit Subject Details
                                </Typography>

                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
                                    <TextField
                                        fullWidth
                                        label="Subject Name"
                                        size="small"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                    />

                                    <FormControl fullWidth size="small">
                                        <InputLabel id="edit-teacher-label">Assigned Teachers (Multiple allowed)</InputLabel>
                                        <Select
                                            labelId="edit-teacher-label"
                                            multiple
                                            value={editTeacherNames}
                                            input={<OutlinedInput label="Assigned Teachers (Multiple allowed)" />}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setEditTeacherNames(typeof val === 'string' ? val.split(',') : val);
                                            }}
                                            renderValue={(selected) => (
                                                selected.length === 0 ? (
                                                    <Typography variant="body2" color="text.secondary">None / Unassigned</Typography>
                                                ) : (
                                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                        {selected.map(name => <Chip key={name} label={name} size="small" color="primary" />)}
                                                    </Box>
                                                )
                                            )}
                                        >
                                            {teachersList.map((teacher) => (
                                                <MenuItem key={teacher._id} value={teacher.username}>{teacher.username}</MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Box>

                                <TextField
                                    fullWidth
                                    label="Description (Optional)"
                                    size="small"
                                    multiline
                                    rows={2}
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                />

                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
                                    <FormControl size="small" fullWidth>
                                        <InputLabel id="edit-feetype-label">Fee Type</InputLabel>
                                        <Select
                                            labelId="edit-feetype-label"
                                            value={newFeeType}
                                            label="Fee Type"
                                            onChange={(e) => setNewFeeType(e.target.value)}
                                        >
                                            <MenuItem value="monthly">Monthly Fee</MenuItem>
                                            <MenuItem value="daily">Day Fee</MenuItem>
                                        </Select>
                                    </FormControl>

                                    <TextField
                                        label="Fee Amount (LKR)"
                                        type="number"
                                        size="small"
                                        value={newFee}
                                        onChange={(e) => setNewFee(parseFloat(e.target.value) || 0)}
                                    />

                                    <TextField
                                        label="Tute Fee (LKR)"
                                        type="number"
                                        size="small"
                                        value={newTuteFee}
                                        onChange={(e) => setNewTuteFee(parseFloat(e.target.value) || 0)}
                                    />

                                    <TextField
                                        label="Monthly Sessions (Days)"
                                        type="number"
                                        size="small"
                                        value={newClassDaysCount}
                                        onChange={(e) => setNewClassDaysCount(parseInt(e.target.value) || 5)}
                                    />
                                </Box>

                                <Box>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1.2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                        Theme Color
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'center', flexWrap: 'wrap' }}>
                                        {COLOR_PRESETS.map((c) => (
                                            <motion.div
                                                key={c}
                                                whileHover={{ scale: 1.18 }}
                                                whileTap={{ scale: 0.94 }}
                                            >
                                                <Box
                                                    onClick={() => setEditColor(c)}
                                                    sx={{
                                                        width: 32,
                                                        height: 32,
                                                        borderRadius: '10px',
                                                        bgcolor: c,
                                                        cursor: 'pointer',
                                                        border: editColor === c ? '3px solid #fff' : '2px solid transparent',
                                                        boxShadow: editColor === c
                                                            ? `0 0 0 2px ${c}, 0 6px 16px ${alpha(c, 0.45)}`
                                                            : 'none'
                                                    }}
                                                />
                                            </motion.div>
                                        ))}
                                    </Box>
                                </Box>

                                <Divider />

                                <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
                                    <Button
                                        variant="outlined"
                                        onClick={() => setShowEditSubject(false)}
                                        sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700, px: 3 }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        variant="contained"
                                        startIcon={<SaveIcon />}
                                        onClick={handleSaveFullSubject}
                                        disabled={savingSubject}
                                        sx={{
                                            borderRadius: '12px',
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            px: 3.5,
                                            bgcolor: accent,
                                            boxShadow: `0 6px 18px ${alpha(accent, 0.35)}`
                                        }}
                                    >
                                        {savingSubject ? "Saving..." : "Save Changes"}
                                    </Button>
                                </Box>
                            </Box>
                        </motion.div>
                    )}

                    {/* ══ VIEW 2: GRADE SCHEDULES ══ */}
                    {!showEditSubject && showScheduleEditor && (
                        <motion.div
                            key="schedules-view"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.24, ease: FLUID_EASE }}
                        >
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <Box
                                    sx={{
                                        borderRadius: '20px',
                                        overflow: 'hidden',
                                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`
                                    }}
                                >
                                    <Box sx={{ p: 2.5, pb: 1.5 }}>
                                        <Typography variant="h6" fontWeight={800}>
                                            Grade Schedules & Associations
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            Assign weekly class times and start dates for each grade
                                        </Typography>
                                    </Box>

                                    {schedules.length === 0 ? (
                                        <Box sx={{ px: 2.5, pb: 3 }}>
                                            <Typography variant="body2" color="text.secondary">
                                                No grade schedules assigned. This subject will show up for ALL grades.
                                            </Typography>
                                        </Box>
                                    ) : (
                                        <>
                                            {/* Mobile Schedule Cards */}
                                            <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', gap: 1.2, p: 1.5, pt: 0.5 }}>
                                                {schedules.map((sch, index) => (
                                                    <Box
                                                        key={index}
                                                        sx={{
                                                            p: 1.5,
                                                            borderRadius: '14px',
                                                            bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            gap: 1.2
                                                        }}
                                                    >
                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap', mb: 0.5 }}>
                                                                <Typography variant="body2" fontWeight={800}>{sch.grade}</Typography>
                                                                <Chip label={sch.day} size="small" sx={{ height: 21, fontSize: '0.7rem', fontWeight: 700, borderRadius: '6px', bgcolor: alpha(accent, 0.14), color: accent }} />
                                                            </Box>
                                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                                {sch.startTime && sch.endTime ? `${sch.startTime} - ${sch.endTime}` : (sch.startTime || sch.endTime || 'Time not specified')}
                                                            </Typography>
                                                            {sch.startDate && (
                                                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                                    Starts: {new Date(sch.startDate).toLocaleDateString()}
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => handleDeleteSchedule(index)}
                                                            sx={{ bgcolor: alpha('#ef4444', 0.1), borderRadius: '10px', flexShrink: 0 }}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                ))}
                                            </Box>

                                            {/* Desktop Schedule Table */}
                                            <TableContainer sx={{ display: { xs: 'none', sm: 'block' } }}>
                                                <Table>
                                                    <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)' }}>
                                                        <TableRow>
                                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>Grade</TableCell>
                                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>Day</TableCell>
                                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>Time</TableCell>
                                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>Start Date</TableCell>
                                                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary' }}>Action</TableCell>
                                                        </TableRow>
                                                    </TableHead>
                                                    <TableBody>
                                                        {schedules.map((sch, index) => (
                                                            <TableRow key={index} hover>
                                                                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{sch.grade}</TableCell>
                                                                <TableCell>
                                                                    <Chip label={sch.day} size="small" sx={{ fontWeight: 600, borderRadius: '8px', bgcolor: alpha(accent, 0.12), color: accent }} />
                                                                </TableCell>
                                                                <TableCell>{sch.startTime && sch.endTime ? `${sch.startTime} - ${sch.endTime}` : (sch.startTime || sch.endTime || 'Not specified')}</TableCell>
                                                                <TableCell>{sch.startDate ? new Date(sch.startDate).toLocaleDateString() : 'Not specified'}</TableCell>
                                                                <TableCell align="right">
                                                                    <Button
                                                                        size="small"
                                                                        color="error"
                                                                        startIcon={<DeleteIcon />}
                                                                        onClick={() => handleDeleteSchedule(index)}
                                                                        sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                                                                    >
                                                                        Remove
                                                                    </Button>
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        </>
                                    )}
                                </Box>

                                {/* Add New Schedule Card */}
                                <Box
                                    sx={{
                                        borderRadius: '20px',
                                        p: { xs: 2.5, sm: 3 },
                                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                        border: `1px solid ${alpha(accent, 0.22)}`
                                    }}
                                >
                                    <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2 }}>
                                        Add New Grade Schedule
                                    </Typography>

                                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, gap: 2 }}>
                                        <FormControl size="small" fullWidth>
                                            <InputLabel id="sch-grade-label">Grade</InputLabel>
                                            <Select
                                                labelId="sch-grade-label"
                                                value={newSchGrade}
                                                label="Grade"
                                                onChange={(e) => setNewSchGrade(e.target.value)}
                                            >
                                                {allGrades.map((g) => (
                                                    <MenuItem key={g} value={g}>{g}</MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>

                                        <FormControl size="small" fullWidth>
                                            <InputLabel id="sch-day-label">Day</InputLabel>
                                            <Select
                                                labelId="sch-day-label"
                                                value={newSchDay}
                                                label="Day"
                                                onChange={(e) => setNewSchDay(e.target.value)}
                                            >
                                                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                                                    <MenuItem key={d} value={d}>{d}</MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>

                                        <TextField
                                            size="small"
                                            label="Start Time"
                                            placeholder="e.g. 8:00 AM"
                                            value={newSchStartTime}
                                            onChange={(e) => setNewSchStartTime(e.target.value)}
                                        />

                                        <TextField
                                            size="small"
                                            label="End Time"
                                            placeholder="e.g. 10:00 AM"
                                            value={newSchEndTime}
                                            onChange={(e) => setNewSchEndTime(e.target.value)}
                                        />

                                        <TextField
                                            size="small"
                                            label="Start Date"
                                            type="date"
                                            InputLabelProps={{ shrink: true }}
                                            value={newSchStartDate}
                                            onChange={(e) => setNewSchStartDate(e.target.value)}
                                        />
                                    </Box>

                                    <Button
                                        variant="contained"
                                        startIcon={<AddIcon />}
                                        onClick={handleAddSchedule}
                                        sx={{
                                            mt: 2.2,
                                            borderRadius: '12px',
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            px: 3,
                                            bgcolor: accent,
                                            boxShadow: `0 6px 16px ${alpha(accent, 0.3)}`
                                        }}
                                    >
                                        Add Schedule
                                    </Button>
                                </Box>
                            </Box>
                        </motion.div>
                    )}

                    {/* ══ VIEW 3: STATS & GRADE BREAKDOWN ══ */}
                    {!showEditSubject && !showScheduleEditor && (
                        <motion.div
                            key={`stats-view-${selectedMonth}`}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.25, ease: FLUID_EASE }}
                        >
                            {loading ? (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 10, gap: 2 }}>
                                    <CircularProgress size={44} thickness={4} sx={{ color: accent }} />
                                    <Typography variant="body2" color="text.secondary" fontWeight={600}>
                                        Loading {t(monthNames[selectedMonth])} breakdown...
                                    </Typography>
                                </Box>
                            ) : error ? (
                                <Box sx={{ py: 8, textAlign: 'center' }}>
                                    <Typography color="error" fontWeight={600}>{error}</Typography>
                                </Box>
                            ) : details.length === 0 ? (
                                <Box sx={{ py: 8, textAlign: 'center' }}>
                                    <Typography color="text.secondary" fontWeight={600}>{t('no_students')}</Typography>
                                </Box>
                            ) : (
                                <>
                                    {/* ── KPI Summary Strip ── */}
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, 1fr)' },
                                            gap: { xs: 1.2, sm: 2 },
                                            mb: { xs: 2, sm: 3 }
                                        }}
                                    >
                                        {[
                                            {
                                                label: t('total_students'),
                                                value: totalStudents.toLocaleString(),
                                                sub: `Across ${details.length} ${details.length === 1 ? 'grade' : 'grades'}`,
                                                color: '#3b82f6',
                                                icon: <GroupIcon sx={{ fontSize: { xs: 18, sm: 22 } }} />
                                            },
                                            {
                                                label: `${t('paid_count')}`,
                                                value: `${totalPaid}`,
                                                sub: `${collectionPct}% rate`,
                                                color: '#22c58b',
                                                icon: <PaidIcon sx={{ fontSize: { xs: 18, sm: 22 } }} />,
                                                progress: collectionPct
                                            },
                                            {
                                                label: t('collected_amount'),
                                                value: `LKR ${totalCollected.toLocaleString()}`,
                                                sub: `${t(monthNames[selectedMonth])}`,
                                                color: '#7c8cf8',
                                                icon: <TrendingUpIcon sx={{ fontSize: { xs: 18, sm: 22 } }} />
                                            },
                                            {
                                                label: 'Teacher (80%)',
                                                value: `LKR ${teacherShare.toLocaleString()}`,
                                                sub: `Inst: LKR ${instituteShare.toLocaleString()}`,
                                                color: '#f0a534',
                                                icon: <WalletIcon sx={{ fontSize: { xs: 18, sm: 22 } }} />
                                            }
                                        ].map((kpi, idx) => (
                                            <motion.div
                                                key={kpi.label}
                                                initial={{ opacity: 0, y: 12 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: idx * 0.04, duration: 0.28, ease: FLUID_EASE }}
                                                style={{ minWidth: 0 }}
                                            >
                                                <Box
                                                    sx={{
                                                        p: { xs: 1.4, sm: 2.2 },
                                                        height: '100%',
                                                        borderRadius: { xs: '14px', sm: '18px' },
                                                        bgcolor: isDark ? 'rgba(255,255,255,0.035)' : '#fff',
                                                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`,
                                                        boxShadow: isDark ? 'none' : '0 4px 20px rgba(15,23,42,0.04)',
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        justifyContent: 'space-between',
                                                        gap: { xs: 0.6, sm: 1 },
                                                        minWidth: 0
                                                    }}
                                                >
                                                    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 0.8 }}>
                                                        <Box sx={{ minWidth: 0 }}>
                                                            <Typography
                                                                variant="caption"
                                                                sx={{
                                                                    color: 'text.secondary',
                                                                    fontWeight: 700,
                                                                    fontSize: { xs: '0.62rem', sm: '0.7rem' },
                                                                    textTransform: 'uppercase',
                                                                    letterSpacing: '0.04em',
                                                                    display: 'block',
                                                                    lineHeight: 1.25
                                                                }}
                                                            >
                                                                {kpi.label}
                                                            </Typography>
                                                            <Typography
                                                                variant="h5"
                                                                sx={{
                                                                    fontWeight: 800,
                                                                    mt: 0.35,
                                                                    color: 'text.primary',
                                                                    fontSize: { xs: '0.95rem', sm: '1.25rem', lg: '1.4rem' },
                                                                    lineHeight: 1.2,
                                                                    wordBreak: 'break-word'
                                                                }}
                                                            >
                                                                {kpi.value}
                                                            </Typography>
                                                        </Box>
                                                        <Avatar
                                                            sx={{
                                                                width: { xs: 30, sm: 40 },
                                                                height: { xs: 30, sm: 40 },
                                                                borderRadius: { xs: '9px', sm: '12px' },
                                                                bgcolor: alpha(kpi.color, 0.14),
                                                                color: kpi.color,
                                                                flexShrink: 0
                                                            }}
                                                        >
                                                            {kpi.icon}
                                                        </Avatar>
                                                    </Box>

                                                    <Box>
                                                        {kpi.progress !== undefined && (
                                                            <Box sx={{ mb: 0.6 }}>
                                                                <AnimatedBar pct={kpi.progress} color={kpi.color} height={5} />
                                                            </Box>
                                                        )}
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            fontWeight={600}
                                                            sx={{ fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.25 }}
                                                        >
                                                            {kpi.sub}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                            </motion.div>
                                        ))}
                                    </Box>

                                    {/* ── Spacious Grade Breakdown Table ── */}
                                    <Box
                                        sx={{
                                            borderRadius: '20px',
                                            overflow: 'hidden',
                                            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                                            boxShadow: isDark ? 'none' : '0 8px 28px rgba(15,23,42,0.04)'
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                px: { xs: 2.5, sm: 3 },
                                                py: 2,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                flexWrap: 'wrap',
                                                gap: 1,
                                                borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)'}`
                                            }}
                                        >
                                            <Box>
                                                <Typography variant="subtitle1" fontWeight={800}>
                                                    {t('grade_breakdown')}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Click any grade row to inspect student roster & attendance
                                                </Typography>
                                            </Box>
                                            {fetchingStudents && (
                                                <Chip
                                                    icon={<CircularProgress size={12} />}
                                                    label="Loading roster..."
                                                    size="small"
                                                    sx={{ fontWeight: 600 }}
                                                />
                                            )}
                                        </Box>

                                        {/* ── Mobile Grade Breakdown Cards (tap to view roster) ── */}
                                        <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', gap: 1.2, p: 1.5 }}>
                                            {details.map((row) => {
                                                const rowCollected = row.collectedAmount !== undefined ? row.collectedAmount : (row.paidStudents * subjectFee);
                                                const rowPct = subjectFeeType === 'daily'
                                                    ? (row.totalStudents * subjectClassDaysCount > 0 ? Math.round((row.paidStudents / (row.totalStudents * subjectClassDaysCount)) * 100) : 0)
                                                    : (row.totalStudents > 0 ? Math.round((row.paidStudents / row.totalStudents) * 100) : 0);
                                                const statusColor = rowPct >= 80 ? '#22c58b' : rowPct >= 45 ? '#f0a534' : '#ef4444';

                                                return (
                                                    <Box
                                                        key={row.grade}
                                                        onClick={() => handleGradeClick(row.grade)}
                                                        sx={{
                                                            p: 1.6,
                                                            borderRadius: '14px',
                                                            bgcolor: isDark ? 'rgba(255,255,255,0.035)' : '#f8fafc',
                                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`,
                                                            cursor: 'pointer',
                                                            '&:active': { transform: 'scale(0.99)', bgcolor: alpha(accent, 0.08) }
                                                        }}
                                                    >
                                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1, minWidth: 0 }}>
                                                                <Avatar
                                                                    sx={{
                                                                        width: 34,
                                                                        height: 34,
                                                                        borderRadius: '10px',
                                                                        bgcolor: alpha(accent, 0.14),
                                                                        color: accent,
                                                                        flexShrink: 0
                                                                    }}
                                                                >
                                                                    <ClassIcon sx={{ fontSize: 17 }} />
                                                                </Avatar>
                                                                <Box sx={{ minWidth: 0 }}>
                                                                    <Typography variant="body2" fontWeight={800} color="text.primary" noWrap>
                                                                        {row.grade}
                                                                    </Typography>
                                                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                                        {row.totalStudents} {row.totalStudents === 1 ? 'student' : 'students'}
                                                                    </Typography>
                                                                </Box>
                                                            </Box>

                                                            <Chip
                                                                label={subjectFeeType === 'daily' ? `${row.paidStudents} days` : `${row.paidStudents} / ${row.totalStudents}`}
                                                                size="small"
                                                                sx={{
                                                                    height: 24,
                                                                    fontWeight: 800,
                                                                    fontSize: '0.72rem',
                                                                    borderRadius: '99px',
                                                                    bgcolor: row.paidStudents > 0 ? alpha(statusColor, 0.14) : alpha('#94a3b8', 0.14),
                                                                    color: row.paidStudents > 0 ? statusColor : 'text.secondary',
                                                                    border: `1px solid ${row.paidStudents > 0 ? alpha(statusColor, 0.25) : 'transparent'}`,
                                                                    flexShrink: 0
                                                                }}
                                                            />
                                                        </Box>

                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.1 }}>
                                                            <Box sx={{ flex: 1 }}>
                                                                <AnimatedBar pct={rowPct} color={statusColor} height={6} />
                                                            </Box>
                                                            <Typography variant="caption" fontWeight={800} sx={{ color: statusColor, minWidth: 34, textAlign: 'right' }}>
                                                                {rowPct}%
                                                            </Typography>
                                                        </Box>

                                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 0.8, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}` }}>
                                                            <Typography variant="body2" fontWeight={800} sx={{ color: rowCollected > 0 ? 'primary.main' : 'text.secondary' }}>
                                                                LKR {rowCollected.toLocaleString()}
                                                            </Typography>
                                                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, px: 1.2, py: 0.35, borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700, color: accent, bgcolor: alpha(accent, 0.1) }}>
                                                                View Roster
                                                                <ArrowIcon sx={{ fontSize: '9px !important' }} />
                                                            </Box>
                                                        </Box>
                                                    </Box>
                                                );
                                            })}

                                            {/* Mobile Total Card */}
                                            <Box
                                                sx={{
                                                    p: 1.6,
                                                    borderRadius: '14px',
                                                    bgcolor: isDark ? alpha('#22c58b', 0.1) : alpha('#22c58b', 0.09),
                                                    border: `1px solid ${alpha('#22c58b', 0.25)}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1
                                                }}
                                            >
                                                <Box>
                                                    <Typography variant="caption" fontWeight={800} sx={{ color: '#22c58b', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                                                        {t('total')} ({totalPaid}/{totalStudents} • {collectionPct}%)
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                        Teacher 80%: LKR {teacherShare.toLocaleString()}
                                                    </Typography>
                                                </Box>
                                                <Typography variant="body1" fontWeight={900} sx={{ color: '#22c58b', whiteSpace: 'nowrap' }}>
                                                    LKR {totalCollected.toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        {/* ── Desktop Grade Breakdown Table ── */}
                                        <TableContainer sx={{ display: { xs: 'none', sm: 'block' }, overflowX: 'auto' }}>
                                            <Table sx={{ minWidth: 680 }}>
                                                <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(241,245,249,0.85)' }}>
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', pl: 3 }}>
                                                            {t('grade')}
                                                        </TableCell>
                                                        <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
                                                            {t('total_students')}
                                                        </TableCell>
                                                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', minWidth: 180 }}>
                                                            Collection Progress
                                                        </TableCell>
                                                        <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
                                                            {t('paid_count')} ({t(monthNames[selectedMonth])})
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
                                                            {t('collected_amount')}
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', pr: 3, width: 110 }}>
                                                            Roster
                                                        </TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {details.map((row, idx) => {
                                                        const rowCollected = row.collectedAmount !== undefined ? row.collectedAmount : (row.paidStudents * subjectFee);
                                                        const rowPct = subjectFeeType === 'daily'
                                                            ? (row.totalStudents * subjectClassDaysCount > 0 ? Math.round((row.paidStudents / (row.totalStudents * subjectClassDaysCount)) * 100) : 0)
                                                            : (row.totalStudents > 0 ? Math.round((row.paidStudents / row.totalStudents) * 100) : 0);
                                                        const statusColor = rowPct >= 80 ? '#22c58b' : rowPct >= 45 ? '#f0a534' : '#ef4444';

                                                        return (
                                                            <TableRow
                                                                component={motion.tr}
                                                                key={row.grade}
                                                                initial={{ opacity: 0, x: -12 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ delay: 0.08 + idx * 0.04, duration: 0.3, ease: FLUID_EASE }}
                                                                hover
                                                                onClick={() => handleGradeClick(row.grade)}
                                                                sx={{
                                                                    cursor: 'pointer',
                                                                    transition: 'background-color 0.18s ease',
                                                                    '&:hover': {
                                                                        bgcolor: isDark ? alpha(accent, 0.09) : alpha(accent, 0.045),
                                                                        '& .roster-arrow': { transform: 'translateX(3px)', opacity: 1 }
                                                                    },
                                                                    '& td': { py: 1.75 }
                                                                }}
                                                            >
                                                                <TableCell sx={{ pl: 3, whiteSpace: 'nowrap' }}>
                                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                                        <Avatar
                                                                            sx={{
                                                                                width: 36,
                                                                                height: 36,
                                                                                borderRadius: '11px',
                                                                                bgcolor: alpha(accent, 0.12),
                                                                                color: accent
                                                                            }}
                                                                        >
                                                                            <ClassIcon sx={{ fontSize: 18 }} />
                                                                        </Avatar>
                                                                        <Typography variant="body2" fontWeight={700} color="text.primary" sx={{ whiteSpace: 'nowrap' }}>
                                                                            {row.grade}
                                                                        </Typography>
                                                                    </Box>
                                                                </TableCell>

                                                                <TableCell align="center">
                                                                    <Typography variant="body2" fontWeight={700} color="text.primary">
                                                                        {row.totalStudents}
                                                                    </Typography>
                                                                </TableCell>

                                                                <TableCell>
                                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                                        <Box sx={{ flex: 1 }}>
                                                                            <AnimatedBar pct={rowPct} color={statusColor} height={7} />
                                                                        </Box>
                                                                        <Typography variant="caption" fontWeight={800} sx={{ color: statusColor, minWidth: 34, textAlign: 'right' }}>
                                                                            {rowPct}%
                                                                        </Typography>
                                                                    </Box>
                                                                </TableCell>

                                                                <TableCell align="center">
                                                                    <Chip
                                                                        label={subjectFeeType === 'daily' ? `${row.paidStudents} days` : `${row.paidStudents} / ${row.totalStudents}`}
                                                                        size="small"
                                                                        sx={{
                                                                            fontWeight: 800,
                                                                            fontSize: '0.75rem',
                                                                            borderRadius: '99px',
                                                                            px: 0.6,
                                                                            bgcolor: row.paidStudents > 0 ? alpha(statusColor, 0.14) : alpha('#94a3b8', 0.14),
                                                                            color: row.paidStudents > 0 ? statusColor : 'text.secondary',
                                                                            border: `1px solid ${row.paidStudents > 0 ? alpha(statusColor, 0.25) : 'transparent'}`
                                                                        }}
                                                                    />
                                                                </TableCell>

                                                                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                                    <Typography variant="body2" fontWeight={800} sx={{ color: rowCollected > 0 ? 'primary.main' : 'text.secondary' }}>
                                                                        LKR {rowCollected.toLocaleString()}
                                                                    </Typography>
                                                                </TableCell>

                                                                <TableCell align="right" sx={{ pr: 3, whiteSpace: 'nowrap' }}>
                                                                    <Tooltip title="View students">
                                                                        <Box
                                                                            sx={{
                                                                                display: 'inline-flex',
                                                                                alignItems: 'center',
                                                                                gap: 0.5,
                                                                                px: 1.4,
                                                                                py: 0.5,
                                                                                borderRadius: '10px',
                                                                                fontSize: '0.76rem',
                                                                                fontWeight: 700,
                                                                                color: accent,
                                                                                bgcolor: alpha(accent, 0.08)
                                                                            }}
                                                                        >
                                                                            View
                                                                            <ArrowIcon
                                                                                className="roster-arrow"
                                                                                sx={{
                                                                                    fontSize: '10px !important',
                                                                                    opacity: 0.75,
                                                                                    transition: 'transform 0.2s ease, opacity 0.2s ease'
                                                                                }}
                                                                            />
                                                                        </Box>
                                                                    </Tooltip>
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}

                                                    {/* Totals Footer Row */}
                                                    <TableRow
                                                        sx={{
                                                            bgcolor: isDark ? alpha('#22c58b', 0.08) : alpha('#22c58b', 0.07),
                                                            '& td': { py: 2, borderBottom: 0 }
                                                        }}
                                                    >
                                                        <TableCell sx={{ pl: 3, fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
                                                            {t('total')}
                                                        </TableCell>
                                                        <TableCell align="center" sx={{ fontWeight: 800, fontSize: '0.95rem', color: 'text.primary' }}>
                                                            {totalStudents}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                                <Box sx={{ flex: 1 }}>
                                                                    <AnimatedBar pct={collectionPct} color="#22c58b" height={8} />
                                                                </Box>
                                                                <Typography variant="caption" fontWeight={800} sx={{ color: '#22c58b', minWidth: 34, textAlign: 'right' }}>
                                                                    {collectionPct}%
                                                                </Typography>
                                                            </Box>
                                                        </TableCell>
                                                        <TableCell align="center" sx={{ fontWeight: 800, fontSize: '0.92rem', color: '#22c58b' }}>
                                                            {totalPaid}
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 900, fontSize: '1rem', color: '#22c58b', whiteSpace: 'nowrap' }}>
                                                            LKR {totalCollected.toLocaleString()}
                                                        </TableCell>
                                                        <TableCell sx={{ pr: 3 }} />
                                                    </TableRow>
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </Box>
                                </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </DialogContent>

            {/* ── Clean Footer Bar ── */}
            <DialogActions
                sx={{
                    flexShrink: 0,
                    px: { xs: 1.5, sm: 4 },
                    py: { xs: 1.25, sm: 2 },
                    pb: { xs: 'calc(10px + env(safe-area-inset-bottom, 0px))', sm: 2 },
                    borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`,
                    bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#fff',
                    justifyContent: { xs: 'stretch', sm: 'space-between' },
                    flexWrap: 'wrap',
                    gap: { xs: 1, sm: 1.5 }
                }}
            >
                <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                    {activeView === 'stats' && details.length > 0
                        ? `Institute Share (20%): LKR ${instituteShare.toLocaleString()}  •  Teacher Payout (80%): LKR ${teacherShare.toLocaleString()}`
                        : `EduFlex Subject Management`}
                </Typography>

                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        width: { xs: '100%', sm: 'auto' },
                        gap: { xs: 1, sm: 1.2 },
                        flexWrap: { xs: 'nowrap', sm: 'wrap' }
                    }}
                >
                    {!showEditSubject && (
                        <>
                            {!isMobile && (
                                <Button
                                    onClick={() => setShowScheduleEditor(!showScheduleEditor)}
                                    variant="outlined"
                                    startIcon={showScheduleEditor ? <StatsIcon /> : <ScheduleIcon />}
                                    sx={{
                                        borderRadius: '12px',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        px: 2.2,
                                        borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.16)'
                                    }}
                                >
                                    {showScheduleEditor ? "Show Student Stats" : "Manage Grade Associations"}
                                </Button>
                            )}

                            <Button
                                onClick={handleDownloadImage}
                                variant="outlined"
                                startIcon={exporting === 'image' ? <CircularProgress size={16} color="inherit" /> : <ImageIcon />}
                                disabled={details.length === 0 || showScheduleEditor || Boolean(exporting)}
                                sx={{
                                    flex: { xs: 1, sm: 'none' },
                                    borderRadius: '12px',
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: { xs: '0.8rem', sm: '0.875rem' },
                                    px: { xs: 1.2, sm: 2.2 },
                                    py: { xs: 0.9, sm: 0.85 },
                                    borderColor: alpha(accent, 0.45),
                                    color: accent,
                                    whiteSpace: 'nowrap',
                                    '&:hover': {
                                        borderColor: accent,
                                        bgcolor: alpha(accent, 0.08)
                                    }
                                }}
                            >
                                {exporting === 'image' ? 'Saving...' : (isMobile ? 'Image' : 'Download Image')}
                            </Button>

                            <Button
                                onClick={handleDownloadPDF}
                                variant="contained"
                                startIcon={exporting === 'pdf' ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
                                disabled={details.length === 0 || showScheduleEditor || Boolean(exporting)}
                                sx={{
                                    flex: { xs: 1, sm: 'none' },
                                    borderRadius: '12px',
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: { xs: '0.8rem', sm: '0.875rem' },
                                    px: { xs: 1.2, sm: 2.5 },
                                    py: { xs: 0.9, sm: 0.85 },
                                    bgcolor: accent,
                                    whiteSpace: 'nowrap',
                                    boxShadow: `0 6px 18px ${alpha(accent, 0.35)}`,
                                    '&:hover': { bgcolor: accent, filter: 'brightness(0.94)' }
                                }}
                            >
                                {exporting === 'pdf' ? 'Saving...' : (isMobile ? 'PDF' : t('download_pdf'))}
                            </Button>
                        </>
                    )}

                    <Button
                        onClick={onClose}
                        sx={{
                            display: { xs: showEditSubject ? 'inline-flex' : 'none', sm: 'inline-flex' },
                            width: { xs: showEditSubject ? '100%' : 'auto', sm: 'auto' },
                            borderRadius: '12px',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.2,
                            color: 'text.secondary'
                        }}
                    >
                        {t('close')}
                    </Button>
                </Box>
            </DialogActions>

            {/* ── Off-Screen Pixel-Faithful Snapshot for PNG & PDF Export ── */}
            {open && details.length > 0 && (
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'fixed',
                        left: 0,
                        top: 0,
                        width: 0,
                        height: 0,
                        overflow: 'hidden',
                        pointerEvents: 'none',
                        zIndex: -1
                    }}
                >
                    <Box
                        ref={exportRef}
                        sx={{
                            position: 'absolute',
                            left: -10000,
                            top: 0,
                            width: 1080,
                            bgcolor: isDark ? '#0c1222' : '#f8fafc',
                            borderRadius: '26px',
                            overflow: 'hidden',
                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)'}`,
                            fontFamily: theme.typography.fontFamily
                        }}
                    >
                        {/* Snapshot Hero Header Banner */}
                        <Box
                            sx={{
                                position: 'relative',
                                overflow: 'hidden',
                                px: 4.5,
                                pt: 4,
                                pb: 3.5,
                                borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`
                            }}
                        >
                            <img
                                src={subjectModalBg}
                                alt=""
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    objectPosition: 'center bottom',
                                    opacity: isDark ? 0.24 : 0.94
                                }}
                            />
                            <Box
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: isDark
                                        ? `linear-gradient(135deg, ${alpha('#0b1224', 0.90)} 0%, ${alpha('#0f172a', 0.78)} 55%, ${alpha(accent, 0.18)} 100%)`
                                        : `linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.68) 55%, ${alpha(accent, 0.14)} 100%)`
                                }}
                            />

                            <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                                    <Avatar
                                        sx={{
                                            width: 68,
                                            height: 68,
                                            borderRadius: '20px',
                                            background: `linear-gradient(135deg, ${accent}, ${alpha(accent, 0.74)})`,
                                            color: '#fff',
                                            fontWeight: 800,
                                            fontSize: '1.5rem',
                                            border: '2.5px solid rgba(255,255,255,0.75)',
                                            boxShadow: `0 12px 26px ${alpha(accent, 0.35)}`
                                        }}
                                    >
                                        {subjectInitials}
                                    </Avatar>

                                    <Box>
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '0.68rem',
                                                letterSpacing: '0.09em',
                                                textTransform: 'uppercase',
                                                color: accent,
                                                display: 'block',
                                                mb: 0.3
                                            }}
                                        >
                                            EduFlex Institute OS • Grade Breakdown Report
                                        </Typography>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                            <Typography variant="h4" sx={{ fontWeight: 800, fontSize: '2rem', color: 'text.primary', lineHeight: 1.15 }}>
                                                {subjectName}
                                            </Typography>
                                            {teacherName && (
                                                <Chip
                                                    icon={<SchoolIcon sx={{ fontSize: '15px !important' }} />}
                                                    label={teacherName}
                                                    size="small"
                                                    sx={{
                                                        fontWeight: 700,
                                                        borderRadius: '10px',
                                                        bgcolor: alpha(accent, isDark ? 0.24 : 0.12),
                                                        color: isDark ? '#fff' : accent,
                                                        border: `1px solid ${alpha(accent, 0.28)}`
                                                    }}
                                                />
                                            )}
                                        </Box>
                                        <Box sx={{ mt: 1 }}>
                                            <Chip
                                                icon={<PaymentsIcon sx={{ fontSize: '14px !important' }} />}
                                                label={`LKR ${subjectFee.toLocaleString()} • ${subjectFeeType === 'daily' ? `Day Fee (${subjectClassDaysCount} days)` : 'Monthly Fee'}`}
                                                size="small"
                                                sx={{
                                                    fontWeight: 600,
                                                    fontSize: '0.78rem',
                                                    borderRadius: '8px',
                                                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)',
                                                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)'}`
                                                }}
                                            />
                                        </Box>
                                    </Box>
                                </Box>

                                {/* Month & Date Card */}
                                <Box
                                    sx={{
                                        px: 2.5,
                                        py: 1.8,
                                        borderRadius: '16px',
                                        minWidth: 190,
                                        bgcolor: isDark ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.92)',
                                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)'}`,
                                        boxShadow: '0 8px 24px rgba(15,23,42,0.06)'
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.6 }}>
                                        <CalendarMonthIcon sx={{ color: accent, fontSize: 19 }} />
                                        <Typography variant="subtitle1" fontWeight={800} color="text.primary">
                                            {getTranslatedMonth(selectedMonth, t)}
                                        </Typography>
                                    </Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        {t('generated_on')}: {formatDate(new Date(), currentLang)}
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>

                        {/* Snapshot Body */}
                        <Box sx={{ p: 4 }}>
                            {/* 4 KPI Cards */}
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2.2, mb: 3.5 }}>
                                {[
                                    {
                                        label: t('total_students'),
                                        value: totalStudents.toLocaleString(),
                                        sub: `Across ${details.length} ${details.length === 1 ? 'grade' : 'grades'}`,
                                        color: '#3b82f6',
                                        icon: <GroupIcon />
                                    },
                                    {
                                        label: `${t('paid_count')} (${t(monthNames[selectedMonth])})`,
                                        value: `${totalPaid}`,
                                        sub: `${collectionPct}% collection rate`,
                                        color: '#22c58b',
                                        icon: <PaidIcon />,
                                        progress: collectionPct
                                    },
                                    {
                                        label: t('collected_amount'),
                                        value: `LKR ${totalCollected.toLocaleString()}`,
                                        sub: `Gross for ${t(monthNames[selectedMonth])}`,
                                        color: '#7c8cf8',
                                        icon: <TrendingUpIcon />
                                    },
                                    {
                                        label: 'Teacher Share (80%)',
                                        value: `LKR ${teacherShare.toLocaleString()}`,
                                        sub: `Institute 20%: LKR ${instituteShare.toLocaleString()}`,
                                        color: '#f0a534',
                                        icon: <WalletIcon />
                                    }
                                ].map((kpi) => (
                                    <Box
                                        key={kpi.label}
                                        sx={{
                                            p: 2.4,
                                            borderRadius: '18px',
                                            bgcolor: isDark ? 'rgba(255,255,255,0.035)' : '#fff',
                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'}`,
                                            boxShadow: isDark ? 'none' : '0 4px 20px rgba(15,23,42,0.04)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            gap: 1.2
                                        }}
                                    >
                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                                            <Box>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 700,
                                                        fontSize: '0.7rem',
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.05em'
                                                    }}
                                                >
                                                    {kpi.label}
                                                </Typography>
                                                <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.4, color: 'text.primary', fontSize: '1.45rem', lineHeight: 1.15, whiteSpace: 'nowrap' }}>
                                                    {kpi.value}
                                                </Typography>
                                            </Box>
                                            <Avatar sx={{ width: 42, height: 42, borderRadius: '12px', bgcolor: alpha(kpi.color, 0.14), color: kpi.color }}>
                                                {kpi.icon}
                                            </Avatar>
                                        </Box>
                                        <Box>
                                            {kpi.progress !== undefined && (
                                                <Box sx={{ width: '100%', height: 6, borderRadius: 99, bgcolor: alpha(kpi.color, 0.15), overflow: 'hidden', mb: 0.8 }}>
                                                    <Box sx={{ width: `${Math.min(Math.max(kpi.progress, 0), 100)}%`, height: '100%', borderRadius: 99, bgcolor: kpi.color }} />
                                                </Box>
                                            )}
                                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                                {kpi.sub}
                                            </Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>

                            {/* Full Grade Breakdown Table (NO scroll clipping!) */}
                            <Box
                                sx={{
                                    borderRadius: '20px',
                                    overflow: 'hidden',
                                    bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                                    boxShadow: isDark ? 'none' : '0 8px 28px rgba(15,23,42,0.04)'
                                }}
                            >
                                <Box
                                    sx={{
                                        px: 3.5,
                                        py: 2.2,
                                        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)'}`
                                    }}
                                >
                                    <Typography variant="subtitle1" fontWeight={800} color="text.primary">
                                        {t('grade_breakdown')}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Complete enrollment & fee collection breakdown for {getTranslatedMonth(selectedMonth, t)}
                                    </Typography>
                                </Box>

                                <Table>
                                    <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(241,245,249,0.85)' }}>
                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', pl: 3.5 }}>
                                                {t('grade')}
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
                                                {t('total_students')}
                                            </TableCell>
                                            <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', width: 250 }}>
                                                Collection Progress
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
                                                {t('paid_count')} ({t(monthNames[selectedMonth])})
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.73rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary', pr: 3.5 }}>
                                                {t('collected_amount')}
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {details.map((row) => {
                                            const rowCollected = row.collectedAmount !== undefined ? row.collectedAmount : (row.paidStudents * subjectFee);
                                            const rowPct = subjectFeeType === 'daily'
                                                ? (row.totalStudents * subjectClassDaysCount > 0 ? Math.round((row.paidStudents / (row.totalStudents * subjectClassDaysCount)) * 100) : 0)
                                                : (row.totalStudents > 0 ? Math.round((row.paidStudents / row.totalStudents) * 100) : 0);
                                            const statusColor = rowPct >= 80 ? '#22c58b' : rowPct >= 45 ? '#f0a534' : '#ef4444';

                                            return (
                                                <TableRow key={row.grade} sx={{ '& td': { py: 1.75 } }}>
                                                    <TableCell sx={{ pl: 3.5, whiteSpace: 'nowrap' }}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                            <Avatar sx={{ width: 34, height: 34, borderRadius: '10px', bgcolor: alpha(accent, 0.12), color: accent }}>
                                                                <ClassIcon sx={{ fontSize: 17 }} />
                                                            </Avatar>
                                                            <Typography variant="body2" fontWeight={700} color="text.primary">
                                                                {row.grade}
                                                            </Typography>
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell align="center" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                        {row.totalStudents}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                            <Box sx={{ flex: 1, height: 7, borderRadius: 99, bgcolor: alpha(statusColor, 0.14), overflow: 'hidden' }}>
                                                                <Box sx={{ width: `${Math.min(Math.max(rowPct, 0), 100)}%`, height: '100%', borderRadius: 99, bgcolor: statusColor }} />
                                                            </Box>
                                                            <Typography variant="caption" fontWeight={800} sx={{ color: statusColor, minWidth: 36, textAlign: 'right' }}>
                                                                {rowPct}%
                                                            </Typography>
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell align="center">
                                                        <Chip
                                                            label={subjectFeeType === 'daily' ? `${row.paidStudents} days` : `${row.paidStudents} / ${row.totalStudents}`}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 800,
                                                                fontSize: '0.76rem',
                                                                borderRadius: '99px',
                                                                px: 0.6,
                                                                bgcolor: row.paidStudents > 0 ? alpha(statusColor, 0.14) : alpha('#94a3b8', 0.14),
                                                                color: row.paidStudents > 0 ? statusColor : 'text.secondary',
                                                                border: `1px solid ${row.paidStudents > 0 ? alpha(statusColor, 0.28) : 'transparent'}`
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ pr: 3.5, whiteSpace: 'nowrap', fontWeight: 800, color: rowCollected > 0 ? 'primary.main' : 'text.secondary' }}>
                                                        LKR {rowCollected.toLocaleString()}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}

                                        {/* Total Row */}
                                        <TableRow sx={{ bgcolor: isDark ? alpha('#22c58b', 0.09) : alpha('#22c58b', 0.08), '& td': { py: 2, borderBottom: 0 } }}>
                                            <TableCell sx={{ pl: 3.5, fontWeight: 800, fontSize: '0.92rem', color: 'text.primary' }}>
                                                {t('total')}
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 800, fontSize: '0.95rem', color: 'text.primary' }}>
                                                {totalStudents}
                                            </TableCell>
                                            <TableCell>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                    <Box sx={{ flex: 1, height: 8, borderRadius: 99, bgcolor: alpha('#22c58b', 0.18), overflow: 'hidden' }}>
                                                        <Box sx={{ width: `${Math.min(Math.max(collectionPct, 0), 100)}%`, height: '100%', borderRadius: 99, bgcolor: '#22c58b' }} />
                                                    </Box>
                                                    <Typography variant="caption" fontWeight={800} sx={{ color: '#22c58b', minWidth: 36, textAlign: 'right' }}>
                                                        {collectionPct}%
                                                    </Typography>
                                                </Box>
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 800, fontSize: '0.92rem', color: '#22c58b' }}>
                                                {totalPaid}
                                            </TableCell>
                                            <TableCell align="right" sx={{ pr: 3.5, fontWeight: 900, fontSize: '1.02rem', color: '#22c58b', whiteSpace: 'nowrap' }}>
                                                LKR {totalCollected.toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </Box>

                            {/* Payment Summary Strip */}
                            <Box
                                sx={{
                                    mt: 3,
                                    px: 3.5,
                                    py: 2.2,
                                    borderRadius: '18px',
                                    bgcolor: isDark ? 'rgba(255,255,255,0.035)' : '#fff',
                                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 2
                                }}
                            >
                                <Box>
                                    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        {t('payment_summary')} • 80 / 20 Split
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600} color="text.secondary" sx={{ mt: 0.3 }}>
                                        {t('total_collected')}: <strong style={{ color: isDark ? '#fff' : '#0f172a' }}>LKR {totalCollected.toLocaleString()}</strong>
                                        {'  •  '}
                                        {t('institute_share')}: <strong style={{ color: '#ef4444' }}>- LKR {instituteShare.toLocaleString()}</strong>
                                    </Typography>
                                </Box>

                                <Box
                                    sx={{
                                        px: 3,
                                        py: 1.2,
                                        borderRadius: '14px',
                                        bgcolor: alpha('#22c58b', 0.12),
                                        border: `1px solid ${alpha('#22c58b', 0.3)}`,
                                        textAlign: 'right'
                                    }}
                                >
                                    <Typography variant="caption" fontWeight={800} sx={{ color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', lineHeight: 1.1 }}>
                                        {t('amount_to_pay')}
                                    </Typography>
                                    <Typography variant="h6" fontWeight={900} sx={{ color: '#15803d', lineHeight: 1.25 }}>
                                        LKR {teacherShare.toLocaleString()}
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>
                    </Box>
                </Box>
            )}

            <StudentListDialog
                open={studentListOpen}
                onClose={() => setStudentListOpen(false)}
                classData={selectedGradeData}
            />
        </Dialog>
    );
}

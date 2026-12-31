import React, { useState, useEffect } from 'react';
import {
    Container, Box, Typography, Button, Card, Avatar, Chip, Tooltip,
    IconButton, alpha, useTheme, useMediaQuery, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, MenuItem, Select, FormControl, InputLabel, CircularProgress, Alert, Snackbar,
    InputAdornment, Checkbox, ListItemText
} from '@mui/material';
import {
    Person, AutoAwesome, School, FileDownload, Share, CheckCircle, Edit, Delete,
    AddCircleOutline, CloudUpload, ArrowBack, VpnKey, Visibility, VisibilityOff, ContentCopy, Lock,
    Search, Close
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import axios from 'axios';
import API_BASE_URL from '../config';
import TeacherPaymentDialog from '../components/TeacherPaymentDialog';
import { useNavigate } from 'react-router-dom';

/* ─── Palettes ─── */
const PALETTES = [
    { from: '#ff5c7c', to: '#ff3d6b' }, // Coral / Rose
    { from: '#6c5fff', to: '#7c8cf8' }, // Indigo / Violet
    { from: '#00d4a0', to: '#14b8a6' }, // Emerald / Teal
    { from: '#ffb84d', to: '#f97316' }, // Amber / Orange
    { from: '#00cfff', to: '#5b8def' }, // Cyan / Indigo
    { from: '#7c8cf8', to: '#ec4899' }, // Purple / Pink
];
const DEFAULT_GRADES = [
    'Grade 01', 'Grade 02', 'Grade 03', 'Grade 04', 'Grade 05',
    'Grade 06', 'Grade 07', 'Grade 08', 'Grade 09', 'Grade 10', 'Grade 11'
];
const getPal = (i) => PALETTES[i % PALETTES.length];
const getTeacherSubjects = (teacher) => {
    const raw = [];
    if (Array.isArray(teacher?.assignedSubjects)) raw.push(...teacher.assignedSubjects);
    if (teacher?.assignedSubject) raw.push(teacher.assignedSubject);
    return Array.from(new Set(raw.map(s => (typeof s === 'string' ? s.trim() : '')).filter(Boolean)));
};

export default function Teachers() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const navigate = useNavigate();
    const isDark = theme.palette.mode === 'dark';

    const [teachers, setTeachers] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [grades, setGrades] = useState(DEFAULT_GRADES);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    // Payment Dialog state
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [selectedTeacherForPayment, setSelectedTeacherForPayment] = useState(null);

    // Edit/Create Dialog state
    const [editorOpen, setEditorOpen] = useState(false);
    const [editorMode, setEditorMode] = useState('create'); // 'create' | 'edit'
    const [editingTeacherId, setEditingTeacherId] = useState(null);
    const [editorForm, setEditorForm] = useState({
        username: '',
        password: '',
        assignedSubjects: [],
        assignedGrades: [],
        description: '',
        image: ''
    });

    // Alert / Toast state
    const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
    const [copiedStates, setCopiedStates] = useState({});
    const [showPasswordStates, setShowPasswordStates] = useState({});
    const [copiedPassId, setCopiedPassId] = useState(null);
    const [showEditorPassword, setShowEditorPassword] = useState(false);

    const toggleShowPassword = (id) => setShowPasswordStates(prev => ({ ...prev, [id]: !prev[id] }));
    const copyPassword = (id, pass) => {
        navigator.clipboard.writeText(pass);
        setCopiedPassId(id);
        setTimeout(() => setCopiedPassId(null), 2000);
    };

    // Fetch teachers, subjects & grades on mount
    useEffect(() => {
        fetchTeachers();
        fetchSubjects();
        fetchGrades();
    }, []);

    const fetchTeachers = async () => {
        setLoading(true);
        setError('');
        try {
            const { data } = await axios.get(`${API_BASE_URL}/api/auth/teachers`);
            setTeachers(data);
        } catch (err) {
            console.error(err);
            setError('Failed to load teachers. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const fetchSubjects = async () => {
        try {
            const { data } = await axios.get(`${API_BASE_URL}/api/subjects`);
            setSubjects(data);
        } catch (err) {
            console.error('Failed to load subjects', err);
        }
    };

    const fetchGrades = async () => {
        try {
            const { data } = await axios.get(`${API_BASE_URL}/api/students/grades`);
            if (Array.isArray(data) && data.length > 0) {
                setGrades(data);
            }
        } catch (err) {
            console.error('Failed to load grades', err);
        }
    };

    const showToast = (message, severity = 'success') => {
        setToast({ open: true, message, severity });
    };

    const filteredTeachers = teachers.filter(teacher => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        const username = (teacher.username || '').toLowerCase();
        const subjectList = getTeacherSubjects(teacher).join(' ').toLowerCase();
        const gradeList = (Array.isArray(teacher.assignedGrades) ? teacher.assignedGrades : []).join(' ').toLowerCase();
        const desc = (teacher.description || '').toLowerCase();
        return username.includes(q) || subjectList.includes(q) || gradeList.includes(q) || desc.includes(q);
    });

    // Convert file to Base64
    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                showToast('Image size must be under 2MB', 'error');
                return;
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                setEditorForm(prev => ({ ...prev, image: reader.result }));
            };
            reader.onerror = (err) => {
                console.error(err);
                showToast('Error reading file', 'error');
            };
        }
    };

    // Open editor for creating
    const handleOpenCreate = () => {
        setEditorMode('create');
        setEditingTeacherId(null);
        setEditorForm({
            username: '',
            password: '',
            assignedSubjects: subjects[0]?.name ? [subjects[0].name] : [],
            assignedGrades: [],
            description: '',
            image: ''
        });
        setEditorOpen(true);
    };

    // Open editor for editing
    const handleOpenEdit = (teacher) => {
        setEditorMode('edit');
        setEditingTeacherId(teacher._id);
        setEditorForm({
            username: teacher.username || '',
            password: teacher.plainPassword || 'password',
            assignedSubjects: getTeacherSubjects(teacher),
            assignedGrades: Array.isArray(teacher.assignedGrades) ? teacher.assignedGrades : [],
            description: teacher.description || '',
            image: teacher.image || ''
        });
        setEditorOpen(true);
    };

    // Submit Create/Edit
    const handleEditorSubmit = async (e) => {
        e.preventDefault();
        if (!editorForm.username.trim()) {
            showToast('Teacher Name is required', 'error');
            return;
        }
        if (editorMode === 'create' && !editorForm.password) {
            showToast('Password is required for new accounts', 'error');
            return;
        }

        const payload = {
            username: editorForm.username.trim(),
            assignedSubjects: editorForm.assignedSubjects || [],
            assignedSubject: (editorForm.assignedSubjects || [])[0] || '',
            assignedGrades: editorForm.assignedGrades || [],
            description: editorForm.description,
            image: editorForm.image
        };

        try {
            if (editorMode === 'create') {
                await axios.post(`${API_BASE_URL}/api/auth/create-teacher`, {
                    ...payload,
                    password: editorForm.password
                });
                showToast('Teacher created successfully!');
            } else {
                if (editorForm.password) {
                    payload.password = editorForm.password;
                }
                await axios.put(`${API_BASE_URL}/api/auth/teachers/${editingTeacherId}`, payload);
                showToast('Teacher updated successfully!');
            }
            setEditorOpen(false);
            fetchTeachers();
        } catch (err) {
            console.error(err);
            showToast(err.response?.data?.message || 'Operation failed', 'error');
        }
    };

    // Delete Teacher
    const handleDeleteTeacher = async (id, name) => {
        if (window.confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
            try {
                await axios.delete(`${API_BASE_URL}/api/auth/teachers/${id}`);
                showToast('Teacher deleted successfully!');
                fetchTeachers();
            } catch (err) {
                console.error(err);
                showToast('Failed to delete teacher', 'error');
            }
        }
    };

    /* ─── Share Profile Card ─── */
    const downloadProfileImage = async (teacher, index) => {
        const src = teacher.image;
        if (!src) {
            // Generate initials avatar on canvas
            const canvas = document.createElement('canvas');
            canvas.width = 400; canvas.height = 400;
            const ctx = canvas.getContext('2d');
            const pal = getPal(index);
            const g = ctx.createLinearGradient(0, 0, 400, 400);
            g.addColorStop(0, pal.from); g.addColorStop(1, pal.to);
            ctx.fillStyle = g; ctx.fillRect(0, 0, 400, 400);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 160px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText((teacher.username || '??').slice(0, 2).toUpperCase(), 200, 200);
            const a = document.createElement('a');
            a.download = `${teacher.username || 'teacher'}-photo.png`;
            a.href = canvas.toDataURL('image/png');
            a.click();
            return;
        }

        if (src.startsWith('data:')) {
            const a = document.createElement('a');
            a.download = `${teacher.username || 'teacher'}-photo.png`;
            a.href = src;
            a.click();
            return;
        }

        try {
            const res = await fetch(src, { mode: 'cors' });
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.download = `${teacher.username || 'teacher'}-photo.${blob.type.split('/')[1] || 'jpg'}`;
            a.href = url; a.click();
            URL.revokeObjectURL(url);
        } catch {
            window.open(src, '_blank');
        }
    };

    const generateShareCard = async (teacher, index) => {
        const pal = getPal(index);
        const canvas = document.createElement('canvas');
        canvas.width = 600; canvas.height = 680;
        const ctx = canvas.getContext('2d');

        // BG
        ctx.fillStyle = '#0f0f1a';
        ctx.beginPath();
        ctx.roundRect(0, 0, 600, 680, 32);
        ctx.fill();

        // Header gradient
        const hg = ctx.createLinearGradient(0, 0, 600, 190);
        hg.addColorStop(0, pal.from); hg.addColorStop(1, pal.to);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.roundRect(0, 0, 600, 190, [32, 32, 0, 0]);
        ctx.fill();

        // Deco circle
        ctx.beginPath(); ctx.arc(545, 35, 85, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();

        // Avatar circle bg
        ctx.beginPath(); ctx.arc(300, 200, 68, 0, Math.PI * 2);
        ctx.fillStyle = '#1a1a2e'; ctx.fill();

        // Avatar image or initials
        const imgSrc = teacher.image;
        if (imgSrc) {
            await new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    ctx.save();
                    ctx.beginPath(); ctx.arc(300, 200, 63, 0, Math.PI * 2); ctx.clip();
                    ctx.drawImage(img, 237, 137, 126, 126);
                    ctx.restore(); resolve();
                };
                img.onerror = resolve;
                img.src = imgSrc;
            });
        } else {
            ctx.fillStyle = pal.from;
            ctx.font = 'bold 52px sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText((teacher.username || '??').slice(0, 2).toUpperCase(), 300, 200);
        }

        // Subject pill
        const teacherSubjects = getTeacherSubjects(teacher);
        const subj = teacherSubjects.length > 0 ? teacherSubjects.join(' • ') : 'General Subject';
        ctx.font = '500 16px sans-serif';
        ctx.textAlign = 'center';
        const sw = Math.min(520, ctx.measureText(subj).width + 30);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.roundRect((600 - sw) / 2, 285, sw, 30, 15);
        ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(subj, 300, 305);

        // Name
        ctx.fillStyle = '#f0f0f0'; ctx.font = 'bold 30px Georgia, serif';
        ctx.fillText(teacher.username || '', 300, 358);

        // Divider
        const dg = ctx.createLinearGradient(265, 0, 335, 0);
        dg.addColorStop(0, pal.from); dg.addColorStop(1, pal.to);
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.roundRect(265, 372, 70, 4, 2);
        ctx.fill();

        // Description
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '15px sans-serif'; ctx.textAlign = 'center';
        const desc = teacher.description || `Expert instructor in ${subj}.`;
        const words = desc.split(' ');
        let line = '', y = 408;
        for (const w of words) {
            const t = line + w + ' ';
            if (ctx.measureText(t).width > 480 && line) {
                ctx.fillText(line.trim(), 300, y); line = w + ' '; y += 25;
                if (y > 510) { ctx.fillText('...', 300, y); break; }
            } else line = t;
        }
        if (y <= 510) ctx.fillText(line.trim(), 300, y);

        // Footer
        ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, 610, 600, 70);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.font = '13px sans-serif';
        ctx.fillText('Expert Teacher · EduFlex Institute', 300, 650);

        return canvas.toDataURL('image/png');
    };

    const handleShareCard = async (teacher, index) => {
        const dataUrl = await generateShareCard(teacher, index);
        if (navigator.share) {
            try {
                const blob = await (await fetch(dataUrl)).blob();
                const file = new File([blob], `${teacher.username}-card.png`, { type: 'image/png' });
                await navigator.share({ title: teacher.username, files: [file] });
                return;
            } catch { /* fall back to download */ }
        }
        const a = document.createElement('a');
        a.download = `${teacher.username || 'teacher'}-card.png`;
        a.href = dataUrl; a.click();
        setCopiedStates(prev => ({ ...prev, [teacher._id]: true }));
        setTimeout(() => setCopiedStates(prev => ({ ...prev, [teacher._id]: false })), 2500);
    };

    return (
        <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 }, position: 'relative' }}>
            {/* Ambient glows */}
            <Box sx={{
                position: 'fixed', top: '15%', left: '5%', width: 500, height: 500,
                borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,95,255,0.08) 0%, transparent 70%)',
                pointerEvents: 'none', zIndex: 0
            }} />
            <Box sx={{
                position: 'fixed', bottom: '10%', right: '5%', width: 450, height: 450,
                borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,207,255,0.08) 0%, transparent 70%)',
                pointerEvents: 'none', zIndex: 0
            }} />

            <Box sx={{ position: 'relative', zIndex: 1 }}>
                {/* ── Page Header ── */}
                <Box sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    mb: 5, flexWrap: 'wrap', gap: 2, borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                    pb: 3
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <IconButton
                            onClick={() => navigate('/')}
                            sx={{
                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                borderRadius: 3, '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' }
                            }}
                        >
                            <ArrowBack />
                        </IconButton>
                        <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="h4" fontWeight={900} letterSpacing="-1px" sx={{
                                    fontFamily: "'Outfit', 'DM Sans', sans-serif",
                                    background: isDark ? 'linear-gradient(135deg, #fff 40%, #00cfff 100%)' : 'linear-gradient(135deg, #111827 40%, #6c5fff 100%)',
                                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
                                }}>
                                    Teachers Faculty
                                </Typography>
                                <AutoAwesome sx={{ color: '#ffb84d', fontSize: 22 }} />
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                Manage academic instructors, edit profile details, and process salary payments.
                            </Typography>
                        </Box>
                    </Box>

                    <Button
                        variant="contained"
                        onClick={handleOpenCreate}
                        startIcon={<AddCircleOutline />}
                        sx={{
                            width: { xs: '100%', sm: 'auto' },
                            borderRadius: '14px', textTransform: 'none', py: 1.4, px: 3,
                            fontWeight: 700, fontSize: '0.9rem',
                            background: 'linear-gradient(135deg, #6c5fff 0%, #7c8cf8 100%)',
                            boxShadow: '0 4px 20px rgba(108,95,255,0.3)',
                            '&:hover': { background: 'linear-gradient(135deg, #5b4feb 0%, #7c4bf2 100%)' }
                        }}
                    >
                        Add New Teacher
                    </Button>
                </Box>

                {/* ── Main Loading/Error states ── */}
                {loading ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 15, gap: 2 }}>
                        <CircularProgress thickness={4} size={50} sx={{ color: '#6c5fff' }} />
                        <Typography color="text.secondary" variant="body2">Loading teachers roster...</Typography>
                    </Box>
                ) : error ? (
                    <Box sx={{ py: 8 }}>
                        <Alert severity="error" variant="outlined" sx={{ borderRadius: 3, maxWidth: 600, mx: 'auto' }}>
                            {error}
                            <Button onClick={fetchTeachers} variant="text" size="small" sx={{ ml: 2, fontWeight: 700 }}>Retry</Button>
                        </Alert>
                    </Box>
                ) : teachers.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 12, border: '1px dashed rgba(255,255,255,0.1)', borderRadius: 6, bgcolor: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)' }}>
                        <Person sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
                        <Typography variant="h6" fontWeight={700} color="text.secondary">No Teachers Registered</Typography>
                        <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5, mb: 3 }}>
                            Add your first teacher directly or while creating a subject.
                        </Typography>
                        <Button variant="outlined" onClick={handleOpenCreate} sx={{ borderRadius: 3, textTransform: 'none' }}>
                            Add Teacher
                        </Button>
                    </Box>
                ) : (
                    <>
                        {/* ── Search & Filter Bar ── */}
                        <Box sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', sm: 'row' },
                            justifyContent: 'space-between',
                            alignItems: { xs: 'stretch', sm: 'center' },
                            gap: 2,
                            mb: 3.5
                        }}>
                            <TextField
                                size="small"
                                placeholder="Search teachers by name or subject..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search sx={{ color: 'text.secondary', fontSize: 20 }} />
                                        </InputAdornment>
                                    ),
                                    endAdornment: searchQuery ? (
                                        <InputAdornment position="end">
                                            <IconButton size="small" onClick={() => setSearchQuery('')} edge="end">
                                                <Close sx={{ fontSize: 16 }} />
                                            </IconButton>
                                        </InputAdornment>
                                    ) : null,
                                    sx: {
                                        borderRadius: 3,
                                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fff',
                                        '& input': { fontSize: '16px' }
                                    }
                                }}
                                sx={{ maxWidth: { xs: '100%', sm: 380 }, width: '100%' }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>
                                Showing {filteredTeachers.length} of {teachers.length} teachers
                            </Typography>
                        </Box>

                        {filteredTeachers.length === 0 ? (
                            <Box sx={{
                                textAlign: 'center',
                                py: 8,
                                border: `1px dashed ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                                borderRadius: 4,
                                bgcolor: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)'
                            }}>
                                <Search sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                                <Typography variant="h6" fontWeight={700} color="text.secondary">No Teachers Found</Typography>
                                <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5, mb: 2 }}>
                                    No teachers match your search "{searchQuery}".
                                </Typography>
                                <Button variant="outlined" size="small" onClick={() => setSearchQuery('')} sx={{ borderRadius: 2, textTransform: 'none' }}>
                                    Clear Search
                                </Button>
                            </Box>
                        ) : (
                            /* ── Roster Grid ── */
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: 'repeat(2, minmax(0, 1fr))',
                                        xl: 'repeat(3, minmax(0, 1fr))',
                                    },
                                    gap: 3.5,
                                    alignItems: 'stretch',
                                }}
                            >
                                {filteredTeachers.map((teacher, i) => {
                            const pal = getPal(i);
                            const initials = (teacher.username || '??').slice(0, 2).toUpperCase();
                            const copied = copiedStates[teacher._id];

                            return (
                                <Box key={teacher._id} sx={{ display: 'flex', minWidth: 0 }}>
                                    <Card
                                        component={motion.div}
                                        whileHover={{ y: -8 }}
                                        transition={{ duration: 0.3 }}
                                        sx={{
                                            width: '100%', minWidth: 0, borderRadius: '24px', display: 'flex', flexDirection: 'column',
                                            bgcolor: isDark ? '#0c1022' : '#ffffff',
                                            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)'}`,
                                            boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 25px rgba(0,0,0,0.05)',
                                            position: 'relative', overflow: 'hidden'
                                        }}
                                    >
                                        {/* Top Color Banner */}
                                        <Box sx={{
                                            height: 100, flexShrink: 0, position: 'relative',
                                            background: `linear-gradient(135deg, ${pal.from} 0%, ${pal.to} 100%)`
                                        }}>
                                            {/* Subject Chips */}
                                            <Box sx={{
                                                position: 'absolute', top: 10, right: 10, left: 82,
                                                display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 0.6
                                            }}>
                                                {(() => {
                                                    const tSubjects = getTeacherSubjects(teacher);
                                                    if (tSubjects.length === 0) {
                                                        return (
                                                            <Chip
                                                                icon={<School sx={{ fontSize: '12px !important', color: '#fff !important' }} />}
                                                                label="Unassigned"
                                                                size="small"
                                                                sx={{
                                                                    fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: '0.67rem',
                                                                    bgcolor: 'rgba(0,0,0,0.25)',
                                                                    color: '#fff', border: '1px solid rgba(255,255,255,0.28)', height: 24
                                                                }}
                                                            />
                                                        );
                                                    }
                                                    return tSubjects.map(subName => (
                                                        <Chip
                                                            key={subName}
                                                            icon={<School sx={{ fontSize: '12px !important', color: '#fff !important' }} />}
                                                            label={subName}
                                                            size="small"
                                                            sx={{
                                                                fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: '0.66rem',
                                                                bgcolor: 'rgba(0,0,0,0.28)',
                                                                color: '#fff', border: '1px solid rgba(255,255,255,0.28)', height: 23, maxWidth: '100%'
                                                            }}
                                                        />
                                                    ));
                                                })()}
                                            </Box>

                                            {/* Image Share & Download actions */}
                                            <Box sx={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 0.8 }}>
                                                <Tooltip title="Download Photo">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => downloadProfileImage(teacher, i)}
                                                        sx={{
                                                            bgcolor: 'rgba(0,0,0,0.4)', color: '#fff', width: 30, height: 30,
                                                            '&:hover': { bgcolor: 'rgba(0,0,0,0.6)' }
                                                        }}
                                                    >
                                                        <FileDownload sx={{ fontSize: 15 }} />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title={copied ? 'Card Saved!' : 'Save Profile Card'}>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleShareCard(teacher, i)}
                                                        sx={{
                                                            bgcolor: copied ? 'rgba(16,185,129,0.7)' : 'rgba(0,0,0,0.4)',
                                                            color: '#fff', width: 30, height: 30, '&:hover': { bgcolor: '#6c5fff' }
                                                        }}
                                                    >
                                                        {copied ? <CheckCircle sx={{ fontSize: 15 }} /> : <Share sx={{ fontSize: 15 }} />}
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        </Box>

                                        {/* Teacher Avatar */}
                                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: '-38px', mb: 1.5, position: 'relative', zIndex: 2 }}>
                                            <Avatar
                                                src={teacher.image}
                                                sx={{
                                                    width: 76, height: 76, border: '4px solid',
                                                    borderColor: isDark ? '#121216' : '#fff',
                                                    boxShadow: '0 6px 20px rgba(0,0,0,0.2)', bgcolor: pal.from,
                                                    fontWeight: 700, fontSize: '1.4rem', color: '#fff'
                                                }}
                                            >
                                                {!teacher.image && initials}
                                            </Avatar>
                                        </Box>

                                        {/* Card Contents */}
                                        <Box sx={{ px: 3, pb: 3, display: 'flex', flexDirection: 'column', flexGrow: 1, alignItems: 'center', textAlign: 'center' }}>
                                            <Typography variant="h6" sx={{
                                                fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.1rem',
                                                color: isDark ? '#fff' : '#111827', mb: 0.5, width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                                            }}>
                                                {teacher.username}
                                            </Typography>
                                            <Box sx={{ width: 32, height: 3, borderRadius: 2, mb: 1.5, background: `linear-gradient(90deg, ${pal.from}, ${pal.to})` }} />

                                            {/* Assigned Grades Badges */}
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 0.5, mb: 1.5 }}>
                                                {Array.isArray(teacher.assignedGrades) && teacher.assignedGrades.length > 0 ? (
                                                    teacher.assignedGrades.map((gr) => (
                                                        <Chip
                                                            key={gr}
                                                            label={gr}
                                                            size="small"
                                                            sx={{
                                                                height: 20,
                                                                fontSize: '0.68rem',
                                                                fontWeight: 700,
                                                                bgcolor: isDark ? alpha(pal.from, 0.16) : alpha(pal.from, 0.1),
                                                                color: isDark ? '#e2e8f0' : pal.to,
                                                                border: `1px solid ${alpha(pal.from, 0.3)}`
                                                            }}
                                                        />
                                                    ))
                                                ) : (
                                                    <Chip
                                                        label="All Grades"
                                                        size="small"
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.68rem',
                                                            fontWeight: 600,
                                                            bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                                                            color: 'text.secondary'
                                                        }}
                                                    />
                                                )}
                                            </Box>

                                            <Typography variant="body2" color="text.secondary" sx={{
                                                fontSize: '0.8rem', lineHeight: 1.6, minHeight: '4.8em', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden', mb: 2
                                            }}>
                                                {teacher.description || `Expert instructor assigned to ${getTeacherSubjects(teacher).join(', ') || 'academic courses'}. Dedicated to boosting student performance.`}
                                            </Typography>

                                            {/* Teacher Credentials Box */}
                                            <Box sx={{
                                                width: '100%',
                                                p: 1.5,
                                                borderRadius: '14px',
                                                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
                                                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                                                textAlign: 'left',
                                                mb: 1
                                            }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 0.8 }}>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                                        <Lock sx={{ fontSize: 13 }} /> Username:
                                                    </Typography>
                                                    <Typography
                                                        variant="caption"
                                                        fontWeight={700}
                                                        sx={{
                                                            color: 'text.primary',
                                                            fontFamily: 'monospace',
                                                            minWidth: 0,
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                            textAlign: 'right'
                                                        }}
                                                    >
                                                        {teacher.username}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                                        <VpnKey sx={{ fontSize: 13 }} /> Password:
                                                    </Typography>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <Typography variant="caption" fontWeight={700} sx={{ color: '#22c58b', fontFamily: 'monospace', fontSize: '12px' }}>
                                                            {showPasswordStates[teacher._id] ? (teacher.plainPassword || 'password') : '••••••••'}
                                                        </Typography>
                                                        <IconButton
                                                            size="small"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleShowPassword(teacher._id);
                                                            }}
                                                            sx={{ p: 0.2 }}
                                                            title={showPasswordStates[teacher._id] ? "Hide password" : "Show password"}
                                                        >
                                                            {showPasswordStates[teacher._id] ? <VisibilityOff sx={{ fontSize: 14 }} /> : <Visibility sx={{ fontSize: 14 }} />}
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                copyPassword(teacher._id, teacher.plainPassword || 'password');
                                                            }}
                                                            sx={{ p: 0.2 }}
                                                            title="Copy password"
                                                        >
                                                            {copiedPassId === teacher._id ? <CheckCircle sx={{ fontSize: 14, color: '#22c58b' }} /> : <ContentCopy sx={{ fontSize: 14 }} />}
                                                        </IconButton>
                                                    </Box>
                                                </Box>
                                            </Box>

                                            <Box sx={{ flexGrow: 1 }} />

                                            {/* Action Buttons */}
                                            <Box sx={{ display: 'flex', gap: 1, width: '100%', mt: 2 }}>
                                                <Button
                                                    variant="contained"
                                                    onClick={() => { setSelectedTeacherForPayment(teacher); setPaymentOpen(true); }}
                                                    sx={{
                                                        flex: 2, borderRadius: '12px', textTransform: 'none', py: 1.1,
                                                        fontWeight: 700, fontSize: '0.82rem', bgcolor: '#00d4a0', color: '#fff',
                                                        boxShadow: 'none', '&:hover': { bgcolor: '#05b88a' }
                                                    }}
                                                >
                                                    Payment
                                                </Button>
                                                <IconButton
                                                    onClick={() => handleOpenEdit(teacher)}
                                                    sx={{
                                                        borderRadius: '12px', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                                                        color: 'text.secondary', p: 1.2
                                                    }}
                                                >
                                                    <Edit sx={{ fontSize: 18 }} />
                                                </IconButton>
                                                <IconButton
                                                    onClick={() => handleDeleteTeacher(teacher._id, teacher.username)}
                                                    sx={{
                                                        borderRadius: '12px', border: `1px solid ${alpha(theme.palette.error.main, 0.25)}`,
                                                        color: 'error.main', p: 1.2
                                                    }}
                                                >
                                                    <Delete sx={{ fontSize: 18 }} />
                                                </IconButton>
                                            </Box>
                                        </Box>
                                    </Card>
                                </Box>
                            );
                        })}
                            </Box>
                        )}
                    </>
                )}
            </Box>

            {/* ── TEACHER CREATE/EDIT DIALOG ── */}
            <Dialog
                open={editorOpen}
                onClose={() => setEditorOpen(false)}
                maxWidth="sm"
                fullWidth
                fullScreen={isMobile}
                PaperProps={{
                    sx: {
                        borderRadius: isMobile ? 0 : '24px',
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: isMobile ? '100dvh' : '90vh',
                        bgcolor: isDark ? '#0c1022' : '#ffffff',
                        backgroundImage: 'none',
                        border: isMobile ? 'none' : `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`
                    }
                }}
            >
                <form onSubmit={handleEditorSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <DialogTitle sx={{ fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: { xs: '1.2rem', sm: '1.4rem' }, pb: 1, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>{editorMode === 'create' ? 'Add New Teacher' : 'Edit Teacher Profile'}</span>
                        <IconButton size="small" onClick={() => setEditorOpen(false)} aria-label="Close">
                            <Close fontSize="small" />
                        </IconButton>
                    </DialogTitle>
                    <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '12px !important', flex: 1, overflowY: 'auto', minHeight: 0, WebkitOverflowScrolling: 'touch' }}>
                        {/* File Upload (Photo) & Preview Row */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 1 }}>
                            <Avatar
                                src={editorForm.image}
                                sx={{ width: 80, height: 80, border: `2px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}
                            />
                            <Box>
                                <Button
                                    variant="outlined"
                                    component="label"
                                    startIcon={<CloudUpload />}
                                    sx={{ borderRadius: '10px', textTransform: 'none', fontSize: '0.8rem', py: 0.8 }}
                                >
                                    Upload Photo
                                    <input type="file" hidden accept="image/*" onChange={handlePhotoChange} />
                                </Button>
                                <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
                                    Recommend square image under 2MB.
                                </Typography>
                            </Box>
                        </Box>

                        <TextField
                            fullWidth
                            label="Teacher Name"
                            value={editorForm.username}
                            onChange={(e) => setEditorForm(prev => ({ ...prev, username: e.target.value }))}
                            variant="outlined"
                            required
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }
                            }}
                        />

                        <FormControl fullWidth variant="outlined">
                            <InputLabel id="assigned-subject-label">Assigned Subjects (Select one or more)</InputLabel>
                            <Select
                                labelId="assigned-subject-label"
                                multiple
                                value={editorForm.assignedSubjects || []}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setEditorForm(prev => ({
                                        ...prev,
                                        assignedSubjects: typeof val === 'string' ? val.split(',') : val
                                    }));
                                }}
                                label="Assigned Subjects (Select one or more)"
                                renderValue={(selected) => (
                                    selected.length === 0 ? (
                                        <Typography variant="body2" color="text.secondary">None / Unassigned</Typography>
                                    ) : (
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                                            {selected.map((val) => (
                                                <Chip key={val} label={val} size="small" color="primary" sx={{ fontWeight: 600 }} />
                                            ))}
                                        </Box>
                                    )
                                )}
                                sx={{ borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}
                            >
                                {subjects.map((sub) => (
                                    <MenuItem key={sub._id} value={sub.name}>{sub.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <Box>
                            <FormControl fullWidth variant="outlined">
                                <InputLabel id="assigned-grades-label">Assigned Grades (Leave empty for all grades)</InputLabel>
                                <Select
                                    labelId="assigned-grades-label"
                                    multiple
                                    value={editorForm.assignedGrades || []}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setEditorForm(prev => ({
                                            ...prev,
                                            assignedGrades: typeof val === 'string' ? val.split(',') : val
                                        }));
                                    }}
                                    label="Assigned Grades (Leave empty for all grades)"
                                    renderValue={(selected) => (
                                        selected.length === 0 ? (
                                            <Typography variant="body2" color="text.secondary">All Grades (No Restriction)</Typography>
                                        ) : (
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                                                {selected.map((val) => (
                                                    <Chip key={val} label={val} size="small" color="secondary" sx={{ fontWeight: 600 }} />
                                                ))}
                                            </Box>
                                        )
                                    )}
                                    sx={{ borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}
                                >
                                    {grades.map((gr) => (
                                        <MenuItem key={gr} value={gr}>
                                            <Checkbox checked={(editorForm.assignedGrades || []).includes(gr)} size="small" />
                                            <ListItemText primary={gr} />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mt: 1.2, alignItems: 'center' }}>
                                {grades.map((gr) => {
                                    const selected = (editorForm.assignedGrades || []).includes(gr);
                                    return (
                                        <Chip
                                            key={gr}
                                            label={gr}
                                            size="small"
                                            clickable
                                            color={selected ? 'secondary' : 'default'}
                                            variant={selected ? 'filled' : 'outlined'}
                                            onClick={() => {
                                                setEditorForm(prev => {
                                                    const current = prev.assignedGrades || [];
                                                    const next = current.includes(gr)
                                                        ? current.filter(item => item !== gr)
                                                        : [...current, gr];
                                                    return { ...prev, assignedGrades: next };
                                                });
                                            }}
                                            sx={{ fontWeight: selected ? 700 : 500, fontSize: '0.75rem' }}
                                        />
                                    );
                                })}
                                {(editorForm.assignedGrades || []).length > 0 && (
                                    <Button
                                        size="small"
                                        color="inherit"
                                        onClick={() => setEditorForm(prev => ({ ...prev, assignedGrades: [] }))}
                                        sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.72rem', py: 0.25, color: 'text.secondary' }}
                                    >
                                        Clear (All Grades)
                                    </Button>
                                )}
                            </Box>
                        </Box>

                        <TextField
                            fullWidth
                            label="Qualifications / Bio"
                            value={editorForm.description}
                            onChange={(e) => setEditorForm(prev => ({ ...prev, description: e.target.value }))}
                            multiline
                            rows={3}
                            placeholder="e.g. B.Sc. in Physics, 5 years teaching experience"
                            variant="outlined"
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }
                            }}
                        />

                        {/* Password change/input */}
                        <TextField
                            fullWidth
                            label={editorMode === 'create' ? "Password" : "Teacher Password"}
                            type={showEditorPassword ? "text" : "password"}
                            value={editorForm.password}
                            onChange={(e) => setEditorForm(prev => ({ ...prev, password: e.target.value }))}
                            required={editorMode === 'create'}
                            InputProps={{
                                startAdornment: <VpnKey sx={{ color: 'text.secondary', mr: 1, fontSize: 18 }} />,
                                endAdornment: (
                                    <IconButton
                                        size="small"
                                        onClick={() => setShowEditorPassword(prev => !prev)}
                                        edge="end"
                                    >
                                        {showEditorPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                                    </IconButton>
                                )
                            }}
                            variant="outlined"
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }
                            }}
                        />
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
                        <Button
                            onClick={() => setEditorOpen(false)}
                            sx={{ borderRadius: 3, textTransform: 'none', px: 3, color: 'text.secondary' }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            sx={{
                                borderRadius: 3, textTransform: 'none', px: 4, py: 1.1,
                                background: 'linear-gradient(135deg, #6c5fff 0%, #7c8cf8 100%)',
                                fontWeight: 700, boxShadow: '0 4px 14px rgba(108,95,255,0.3)',
                                '&:hover': { background: 'linear-gradient(135deg, #5b4feb 0%, #7c4bf2 100%)' }
                            }}
                        >
                            {editorMode === 'create' ? 'Create Teacher' : 'Save Changes'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* ── TEACHER PAYMENT DIALOG ── */}
            <TeacherPaymentDialog
                open={paymentOpen}
                onClose={() => setPaymentOpen(false)}
                teacherId={selectedTeacherForPayment?._id}
                teacherName={selectedTeacherForPayment?.username}
            />

            {/* ── Snackbar Alert Toast ── */}
            <Snackbar
                open={toast.open}
                autoHideDuration={4000}
                onClose={() => setToast(prev => ({ ...prev, open: false }))}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={() => setToast(prev => ({ ...prev, open: false }))}
                    severity={toast.severity}
                    variant="filled"
                    sx={{ borderRadius: '12px', width: '100%', fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}
                >
                    {toast.message}
                </Alert>
            </Snackbar>
        </Container>
    );
}

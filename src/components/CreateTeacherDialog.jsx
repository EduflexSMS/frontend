import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Alert, MenuItem, Select, FormControl, InputLabel, Chip, OutlinedInput, Typography, Checkbox, ListItemText } from '@mui/material';
import axios from 'axios';
import API_BASE_URL from '../config';

const DEFAULT_GRADES = [
    'Grade 01', 'Grade 02', 'Grade 03', 'Grade 04', 'Grade 05',
    'Grade 06', 'Grade 07', 'Grade 08', 'Grade 09', 'Grade 10', 'Grade 11'
];

export default function CreateTeacherDialog({ open, onClose }) {
    const [subjects, setSubjects] = useState([]);
    const [grades, setGrades] = useState(DEFAULT_GRADES);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [selectedSubjects, setSelectedSubjects] = useState([]);
    const [selectedGrades, setSelectedGrades] = useState([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (open) {
            fetchSubjects();
            fetchGrades();
            setError('');
            setSuccess('');
            setUsername('');
            setPassword('');
            setSelectedSubjects([]);
            setSelectedGrades([]);
        }
    }, [open]);

    const fetchSubjects = async () => {
        try {
            const { data } = await axios.get(`${API_BASE_URL}/api/subjects`);
            setSubjects(data);
        } catch (err) {
            console.error("Failed to fetch subjects", err);
        }
    };

    const fetchGrades = async () => {
        try {
            const { data } = await axios.get(`${API_BASE_URL}/api/students/grades`);
            if (Array.isArray(data) && data.length > 0) {
                setGrades(data);
            }
        } catch (err) {
            console.error("Failed to fetch grades", err);
        }
    };

    const handleCreate = async () => {
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            await axios.post(`${API_BASE_URL}/api/auth/create-teacher`, {
                username,
                password,
                assignedSubjects: selectedSubjects,
                assignedSubject: selectedSubjects[0] || '',
                assignedGrades: selectedGrades
            });
            const subjectMsg = selectedSubjects.length > 0 ? ` for ${selectedSubjects.join(', ')}` : '';
            setSuccess(`Teacher account '${username}' created${subjectMsg}!`);
            setUsername('');
            setPassword('');
            setSelectedSubjects([]);
            setSelectedGrades([]);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Failed to create account");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: '24px',
                    bgcolor: '#0f172a',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }
            }}
        >
            <DialogTitle sx={{ fontWeight: 'bold', color: 'text.primary', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                Create Teacher Account
            </DialogTitle>
            <DialogContent sx={{ mt: 2 }}>
                <Box sx={{ mt: 1 }}>
                    <Alert severity="info" sx={{
                        mb: 3,
                        bgcolor: 'rgba(59, 130, 246, 0.1)',
                        color: 'primary.light',
                        border: '1px solid rgba(59, 130, 246, 0.2)'
                    }}>
                        Create a login account for a teacher. You can assign one or more subjects (or leave unassigned).
                    </Alert>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <FormControl fullWidth>
                            <InputLabel sx={{ color: 'text.secondary' }}>Assign Subjects (Optional)</InputLabel>
                            <Select
                                multiple
                                value={selectedSubjects}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedSubjects(typeof val === 'string' ? val.split(',') : val);
                                }}
                                input={<OutlinedInput label="Assign Subjects (Optional)" />}
                                renderValue={(selected) => (
                                    selected.length === 0 ? (
                                        <Typography variant="body2" color="text.secondary">None / Unassigned</Typography>
                                    ) : (
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                                            {selected.map((val) => (
                                                <Chip key={val} label={val} size="small" color="primary" />
                                            ))}
                                        </Box>
                                    )
                                )}
                                sx={{
                                    color: 'text.primary',
                                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                    '&:hover fieldset': { borderColor: 'primary.main' },
                                    '& .MuiSelect-icon': { color: 'text.secondary' }
                                }}
                            >
                                {subjects.map((sub) => (
                                    <MenuItem key={sub._id} value={sub.name}>
                                        {sub.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <Box>
                            <FormControl fullWidth>
                                <InputLabel sx={{ color: 'text.secondary' }}>Assign Grades (Leave empty for all)</InputLabel>
                                <Select
                                    multiple
                                    value={selectedGrades}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSelectedGrades(typeof val === 'string' ? val.split(',') : val);
                                    }}
                                    input={<OutlinedInput label="Assign Grades (Leave empty for all)" />}
                                    renderValue={(selected) => (
                                        selected.length === 0 ? (
                                            <Typography variant="body2" color="text.secondary">All Grades</Typography>
                                        ) : (
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                                                {selected.map((val) => (
                                                    <Chip key={val} label={val} size="small" color="secondary" />
                                                ))}
                                            </Box>
                                        )
                                    )}
                                    sx={{
                                        color: 'text.primary',
                                        '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                        '&:hover fieldset': { borderColor: 'primary.main' },
                                        '& .MuiSelect-icon': { color: 'text.secondary' }
                                    }}
                                >
                                    {grades.map((gr) => (
                                        <MenuItem key={gr} value={gr}>
                                            <Checkbox checked={selectedGrades.includes(gr)} size="small" />
                                            <ListItemText primary={gr} />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mt: 1.2, alignItems: 'center' }}>
                                {grades.map((gr) => {
                                    const isSelected = selectedGrades.includes(gr);
                                    return (
                                        <Chip
                                            key={gr}
                                            label={gr}
                                            size="small"
                                            clickable
                                            color={isSelected ? 'secondary' : 'default'}
                                            variant={isSelected ? 'filled' : 'outlined'}
                                            onClick={() => {
                                                setSelectedGrades(prev =>
                                                    prev.includes(gr)
                                                        ? prev.filter(item => item !== gr)
                                                        : [...prev, gr]
                                                );
                                            }}
                                            sx={{ fontWeight: isSelected ? 700 : 500, fontSize: '0.75rem' }}
                                        />
                                    );
                                })}
                                {selectedGrades.length > 0 && (
                                    <Button
                                        size="small"
                                        color="inherit"
                                        onClick={() => setSelectedGrades([])}
                                        sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.72rem', py: 0.25, color: 'text.secondary' }}
                                    >
                                        Clear (All Grades)
                                    </Button>
                                )}
                            </Box>
                        </Box>

                        <TextField
                            label="Username"
                            fullWidth
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    color: 'text.primary',
                                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                    '&:hover fieldset': { borderColor: 'primary.main' },
                                },
                                '& .MuiInputLabel-root': { color: 'text.secondary' }
                            }}
                        />

                        <TextField
                            label="Password"
                            type="password"
                            fullWidth
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    color: 'text.primary',
                                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.2)' },
                                    '&:hover fieldset': { borderColor: 'primary.main' },
                                },
                                '& .MuiInputLabel-root': { color: 'text.secondary' }
                            }}
                        />
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 3, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <Button onClick={onClose} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}>
                    Cancel
                </Button>
                <Button
                    onClick={handleCreate}
                    variant="contained"
                    disabled={loading || !username || !password}
                    sx={{
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
                        fontWeight: 'bold'
                    }}
                >
                    {loading ? "Creating..." : "Create Teacher Account"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

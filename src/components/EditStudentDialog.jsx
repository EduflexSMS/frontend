import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, Box, FormControl, InputLabel, Select, MenuItem, Chip, OutlinedInput, Typography, Alert } from '@mui/material';
import axios from 'axios';
import API_BASE_URL from '../config';

const isExcludedInGrade = (sub, grade) => {
    if (!grade || !Array.isArray(sub?.excludedGrades)) return false;
    const gLower = grade.trim().toLowerCase();
    const gNum = grade.match(/^Grade\s*0*(\d+)$/i);
    return sub.excludedGrades.some(eg => {
        if (!eg) return false;
        if (eg.trim().toLowerCase() === gLower) return true;
        if (gNum) {
            const egNum = eg.match(/^Grade\s*0*(\d+)$/i);
            return egNum && parseInt(egNum[1], 10) === parseInt(gNum[1], 10);
        }
        return false;
    });
};

export default function EditStudentDialog({ open, onClose, student, onUpdate }) {
    const [formData, setFormData] = useState({
        name: '',
        indexNumber: '',
        grade: '',
        mobile: '',
        subjects: [], // New subjects to add
        freeCardSubjects: []
    });
    const [availableSubjects, setAvailableSubjects] = useState([]);
    const [availableGrades, setAvailableGrades] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (student) {
            setError('');
            setFormData({
                name: student.name || '',
                indexNumber: student.indexNumber || '',
                grade: student.grade || '',
                mobile: student.mobile || '',
                subjects: (student.enrollments || []).map(e => e.subject), // Load existing subjects
                freeCardSubjects: (student.enrollments || []).filter(e => e.isFreeCard).map(e => e.subject) // Load existing free card subjects
            });
            fetchSubjects();
            fetchGrades();
        }
    }, [student]);

    const fetchGrades = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/students/grades`);
            if (res.data && res.data.length > 0) {
                setAvailableGrades(res.data);
            }
        } catch (e) {
            console.error("Error fetching grades", e);
        }
    };

    const fetchSubjects = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/api/subjects`);
            setAvailableSubjects(response.data);
        } catch (error) {
            console.error("Error fetching subjects", error);
        }
    };

    const handleChange = (e) => {
        setError('');
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubjectChange = (event) => {
        const { target: { value } } = event;
        const newSubjects = typeof value === 'string' ? value.split(',') : value;
        const newFree = (formData.freeCardSubjects || []).filter(s => newSubjects.includes(s));
        setFormData({
            ...formData,
            subjects: newSubjects,
            freeCardSubjects: newFree
        });
    };

    const handleSubmit = async () => {
        if (!formData.indexNumber.trim()) {
            setError('Index Number cannot be empty');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await axios.put(`${API_BASE_URL}/api/students/${student._id}`, formData);
            onUpdate();
            onClose();
        } catch (err) {
            console.error("Error updating student", err);
            setError(err.response?.data?.message || "Failed to update student");
        } finally {
            setSaving(false);
        }
    };

    const filteredSubjects = availableSubjects.filter(sub =>
        formData.subjects.includes(sub.name) || !isExcludedInGrade(sub, formData.grade)
    );

    return (
        <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
            <DialogTitle>Edit Student Details</DialogTitle>
            <DialogContent>
                <Box sx={{ mt: 1 }}>
                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}
                    <TextField fullWidth label="Index Number" name="indexNumber" value={formData.indexNumber} onChange={handleChange} margin="dense" required />
                    <TextField fullWidth label="Name" name="name" value={formData.name} onChange={handleChange} margin="dense" required />
                    <FormControl fullWidth margin="dense">
                        <InputLabel id="edit-grade-label">Grade</InputLabel>
                        <Select
                            labelId="edit-grade-label"
                            name="grade"
                            value={formData.grade}
                            label="Grade"
                            onChange={handleChange}
                        >
                            {(() => {
                                const defaultList = [
                                    ...[...Array(13)].map((_, i) => `Grade ${(i + 1).toString().padStart(2, '0')}`),
                                    'Rapid Revision'
                                ];
                                const list = availableGrades.length > 0 ? [...availableGrades] : defaultList;
                                if (formData.grade && !list.includes(formData.grade)) {
                                    list.push(formData.grade);
                                }
                                return list.map(g => (
                                    <MenuItem key={g} value={g}>{g}</MenuItem>
                                ));
                            })()}
                        </Select>
                    </FormControl>
                    <TextField fullWidth label="Mobile" name="mobile" value={formData.mobile} onChange={handleChange} margin="dense" />

                    <FormControl fullWidth margin="dense">
                        <InputLabel>Subjects</InputLabel>
                        <Select
                            multiple
                            value={formData.subjects}
                            onChange={handleSubjectChange}
                            input={<OutlinedInput label="Subjects" />}
                            renderValue={(selected) => (
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                    {selected.map((value) => (
                                        <Chip key={value} label={value} />
                                    ))}
                                </Box>
                            )}
                        >
                            {filteredSubjects.map((sub) => (
                                <MenuItem key={sub._id} value={sub.name}>
                                    {sub.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {formData.subjects.length > 0 && (
                        <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                            <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1.5, fontWeight: 600 }}>
                                Configure Free Card Subjects
                            </Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                {formData.subjects.map(subjectName => {
                                    const isFree = formData.freeCardSubjects?.includes(subjectName);
                                    return (
                                        <Box key={subjectName} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, borderRadius: 1.5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>{subjectName}</Typography>
                                            <Button
                                                size="small"
                                                variant={isFree ? "contained" : "outlined"}
                                                color={isFree ? "secondary" : "inherit"}
                                                onClick={() => {
                                                    const newFree = isFree
                                                        ? (formData.freeCardSubjects || []).filter(s => s !== subjectName)
                                                        : [...(formData.freeCardSubjects || []), subjectName];
                                                    setFormData({ ...formData, freeCardSubjects: newFree });
                                                }}
                                                sx={{ borderRadius: 1, textTransform: 'none', minWidth: 130, fontWeight: 700 }}
                                            >
                                                {isFree ? "Free Card Enabled" : "Normal Pay"}
                                            </Button>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Box>
                    )}
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={saving}>Cancel</Button>
                <Button onClick={handleSubmit} variant="contained" color="primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                </Button>
            </DialogActions>
        </Dialog>
    );
}


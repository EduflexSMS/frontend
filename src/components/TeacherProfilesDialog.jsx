import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Alert, MenuItem, Chip, Select, FormControl, InputLabel, OutlinedInput, Typography } from '@mui/material';
import axios from 'axios';
import API_BASE_URL from '../config';

export default function TeacherProfilesDialog({ open, onClose }) {
    const [subjects, setSubjects] = useState([]);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [selectedSubjects, setSelectedSubjects] = useState([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (open) {
            fetchSubjects();
            setError('');
            setSuccess('');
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

    const handleCreate = async () => {
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            await axios.post(`${API_BASE_URL}/api/auth/create-teacher`, {
                username,
                password,
                assignedSubjects: selectedSubjects,
                assignedSubject: selectedSubjects[0] || ''
            });
            const subjectMsg = selectedSubjects.length > 0 ? ` for ${selectedSubjects.join(', ')}` : '';
            setSuccess(`Teacher account '${username}' created${subjectMsg}!`);
            setUsername('');
            setPassword('');
            setSelectedSubjects([]);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Failed to create account");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: '20px' } }}>
            <DialogTitle sx={{ fontWeight: 'bold' }}>Manage Teachers</DialogTitle>
            <DialogContent>
                <Box sx={{ mt: 1 }}>
                    <Alert severity="info" sx={{ mb: 3 }}>
                        Create a login account for a teacher. They can be assigned one or more subjects.
                    </Alert>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <FormControl fullWidth>
                            <InputLabel>Assign Subjects (Optional)</InputLabel>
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
                            >
                                {subjects.map((sub) => (
                                    <MenuItem key={sub._id} value={sub.name}>
                                        {sub.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <TextField
                            label="Username"
                            fullWidth
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />

                        <TextField
                            label="Password"
                            type="password"
                            fullWidth
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
                <Button onClick={onClose} color="inherit">Cancel</Button>
                <Button
                    onClick={handleCreate}
                    variant="contained"
                    disabled={loading || !username || !password}
                >
                    {loading ? "Creating..." : "Create Teacher Account"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

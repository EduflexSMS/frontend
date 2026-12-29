import React, { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeContext } from '../contexts/ThemeContext';
import API_BASE_URL from '../config';

const DEFAULT_GRADES = ['Grade 06', 'Grade 07', 'Grade 08', 'Grade 09', 'Grade 10', 'Grade 11'];

// Helper to extract numeric grade (e.g., 'Grade 06' -> 6)
const getGradeNumber = (gStr) => {
    if (!gStr) return null;
    const match = String(gStr).match(/\d+/);
    return match ? parseInt(match[0], 10) : null;
};

// Normalize grade key for matching ("Grade 6" <-> "Grade 06")
const normalizeGradeKey = (gradeStr) => {
    if (!gradeStr) return '';
    const trimmed = String(gradeStr).trim();
    const m = trimmed.match(/^Grade\s*0*(\d+)$/i);
    if (m) return `grade ${parseInt(m[1], 10)}`;
    return trimmed.toLowerCase();
};

// Check if a subject name is Mathematics
const isMathSubject = (subj) => {
    if (!subj) return false;
    return /math|ගණිත|ganitha/i.test(subj);
};

const openDefaultSMS = (rawMobile, message) => {
    if (!rawMobile) return;
    let mobile = rawMobile.replace(/[^\d+]/g, '').trim();
    if (mobile.startsWith('+94')) mobile = '0' + mobile.slice(3);
    else if (mobile.startsWith('94') && mobile.length === 11) mobile = '0' + mobile.slice(2);
    else if (mobile.length === 9 && mobile.startsWith('7')) mobile = '0' + mobile;

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const separator = isIOS ? '&' : '?';
    window.location.href = `sms:${mobile}${separator}body=${encodeURIComponent(message || '')}`;
};

export default function TuteManagement() {
    const { mode } = useContext(ThemeContext);
    const isDark = mode === 'dark';

    const [selectedSubject, setSelectedSubject] = useState('Mathematics');
    const [selectedGrade, setSelectedGrade] = useState('All Grades');
    const [searchTerm, setSearchTerm] = useState('');
    const [rawStudents, setRawStudents] = useState([]);
    const [subjectsList, setSubjectsList] = useState([]);
    const [gradesList, setGradesList] = useState(DEFAULT_GRADES);
    const [priceConfig, setPriceConfig] = useState({ defaultPrice: 400, classPrices: {} });

    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState({});
    const [alertData, setAlertData] = useState(null);

    // Price Editor Modal State
    const [priceModalOpen, setPriceModalOpen] = useState(false);
    const [priceModalSubject, setPriceModalSubject] = useState('Mathematics');
    const [draftDefaultPrice, setDraftDefaultPrice] = useState('400');
    const [draftClassPrices, setDraftClassPrices] = useState({});
    const [draftSubjectFee, setDraftSubjectFee] = useState('');
    const [savingPrices, setSavingPrices] = useState(false);
    const [priceSaveMsg, setPriceSaveMsg] = useState(null);

    const resolveClassTuteFee = useCallback((subjectName, grade, cfg = priceConfig, subjects = subjectsList) => {
        const classPrices = cfg?.classPrices || {};
        const defaultPrice = typeof cfg?.defaultPrice === 'number' && !isNaN(cfg.defaultPrice) ? cfg.defaultPrice : 400;

        const exactKey = `${subjectName}::${grade}`;
        if (classPrices[exactKey] !== undefined && classPrices[exactKey] !== null && classPrices[exactKey] !== '') {
            const num = Number(classPrices[exactKey]);
            if (!isNaN(num) && num >= 0) return num;
        }

        const subjLower = String(subjectName || '').trim().toLowerCase();
        const gradeNorm = normalizeGradeKey(grade);
        for (const [k, v] of Object.entries(classPrices)) {
            const sep = k.indexOf('::');
            if (sep === -1) continue;
            if (k.slice(0, sep).trim().toLowerCase() === subjLower && normalizeGradeKey(k.slice(sep + 2)) === gradeNorm) {
                const num = Number(v);
                if (!isNaN(num) && num >= 0) return num;
            }
        }

        const subjObj = (subjects || []).find(s => s.name?.toLowerCase() === subjLower);
        if (subjObj && typeof subjObj.tuteFee === 'number' && !isNaN(subjObj.tuteFee) && subjObj.tuteFee >= 0) {
            return subjObj.tuteFee;
        }

        return defaultPrice;
    }, [priceConfig, subjectsList]);

    // Load students, subjects, grades, and tute prices config
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [studentsRes, subjectsRes, gradesRes, pricesRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/students`, { params: { limit: 1000 } }),
                axios.get(`${API_BASE_URL}/api/subjects`),
                axios.get(`${API_BASE_URL}/api/students/grades`).catch(() => ({ data: DEFAULT_GRADES })),
                axios.get(`${API_BASE_URL}/api/tutes/prices`).catch(() => ({ data: { defaultPrice: 400, classPrices: {} } }))
            ]);

            const stuList = studentsRes.data?.students || (Array.isArray(studentsRes.data) ? studentsRes.data : []);
            const subList = Array.isArray(subjectsRes.data) ? subjectsRes.data : [];
            const grList = Array.isArray(gradesRes.data) && gradesRes.data.length > 0 ? gradesRes.data : DEFAULT_GRADES;
            const pricesData = pricesRes.data || {};

            setRawStudents(stuList);
            setSubjectsList(subList);
            setGradesList(grList);
            setPriceConfig({
                defaultPrice: typeof pricesData.defaultPrice === 'number' ? pricesData.defaultPrice : 400,
                classPrices: pricesData.classPrices && typeof pricesData.classPrices === 'object' ? pricesData.classPrices : {}
            });

            // Auto-select Mathematics subject name if available
            const mathSub = subList.find(s => isMathSubject(s.name));
            setSelectedSubject(prev => {
                if (prev && (prev === 'All Subjects' || subList.some(s => s.name === prev))) return prev;
                return mathSub ? mathSub.name : (subList[0]?.name || 'Mathematics');
            });
        } catch (err) {
            console.error('Error loading tute management data:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Open price editor modal seeded with current config
    const openPriceModal = (subjectOverride) => {
        const targetSubj = subjectOverride || (selectedSubject !== 'All Subjects' ? selectedSubject : (subjectsList.find(s => isMathSubject(s.name))?.name || subjectsList[0]?.name || 'Mathematics'));
        setPriceModalSubject(targetSubj);
        setDraftDefaultPrice(String(priceConfig.defaultPrice ?? 400));
        setDraftClassPrices({ ...(priceConfig.classPrices || {}) });
        const subjObj = subjectsList.find(s => s.name === targetSubj);
        setDraftSubjectFee(subjObj?.tuteFee !== undefined ? String(subjObj.tuteFee) : '');
        setPriceSaveMsg(null);
        setPriceModalOpen(true);
    };

    const handlePriceModalSubjectChange = (newSubj) => {
        setPriceModalSubject(newSubj);
        const subjObj = subjectsList.find(s => s.name === newSubj);
        setDraftSubjectFee(subjObj?.tuteFee !== undefined ? String(subjObj.tuteFee) : '');
    };

    const handleSavePrices = async (e) => {
        if (e) e.preventDefault();
        setSavingPrices(true);
        setPriceSaveMsg(null);

        try {
            const parsedDefault = draftDefaultPrice === '' ? 400 : Number(draftDefaultPrice);
            if (isNaN(parsedDefault) || parsedDefault < 0) {
                setPriceSaveMsg({ type: 'error', text: 'Default tute price must be 0 or greater.' });
                setSavingPrices(false);
                return;
            }

            const cleanedClassPrices = {};
            for (const [key, val] of Object.entries(draftClassPrices)) {
                if (val === '' || val === null || val === undefined) continue;
                const num = Number(val);
                if (isNaN(num) || num < 0) {
                    setPriceSaveMsg({ type: 'error', text: `Invalid price entered for ${key.replace('::', ' - ')}` });
                    setSavingPrices(false);
                    return;
                }
                cleanedClassPrices[key] = num;
            }

            const subjectDefaults = {};
            if (priceModalSubject && draftSubjectFee !== '') {
                const subNum = Number(draftSubjectFee);
                if (!isNaN(subNum) && subNum >= 0) {
                    subjectDefaults[priceModalSubject] = subNum;
                }
            }

            const res = await axios.put(`${API_BASE_URL}/api/tutes/prices`, {
                defaultPrice: parsedDefault,
                classPrices: cleanedClassPrices,
                subjectDefaults
            });

            setPriceConfig({
                defaultPrice: res.data?.defaultPrice ?? parsedDefault,
                classPrices: res.data?.classPrices ?? cleanedClassPrices
            });

            if (Object.keys(subjectDefaults).length > 0) {
                setSubjectsList(prev => prev.map(s =>
                    subjectDefaults[s.name] !== undefined ? { ...s, tuteFee: subjectDefaults[s.name] } : s
                ));
            }

            setPriceSaveMsg({ type: 'success', text: 'Class tute prices saved successfully!' });
            setTimeout(() => setPriceModalOpen(false), 750);
        } catch (err) {
            console.error('Error saving tute prices:', err);
            setPriceSaveMsg({ type: 'error', text: err.response?.data?.message || 'Failed to save tute prices.' });
        } finally {
            setSavingPrices(false);
        }
    };

    // Build normalized student rows for the selected subject
    const subjectStudents = useMemo(() => {
        const isMathMode = isMathSubject(selectedSubject);

        return rawStudents
            .filter(stu => {
                const enrollments = stu.enrollments || [];
                if (selectedSubject === 'All Subjects') {
                    return enrollments.length > 0;
                }
                const hasTargetSubj = enrollments.some(enr => enr.subject === selectedSubject);
                if (!hasTargetSubj) return false;
                if (isMathMode) {
                    // For Mathematics, keep Grades 6-11 or any student with Grade >= 6 if no explicit filter
                    const gNum = getGradeNumber(stu.grade);
                    if (gNum !== null && (gNum < 6 || gNum > 11)) {
                        // Still include if they explicitly already have termTutes or if custom grade
                        const targetEnr = enrollments.find(enr => enr.subject === selectedSubject);
                        return Boolean(targetEnr?.termTutes?.length);
                    }
                }
                return true;
            })
            .map(stu => {
                const enrollments = stu.enrollments || [];
                const targetEnr = selectedSubject === 'All Subjects'
                    ? (enrollments.find(enr => isMathSubject(enr.subject)) || enrollments[0] || {})
                    : (enrollments.find(enr => enr.subject === selectedSubject) || {});
                const subjName = targetEnr.subject || selectedSubject || 'Mathematics';
                const resolvedFee = resolveClassTuteFee(subjName, stu.grade);
                const existingTerms = targetEnr.termTutes || [];

                const terms = [1, 2, 3].map(tNum => {
                    const found = existingTerms.find(t => t.term === tNum);
                    if (found) {
                        const isIssued = !!found.issued || !!found.paid;
                        return {
                            term: found.term,
                            termName: found.termName || `Term ${found.term}`,
                            fee: isIssued ? (found.fee ?? resolvedFee) : resolvedFee,
                            paid: !!found.paid,
                            issued: isIssued,
                            issuedDate: found.issuedDate || null,
                            transactionId: found.transactionId || null
                        };
                    }
                    return {
                        term: tNum,
                        termName: `Term ${tNum}`,
                        fee: resolvedFee,
                        paid: false,
                        issued: false,
                        issuedDate: null,
                        transactionId: null
                    };
                });

                return {
                    _id: stu._id,
                    name: stu.name,
                    grade: stu.grade,
                    mobile: stu.mobile,
                    indexNumber: stu.indexNumber,
                    mathSubject: subjName,
                    subjectName: subjName,
                    configuredFee: resolvedFee,
                    rawEnrollments: enrollments,
                    terms
                };
            });
    }, [rawStudents, selectedSubject, resolveClassTuteFee]);

    // Compute grade pills dynamically from students + configured grades
    const availableGrades = useMemo(() => {
        const isMathMode = isMathSubject(selectedSubject);
        const base = isMathMode ? DEFAULT_GRADES : gradesList;
        const fromStudents = subjectStudents.map(s => s.grade).filter(Boolean);
        const merged = Array.from(new Set([...base, ...fromStudents]));
        merged.sort((a, b) => {
            const na = getGradeNumber(a) || 999;
            const nb = getGradeNumber(b) || 999;
            if (na !== nb) return na - nb;
            return a.localeCompare(b);
        });
        return ['All Grades', ...merged];
    }, [selectedSubject, gradesList, subjectStudents]);

    // Ensure selectedGrade remains valid when switching subject
    useEffect(() => {
        if (!availableGrades.includes(selectedGrade)) {
            setSelectedGrade('All Grades');
        }
    }, [availableGrades, selectedGrade]);

    // Compute grade counts for quick badges
    const gradeCounts = useMemo(() => {
        const counts = { 'All Grades': subjectStudents.length };
        availableGrades.slice(1).forEach(g => {
            const gNorm = normalizeGradeKey(g);
            counts[g] = subjectStudents.filter(s => normalizeGradeKey(s.grade) === gNorm).length;
        });
        return counts;
    }, [subjectStudents, availableGrades]);

    // Filtered students by selected grade and search term
    const displayedStudents = useMemo(() => {
        return subjectStudents.filter(student => {
            if (selectedGrade !== 'All Grades') {
                if (normalizeGradeKey(selectedGrade) !== normalizeGradeKey(student.grade)) return false;
            }

            if (searchTerm.trim()) {
                const term = searchTerm.trim().toLowerCase();
                const nameMatch = (student.name || '').toLowerCase().includes(term);
                const indexMatch = (student.indexNumber || '').toLowerCase().includes(term);
                const mobileMatch = (student.mobile || '').replace(/\D/g, '').includes(term.replace(/\D/g, ''));
                if (!nameMatch && !indexMatch && !mobileMatch) return false;
            }

            return true;
        });
    }, [subjectStudents, selectedGrade, searchTerm]);

    // Overall stats computed from current subject
    const stats = useMemo(() => {
        let t1 = 0, t2 = 0, t3 = 0, totalRev = 0;
        subjectStudents.forEach(stu => {
            stu.terms.forEach(t => {
                if (t.issued || t.paid) {
                    if (t.term === 1) t1++;
                    if (t.term === 2) t2++;
                    if (t.term === 3) t3++;
                    totalRev += (Number(t.fee) || 0);
                }
            });
        });
        return {
            totalIssuedTerm1: t1,
            totalIssuedTerm2: t2,
            totalIssuedTerm3: t3,
            totalRevenue: totalRev
        };
    }, [subjectStudents]);

    // Format Sinhala SMS & WhatsApp message with dynamic class fee
    const getMessages = (student, termNum, feeAmount) => {
        const termSi = termNum === 1 ? '1 වන වාරය (Term 1)' : termNum === 2 ? '2 වන වාරය (Term 2)' : '3 වන වාරය (Term 3)';
        const dateStr = new Date().toLocaleDateString();
        const feeVal = Number(feeAmount ?? student.configuredFee ?? priceConfig.defaultPrice ?? 400);

        const smsText = `Eduflex ටියුට් ලදුපත:\nසිසුවා: ${student.name} (${student.indexNumber})\nවිෂය: ${student.subjectName} (${termSi} Tute)\nමුදල: රු. ${feeVal}\nදිනය: ${dateStr}\nස්තූතියි! Eduflex Institute`;

        const waText = `✅ *වාර ටියුට් ලදුපත - Eduflex Institute*\n---------------------------------\n*සිසුවා:* ${student.name}\n*Index:* ${student.indexNumber}\n*ශ්‍රේණිය:* ${student.grade}\n*විෂය:* ${student.subjectName}\n*වාරය:* ${termSi} Tute\n*ගෙවූ මුදල:* රු. ${feeVal.toFixed(2)}\n*දිනය:* ${dateStr}\n\nස්තූතියි!\nEduflex Institute\nදුරකථන: +94789232752`;

        return { smsText, waText, feeVal };
    };

    // Issue Tute using configured per-class price, persist to database, dispatch Hutch SIM SMS
    const handleIssueTute = async (student, termNum, feeOverride) => {
        const actionKey = `${student._id}-${termNum}`;
        setActionLoading(prev => ({ ...prev, [actionKey]: true }));
        const resolvedFee = Number(feeOverride ?? student.configuredFee ?? priceConfig.defaultPrice ?? 400);

        try {
            const updatedEnrollments = (student.rawEnrollments || []).map(enr => {
                if (enr.subject === student.subjectName) {
                    const currentTutes = Array.isArray(enr.termTutes) ? [...enr.termTutes] : [];
                    const existingIdx = currentTutes.findIndex(t => t.term === termNum);
                    const newEntry = {
                        term: termNum,
                        termName: `Term ${termNum}`,
                        fee: resolvedFee,
                        paid: true,
                        issued: true,
                        issuedDate: new Date(),
                        year: new Date().getFullYear()
                    };

                    if (existingIdx >= 0) {
                        currentTutes[existingIdx] = { ...currentTutes[existingIdx], ...newEntry };
                    } else {
                        currentTutes.push(newEntry);
                    }
                    return { ...enr, termTutes: currentTutes };
                }
                return enr;
            });

            // 1. Save updated enrollments into MongoDB via PUT /api/students/:id
            await axios.put(`${API_BASE_URL}/api/students/${student._id}`, {
                enrollments: updatedEnrollments
            });

            // 2. Also record via specialized /api/tutes/issue endpoint if available
            try {
                await axios.post(`${API_BASE_URL}/api/tutes/issue`, {
                    studentId: student._id,
                    term: termNum,
                    subject: student.subjectName,
                    fee: resolvedFee,
                    language: 'si'
                });
            } catch (ignore) {
                // Specialized tutes route fallback
            }

            // 3. Dispatch Hutch SIM SMS receipt via Android Phone SMS Gateway & open phone SMS app
            const { smsText, waText } = getMessages(student, termNum, resolvedFee);
            let smsStatus = 'queued';

            if (student.mobile) {
                try {
                    const smsRes = await axios.post(`${API_BASE_URL}/api/sms/send`, {
                        mobile: student.mobile,
                        message: smsText
                    });
                    smsStatus = smsRes.data?.result?.status || 'sent';
                } catch (smsErr) {
                    console.warn('SMS dispatch error:', smsErr);
                    smsStatus = 'sms app opened';
                }
                openDefaultSMS(student.mobile, smsText);
            }

            // 4. Update local state immediately for instant feedback
            setRawStudents(prev => prev.map(s =>
                s._id === student._id ? { ...s, enrollments: updatedEnrollments } : s
            ));

            // 5. Show alert with WhatsApp & SMS sharing options
            setAlertData({
                type: 'success',
                title: `Term ${termNum} Tute Issued!`,
                message: `Rs. ${resolvedFee.toLocaleString()} marked for ${student.name} (${student.grade}).`,
                smsStatus,
                smsMessage: smsText,
                waMessage: waText,
                mobile: student.mobile
            });

        } catch (err) {
            console.error('Failed to issue tute:', err);
            setAlertData({
                type: 'error',
                title: 'Issue Failed',
                message: err.response?.data?.message || err.message
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [actionKey]: false }));
        }
    };

    // Toggle back to pending
    const handleToggleTute = async (student, termNum) => {
        const actionKey = `${student._id}-${termNum}`;
        if (!window.confirm(`Are you sure you want to revert Term ${termNum} Tute for ${student.name} back to Pending?`)) {
            return;
        }

        setActionLoading(prev => ({ ...prev, [actionKey]: true }));
        try {
            const updatedEnrollments = (student.rawEnrollments || []).map(enr => {
                if (enr.subject === student.subjectName) {
                    const currentTutes = Array.isArray(enr.termTutes) ? [...enr.termTutes] : [];
                    const existingIdx = currentTutes.findIndex(t => t.term === termNum);
                    if (existingIdx >= 0) {
                        currentTutes[existingIdx] = {
                            ...currentTutes[existingIdx],
                            paid: false,
                            issued: false,
                            issuedDate: null
                        };
                    }
                    return { ...enr, termTutes: currentTutes };
                }
                return enr;
            });

            await axios.put(`${API_BASE_URL}/api/students/${student._id}`, {
                enrollments: updatedEnrollments
            });

            setRawStudents(prev => prev.map(s =>
                s._id === student._id ? { ...s, enrollments: updatedEnrollments } : s
            ));

        } catch (err) {
            console.error('Failed to toggle tute:', err);
            alert('Failed to update status: ' + (err.response?.data?.message || err.message));
        } finally {
            setActionLoading(prev => ({ ...prev, [actionKey]: false }));
        }
    };

    // Resend SMS via native phone SMS app (and gateway if online)
    const handleResendSMS = async (student, termNum, termFee) => {
        const actionKey = `sms-${student._id}-${termNum}`;
        setActionLoading(prev => ({ ...prev, [actionKey]: true }));
        try {
            const { smsText } = getMessages(student, termNum, termFee);
            openDefaultSMS(student.mobile, smsText);
            axios.post(`${API_BASE_URL}/api/sms/send`, {
                mobile: student.mobile,
                message: smsText
            }).catch(() => {});
        } catch (err) {
            alert('Failed to send SMS: ' + (err.response?.data?.message || err.message));
        } finally {
            setActionLoading(prev => ({ ...prev, [actionKey]: false }));
        }
    };

    const handleEditIssuedFee = async (student, termNum, currentFee) => {
        const input = window.prompt(
            `Edit Term ${termNum} Tute Price for ${student.name} (${student.subjectName} - ${student.grade}):`,
            String(currentFee ?? student.configuredFee ?? 400)
        );
        if (input === null) return;
        const parsedFee = Number(input);
        if (input.trim() === '' || isNaN(parsedFee) || parsedFee < 0) {
            setAlertData({
                type: 'error',
                title: 'Invalid Price',
                message: 'Please enter a valid non-negative number for the tute price.'
            });
            return;
        }

        const actionKey = `${student._id}-${termNum}`;
        setActionLoading(prev => ({ ...prev, [actionKey]: true }));
        try {
            await axios.put(`${API_BASE_URL}/api/tutes/update-fee`, {
                studentId: student._id,
                term: termNum,
                subject: student.subjectName,
                fee: parsedFee
            });

            setRawStudents(prev => prev.map(stu => {
                if (stu._id !== student._id) return stu;
                return {
                    ...stu,
                    enrollments: (stu.enrollments || []).map(enr => {
                        if (enr.subject !== student.subjectName) return enr;
                        return {
                            ...enr,
                            termTutes: (enr.termTutes || []).map(t =>
                                t.term === termNum ? { ...t, fee: parsedFee } : t
                            )
                        };
                    })
                };
            }));
        } catch (err) {
            console.error('Error updating issued tute fee:', err);
            setAlertData({
                type: 'error',
                title: 'Update Failed',
                message: err.response?.data?.message || 'Failed to update issued tute fee.'
            });
        } finally {
            setActionLoading(prev => ({ ...prev, [actionKey]: false }));
        }
    };

    const openWhatsApp = (mobile, message) => {
        if (!mobile) return;
        let cleaned = mobile.replace(/[^\d+]/g, '').trim().replace('+', '');
        if (cleaned.startsWith('0')) cleaned = '94' + cleaned.slice(1);
        if (cleaned.length === 9 && !cleaned.startsWith('94')) cleaned = '94' + cleaned;
        window.open(`https://wa.me/${cleaned}?text=${encodeURIComponent(message || '')}`, '_blank');
    };

    const activeGradeDisplayFee = selectedGrade !== 'All Grades' && selectedSubject !== 'All Subjects'
        ? resolveClassTuteFee(selectedSubject, selectedGrade)
        : null;

    return (
        <div className="tm-root" style={{ maxWidth: 1240, margin: '0 auto', position: 'relative', paddingBottom: 60 }}>
            <style>{`
                .tm-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 14px;
                    margin-bottom: 24px;
                }
                .tm-term-matrix {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(135px, 1fr));
                    gap: 10px;
                }
                .tm-price-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }
                @media (max-width: 960px) {
                    .tm-stats-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    .tm-student-card {
                        flex-direction: column;
                        align-items: stretch !important;
                    }
                    .tm-term-matrix {
                        width: 100%;
                    }
                }
                @media (max-width: 600px) {
                    .tm-hero {
                        padding: 20px 16px !important;
                    }
                    .tm-term-matrix {
                        grid-template-columns: 1fr;
                    }
                    .tm-price-grid {
                        grid-template-columns: 1fr;
                    }
                    .tm-hero-right {
                        width: 100%;
                        justify-content: space-between !important;
                    }
                }
            `}</style>

            {/* ═══ HERO BANNER ═══ */}
            <motion.div
                className="tm-hero"
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                style={{
                    background: isDark
                        ? 'radial-gradient(120% 120% at 0% 0%, rgba(91, 141, 239, 0.22) 0%, rgba(6, 182, 212, 0.1) 50%, rgba(20, 23, 30, 0.75) 100%)'
                        : 'radial-gradient(120% 120% at 0% 0%, rgba(91, 141, 239, 0.12) 0%, rgba(6, 182, 212, 0.06) 50%, rgba(255, 255, 255, 0.95) 100%)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(91, 141, 239, 0.18)',
                    borderRadius: 22,
                    padding: '26px 28px',
                    marginBottom: 24,
                    boxShadow: isDark ? '0 20px 40px -15px rgba(0,0,0,0.5)' : '0 20px 35px -15px rgba(91, 141, 239,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 20
                }}
            >
                <div style={{ flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                        <span style={{
                            padding: '4px 10px',
                            borderRadius: 8,
                            background: 'rgba(91, 141, 239, 0.15)',
                            color: '#5b8def',
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                        }}>
                            {selectedSubject} • Class Tutes
                        </span>
                        <span style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#22c58b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6
                        }}>
                            <span style={{
                                width: 7, height: 7, borderRadius: '50%',
                                background: '#22c58b',
                                boxShadow: '0 0 8px #22c58b'
                            }} />
                            Hutch SIM Gateway Ready
                        </span>
                    </div>
                    <h1 style={{
                        margin: 0,
                        fontSize: 'clamp(20px, 3vw, 32px)',
                        fontWeight: 900,
                        letterSpacing: '-0.7px',
                        color: isDark ? '#f8fafc' : '#0f172a',
                        lineHeight: 1.2
                    }}>
                        Term Tute Distribution (වාර ටියුට් නිකුත් කිරීම)
                    </h1>
                    <p style={{
                        margin: '6px 0 0',
                        fontSize: 13.5,
                        color: isDark ? '#94a3b8' : '#64748b',
                        fontWeight: 500
                    }}>
                        {activeGradeDisplayFee !== null
                            ? `${selectedSubject} (${selectedGrade}) Tute Price: Rs. ${activeGradeDisplayFee.toLocaleString()} • Editable per class`
                            : `Default Tute Price: Rs. ${(priceConfig.defaultPrice ?? 400).toLocaleString()} • Custom prices supported per class & grade`}
                    </p>
                </div>

                {/* Right Controls: Edit Class Prices + Total Collection */}
                <div className="tm-hero-right" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap'
                }}>
                    <motion.button
                        whileHover={{ scale: 1.03, y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => openPriceModal()}
                        style={{
                            border: 'none',
                            cursor: 'pointer',
                            padding: '12px 18px',
                            borderRadius: 14,
                            background: 'linear-gradient(135deg, #5b8def 0%, #3b6ce6 100%)',
                            color: '#fff',
                            fontWeight: 800,
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            boxShadow: '0 6px 18px rgba(91, 141, 239, 0.35)'
                        }}
                    >
                        <span>🏷️</span>
                        <span>Edit Tute Prices</span>
                    </motion.button>

                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        background: isDark ? 'rgba(20, 23, 30, 0.65)' : 'rgba(255, 255, 255, 0.85)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                        borderRadius: 16,
                        padding: '10px 18px'
                    }}>
                        <div>
                            <div style={{
                                fontSize: 10,
                                color: isDark ? '#94a3b8' : '#64748b',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.8px'
                            }}>
                                Total Tute Collection
                            </div>
                            <div style={{
                                fontSize: 22,
                                fontWeight: 900,
                                color: '#22c58b',
                                letterSpacing: '-0.5px'
                            }}>
                                Rs. {stats.totalRevenue.toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* ═══ STATS ROW ═══ */}
            <div className="tm-stats-grid">
                <div style={{
                    background: isDark ? 'rgba(20, 23, 30, 0.7)' : 'rgba(255, 255, 255, 0.85)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                    borderRadius: 16,
                    padding: '16px 18px',
                    backdropFilter: 'blur(16px)'
                }}>
                    <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>Total Students</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#5b8def', marginTop: 4 }}>
                        {selectedGrade === 'All Grades' ? subjectStudents.length : displayedStudents.length}
                        <span style={{ fontSize: 12, fontWeight: 500, color: isDark ? '#94a3b8' : '#64748b', marginLeft: 6 }}>
                            ({selectedGrade === 'All Grades' ? selectedSubject : selectedGrade})
                        </span>
                    </div>
                </div>
                <div style={{
                    background: isDark ? 'rgba(20, 23, 30, 0.7)' : 'rgba(255, 255, 255, 0.85)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                    borderRadius: 16,
                    padding: '16px 18px',
                    backdropFilter: 'blur(16px)'
                }}>
                    <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>Term 1 Issued</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#22c58b', marginTop: 4 }}>{stats.totalIssuedTerm1}</div>
                </div>
                <div style={{
                    background: isDark ? 'rgba(20, 23, 30, 0.7)' : 'rgba(255, 255, 255, 0.85)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                    borderRadius: 16,
                    padding: '16px 18px',
                    backdropFilter: 'blur(16px)'
                }}>
                    <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>Term 2 Issued</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>{stats.totalIssuedTerm2}</div>
                </div>
                <div style={{
                    background: isDark ? 'rgba(20, 23, 30, 0.7)' : 'rgba(255, 255, 255, 0.85)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)',
                    borderRadius: 16,
                    padding: '16px 18px',
                    backdropFilter: 'blur(16px)'
                }}>
                    <div style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>Term 3 Issued</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#7c8cf8', marginTop: 4 }}>{stats.totalIssuedTerm3}</div>
                </div>
            </div>

            {/* ═══ FILTER & SEARCH BAR ═══ */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14,
                marginBottom: 20
            }}>
                {/* Grade Pills with Student Counts + Class Tute Price */}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 500px' }}>
                    {subjectsList.length > 1 && (
                        <select
                            value={selectedSubject}
                            onChange={(e) => setSelectedSubject(e.target.value)}
                            style={{
                                padding: '8px 12px',
                                borderRadius: 12,
                                border: isDark ? '1px solid rgba(91, 141, 239,0.35)' : '1px solid rgba(91, 141, 239,0.25)',
                                background: isDark ? 'rgba(91, 141, 239, 0.14)' : 'rgba(91, 141, 239, 0.08)',
                                color: isDark ? '#e0e7ff' : '#312e81',
                                fontWeight: 700,
                                fontSize: 13,
                                cursor: 'pointer',
                                outline: 'none'
                            }}
                        >
                            {subjectsList.map(sub => (
                                <option key={sub._id} value={sub.name} style={{ background: isDark ? '#0f172a' : '#fff', color: isDark ? '#f8fafc' : '#0f172a' }}>
                                    {sub.name}
                                </option>
                            ))}
                        </select>
                    )}

                    {availableGrades.map(g => {
                        const active = selectedGrade === g;
                        const count = gradeCounts[g] || 0;
                        const gPrice = g !== 'All Grades' ? resolveClassTuteFee(selectedSubject, g) : null;
                        return (
                            <motion.button
                                key={g}
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setSelectedGrade(g)}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: 12,
                                    border: active ? '1px solid #5b8def' : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
                                    background: active ? '#5b8def' : isDark ? 'rgba(20, 23, 30, 0.65)' : 'rgba(255,255,255,0.85)',
                                    color: active ? '#fff' : isDark ? '#cbd5e1' : '#475569',
                                    fontWeight: 700,
                                    fontSize: 12.5,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    boxShadow: active ? '0 4px 14px rgba(91, 141, 239,0.35)' : 'none'
                                }}
                            >
                                <span>{g}</span>
                                {gPrice !== null && (
                                    <span style={{
                                        fontSize: 10.5,
                                        opacity: active ? 0.9 : 0.75,
                                        fontWeight: 600
                                    }}>
                                        (Rs.{gPrice})
                                    </span>
                                )}
                                <span style={{
                                    padding: '1px 6px',
                                    borderRadius: 8,
                                    fontSize: 11,
                                    fontWeight: 800,
                                    background: active ? 'rgba(255,255,255,0.25)' : isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                    color: active ? '#fff' : isDark ? '#94a3b8' : '#64748b'
                                }}>
                                    {count}
                                </span>
                            </motion.button>
                        );
                    })}
                </div>

                {/* Search Input */}
                <div style={{ position: 'relative', minWidth: 240, flex: '1 1 260px', maxWidth: 420 }}>
                    <span style={{
                        position: 'absolute',
                        left: 14,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: 15,
                        opacity: 0.6
                    }}>🔍</span>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search student name, index, or mobile..."
                        style={{
                            width: '100%',
                            padding: '10px 14px 10px 40px',
                            borderRadius: 12,
                            background: isDark ? 'rgba(20, 23, 30, 0.7)' : 'rgba(255, 255, 255, 0.85)',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0,0,0,0.1)',
                            color: isDark ? '#f8fafc' : '#0f172a',
                            fontSize: 14,
                            outline: 'none',
                            boxSizing: 'border-box'
                        }}
                    />
                </div>
            </div>

            {/* ═══ ALERT POPUP ═══ */}
            <AnimatePresence>
                {alertData && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        style={{
                            padding: '16px 20px',
                            borderRadius: 14,
                            marginBottom: 20,
                            background: alertData.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                            border: `1px solid ${alertData.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 12
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: 24 }}>{alertData.type === 'success' ? '✅' : '⚠️'}</span>
                            <div>
                                <div style={{ fontWeight: 800, fontSize: 14, color: alertData.type === 'success' ? '#22c58b' : '#f05d76' }}>
                                    {alertData.title}
                                </div>
                                <div style={{ fontSize: 12.5, color: isDark ? '#cbd5e1' : '#475569', marginTop: 2 }}>
                                    {alertData.message} • <strong>Hutch SIM SMS:</strong> {alertData.smsStatus || 'sent'}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            {alertData.smsMessage && alertData.mobile && (
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => openDefaultSMS(alertData.mobile, alertData.smsMessage)}
                                    style={{
                                        padding: '7px 14px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: '#3b82f6',
                                        color: '#fff',
                                        fontSize: 12,
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6
                                    }}
                                >
                                    <span>📱</span>
                                    <span>Send SMS</span>
                                </motion.button>
                            )}
                            {alertData.waMessage && alertData.mobile && (
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => openWhatsApp(alertData.mobile, alertData.waMessage)}
                                    style={{
                                        padding: '7px 14px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: '#22c55e',
                                        color: '#fff',
                                        fontSize: 12,
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6
                                    }}
                                >
                                    <span>💬</span>
                                    <span>Share WhatsApp</span>
                                </motion.button>
                            )}
                            <button
                                onClick={() => setAlertData(null)}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: isDark ? '#94a3b8' : '#64748b',
                                    fontSize: 18,
                                    cursor: 'pointer',
                                    padding: '4px 8px'
                                }}
                            >
                                ✕
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══ STUDENTS LIST / CARDS ═══ */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: isDark ? '#94a3b8' : '#64748b' }}>
                    <div style={{ fontSize: 28, marginBottom: 12 }}>⏳</div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>Loading Students...</div>
                </div>
            ) : displayedStudents.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    borderRadius: 18,
                    background: isDark ? 'rgba(20, 23, 30, 0.5)' : 'rgba(255, 255, 255, 0.7)',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0,0,0,0.06)'
                }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>📚</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: isDark ? '#f8fafc' : '#0f172a' }}>
                        No {selectedSubject} students found {selectedGrade !== 'All Grades' ? `in ${selectedGrade}` : ''}
                    </div>
                    <div style={{ fontSize: 13, color: isDark ? '#94a3b8' : '#64748b', marginTop: 4 }}>
                        {searchTerm ? 'Try adjusting your search criteria.' : `Make sure students are enrolled in ${selectedSubject}.`}
                    </div>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {displayedStudents.map((student) => (
                        <motion.div
                            className="tm-student-card"
                            key={student._id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{
                                background: isDark ? 'rgba(20, 23, 30, 0.75)' : 'rgba(255, 255, 255, 0.9)',
                                backdropFilter: 'blur(16px)',
                                WebkitBackdropFilter: 'blur(16px)',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(16, 20, 28, 0.08)',
                                borderRadius: 18,
                                padding: '18px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 16,
                                boxShadow: isDark ? '0 10px 25px -10px rgba(0,0,0,0.4)' : '0 10px 20px -10px rgba(0,0,0,0.05)'
                            }}
                        >
                            {/* Student Meta */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 260px' }}>
                                <div style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 13,
                                    background: 'linear-gradient(135deg, #5b8def 0%, #7c8cf8 100%)',
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 800,
                                    fontSize: 16,
                                    flexShrink: 0
                                }}>
                                    {student.name ? student.name.charAt(0).toUpperCase() : 'S'}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                    <div style={{
                                        fontWeight: 800,
                                        fontSize: 15,
                                        color: isDark ? '#f8fafc' : '#0f172a',
                                        wordBreak: 'break-word'
                                    }}>
                                        {student.name}
                                    </div>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 7,
                                        marginTop: 4,
                                        fontSize: 12,
                                        color: isDark ? '#94a3b8' : '#64748b',
                                        flexWrap: 'wrap'
                                    }}>
                                        <span style={{
                                            fontFamily: 'monospace',
                                            padding: '2px 6px',
                                            borderRadius: 5,
                                            background: isDark ? 'rgba(6,182,212,0.12)' : 'rgba(6,182,212,0.08)',
                                            color: '#38bdf8',
                                            fontWeight: 700
                                        }}>
                                            {student.indexNumber}
                                        </span>
                                        <span>•</span>
                                        <span style={{ fontWeight: 600 }}>{student.grade}</span>
                                        <span>•</span>
                                        <span>{student.mobile || 'No Mobile'}</span>
                                        <span>•</span>
                                        <span style={{ color: '#5b8def', fontWeight: 600 }}>{student.subjectName}</span>
                                        <button
                                            type="button"
                                            onClick={() => openPriceModal(student.subjectName)}
                                            title="Click to edit tute price for this class"
                                            style={{
                                                border: '1px solid rgba(91, 141, 239,0.3)',
                                                background: 'rgba(91, 141, 239,0.1)',
                                                color: '#818cf8',
                                                borderRadius: 6,
                                                padding: '1px 7px',
                                                fontSize: 11,
                                                fontWeight: 700,
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Rs. {student.configuredFee} ✎
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* 3 Terms Matrix Controls */}
                            <div className="tm-term-matrix">
                                {[1, 2, 3].map(termNum => {
                                    const termData = student.terms.find(t => t.term === termNum) || {
                                        term: termNum,
                                        paid: false,
                                        issued: false,
                                        fee: student.configuredFee
                                    };
                                    const isIssued = termData.issued || termData.paid;
                                    const displayFee = isIssued ? (termData.fee ?? student.configuredFee) : student.configuredFee;
                                    const loadingKey = `${student._id}-${termNum}`;
                                    const isLoading = actionLoading[loadingKey];

                                    return (
                                        <div
                                            key={termNum}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: 14,
                                                background: isIssued
                                                    ? (isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.08)')
                                                    : (isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.06)'),
                                                border: `1px solid ${isIssued ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.25)'}`,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 6,
                                                alignItems: 'center'
                                            }}
                                        >
                                            <div style={{
                                                fontSize: 11,
                                                fontWeight: 800,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.8px',
                                                color: isIssued ? '#22c58b' : '#f0a534'
                                            }}>
                                                Term {termNum}
                                            </div>

                                            {isIssued ? (
                                                <div style={{ textAlign: 'center' }}>
                                                    <div style={{
                                                        fontSize: 12,
                                                        fontWeight: 700,
                                                        color: '#22c58b',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: 4
                                                    }}>
                                                        <span>✓</span>
                                                        <span>Issued (Rs. {Number(displayFee).toLocaleString()})</span>
                                                        <button
                                                            type="button"
                                                            disabled={isLoading}
                                                            onClick={() => handleEditIssuedFee(student, termNum, displayFee)}
                                                            title="Edit issued tute price"
                                                            style={{
                                                                border: 'none',
                                                                background: 'rgba(16, 185, 129, 0.16)',
                                                                color: '#22c58b',
                                                                borderRadius: 5,
                                                                padding: '1px 5px',
                                                                fontSize: 10,
                                                                fontWeight: 800,
                                                                cursor: isLoading ? 'not-allowed' : 'pointer'
                                                            }}
                                                        >
                                                            ✎
                                                        </button>
                                                    </div>

                                                    <div style={{ display: 'flex', gap: 6, marginTop: 6, justifyContent: 'center' }}>
                                                        {/* Re-send SMS button */}
                                                        <motion.button
                                                            whileHover={{ scale: 1.08 }}
                                                            whileTap={{ scale: 0.92 }}
                                                            onClick={() => handleResendSMS(student, termNum, displayFee)}
                                                            title="Resend SMS"
                                                            style={{
                                                                padding: '3px 8px',
                                                                borderRadius: 6,
                                                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                                                background: 'transparent',
                                                                color: '#22c58b',
                                                                fontSize: 10,
                                                                fontWeight: 700,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            📨 SMS
                                                        </motion.button>

                                                        {/* Toggle back to pending */}
                                                        <motion.button
                                                            whileHover={{ scale: 1.08 }}
                                                            whileTap={{ scale: 0.92 }}
                                                            onClick={() => handleToggleTute(student, termNum)}
                                                            title="Revert to Pending"
                                                            style={{
                                                                padding: '3px 8px',
                                                                borderRadius: 6,
                                                                border: '1px solid rgba(244, 63, 94, 0.3)',
                                                                background: 'transparent',
                                                                color: '#f05d76',
                                                                fontSize: 10,
                                                                fontWeight: 700,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            ↺ Revert
                                                        </motion.button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <motion.button
                                                    whileHover={{ scale: 1.04 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    disabled={isLoading}
                                                    onClick={() => handleIssueTute(student, termNum, displayFee)}
                                                    style={{
                                                        width: '100%',
                                                        padding: '6px 12px',
                                                        borderRadius: 10,
                                                        border: 'none',
                                                        background: 'linear-gradient(135deg, #f0a534 0%, #f97316 100%)',
                                                        color: '#fff',
                                                        fontSize: 12,
                                                        fontWeight: 800,
                                                        cursor: isLoading ? 'not-allowed' : 'pointer',
                                                        boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                                                        opacity: isLoading ? 0.6 : 1
                                                    }}
                                                >
                                                    {isLoading ? 'Issuing…' : `Issue (Rs. ${Number(displayFee).toLocaleString()})`}
                                                </motion.button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* ═══ EDIT PER-CLASS TUTE PRICES MODAL ═══ */}
            <AnimatePresence>
                {priceModalOpen && (
                    <div
                        style={{
                            position: 'fixed',
                            inset: 0,
                            zIndex: 1300,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 16,
                            background: 'rgba(0, 0, 0, 0.68)',
                            backdropFilter: 'blur(8px)',
                            WebkitBackdropFilter: 'blur(8px)'
                        }}
                    >
                        <div onClick={() => !savingPrices && setPriceModalOpen(false)} style={{ position: 'absolute', inset: 0 }} />
                        <motion.form
                            onSubmit={handleSavePrices}
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            style={{
                                position: 'relative',
                                zIndex: 2,
                                width: '100%',
                                maxWidth: 640,
                                maxHeight: '88vh',
                                display: 'flex',
                                flexDirection: 'column',
                                borderRadius: 22,
                                background: isDark ? '#0f172a' : '#ffffff',
                                border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(16, 20, 28, 0.12)',
                                boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
                                color: isDark ? '#f8fafc' : '#0f172a',
                                overflow: 'hidden'
                            }}
                        >
                            {/* Modal Header */}
                            <div style={{
                                padding: '20px 24px',
                                borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 12
                            }}>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                                        🏷️ Edit Tute Prices by Class
                                    </h2>
                                    <p style={{ margin: '3px 0 0', fontSize: 12.5, color: isDark ? '#94a3b8' : '#64748b' }}>
                                        Configure separate tute prices per subject & grade. Blank classes fall back to subject/default price.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => !savingPrices && setPriceModalOpen(false)}
                                    style={{
                                        width: 32, height: 32, borderRadius: 10,
                                        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
                                        background: 'transparent',
                                        color: isDark ? '#cbd5e1' : '#475569',
                                        cursor: 'pointer', fontWeight: 700
                                    }}
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
                                {priceSaveMsg && (
                                    <div style={{
                                        padding: '10px 14px',
                                        borderRadius: 12,
                                        marginBottom: 16,
                                        fontSize: 13,
                                        fontWeight: 700,
                                        background: priceSaveMsg.type === 'success' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)',
                                        color: priceSaveMsg.type === 'success' ? '#22c58b' : '#f05d76',
                                        border: `1px solid ${priceSaveMsg.type === 'success' ? 'rgba(16,185,129,0.35)' : 'rgba(244,63,94,0.35)'}`
                                    }}>
                                        {priceSaveMsg.text}
                                    </div>
                                )}

                                {/* Global Default + Subject Selector */}
                                <div className="tm-price-grid" style={{ marginBottom: 20 }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 6, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase' }}>
                                            Global Default Price (Rs.)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={draftDefaultPrice}
                                            onChange={(e) => setDraftDefaultPrice(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                borderRadius: 10,
                                                border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.15)',
                                                background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                                                color: 'inherit',
                                                fontSize: 14,
                                                fontWeight: 700
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 6, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase' }}>
                                            Subject
                                        </label>
                                        <select
                                            value={priceModalSubject}
                                            onChange={(e) => handlePriceModalSubjectChange(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                borderRadius: 10,
                                                border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.15)',
                                                background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                                                color: 'inherit',
                                                fontSize: 14,
                                                fontWeight: 700
                                            }}
                                        >
                                            {(subjectsList.length > 0 ? subjectsList : [{ _id: 'math', name: 'Mathematics' }]).map(s => (
                                                <option key={s._id} value={s.name} style={{ background: isDark ? '#0f172a' : '#fff' }}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Subject Default Fee */}
                                <div style={{
                                    padding: '12px 14px',
                                    borderRadius: 14,
                                    marginBottom: 18,
                                    background: isDark ? 'rgba(91, 141, 239,0.08)' : 'rgba(91, 141, 239,0.05)',
                                    border: '1px solid rgba(91, 141, 239,0.2)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: 12
                                }}>
                                    <div>
                                        <div style={{ fontSize: 13, fontWeight: 800 }}>
                                            {priceModalSubject} Default Price
                                        </div>
                                        <div style={{ fontSize: 11.5, color: isDark ? '#94a3b8' : '#64748b' }}>
                                            Used for grades without an explicit override below
                                        </div>
                                    </div>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder={draftDefaultPrice || '400'}
                                        value={draftSubjectFee}
                                        onChange={(e) => setDraftSubjectFee(e.target.value)}
                                        style={{
                                            width: 130,
                                            padding: '8px 12px',
                                            borderRadius: 10,
                                            border: isDark ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(0,0,0,0.15)',
                                            background: isDark ? 'rgba(20, 23, 30, 0.8)' : '#ffffff',
                                            color: 'inherit',
                                            fontSize: 14,
                                            fontWeight: 800,
                                            textAlign: 'right'
                                        }}
                                    />
                                </div>

                                {/* Per-Grade Class Prices */}
                                <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.7px', color: isDark ? '#94a3b8' : '#64748b', marginBottom: 10 }}>
                                    Grade-Specific Overrides ({priceModalSubject})
                                </div>

                                <div className="tm-price-grid">
                                    {(() => {
                                        const seenNorm = new Set();
                                        const uniqueGrades = [];
                                        [...gradesList, ...DEFAULT_GRADES].forEach(g => {
                                            const norm = normalizeGradeKey(g);
                                            if (norm && !seenNorm.has(norm)) {
                                                seenNorm.add(norm);
                                                uniqueGrades.push(g);
                                            }
                                        });
                                        uniqueGrades.sort((a, b) => {
                                            const na = getGradeNumber(a) || 999;
                                            const nb = getGradeNumber(b) || 999;
                                            return na !== nb ? na - nb : a.localeCompare(b);
                                        });
                                        return uniqueGrades;
                                    })().map(gradeName => {
                                        const key = `${priceModalSubject}::${gradeName}`;
                                        let matchedKey = key;
                                        let rawDraftVal = draftClassPrices[key];
                                        if (rawDraftVal === undefined) {
                                            const subjLower = String(priceModalSubject || '').trim().toLowerCase();
                                            const gradeNorm = normalizeGradeKey(gradeName);
                                            for (const [k, v] of Object.entries(draftClassPrices)) {
                                                const sep = k.indexOf('::');
                                                if (sep === -1) continue;
                                                if (k.slice(0, sep).trim().toLowerCase() === subjLower && normalizeGradeKey(k.slice(sep + 2)) === gradeNorm) {
                                                    matchedKey = k;
                                                    rawDraftVal = v;
                                                    break;
                                                }
                                            }
                                        }
                                        const currentVal = rawDraftVal !== undefined ? String(rawDraftVal) : '';
                                        const fallbackPlaceholder = draftSubjectFee || draftDefaultPrice || '400';

                                        return (
                                            <div
                                                key={key}
                                                style={{
                                                    padding: '10px 12px',
                                                    borderRadius: 12,
                                                    background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                                    border: currentVal !== ''
                                                        ? '1px solid rgba(16,185,129,0.4)'
                                                        : (isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)'),
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 10
                                                }}
                                            >
                                                <span style={{ fontSize: 13, fontWeight: 700 }}>{gradeName}</span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <span style={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b' }}>Rs.</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        placeholder={fallbackPlaceholder}
                                                        value={currentVal}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setDraftClassPrices(prev => {
                                                                const next = { ...prev };
                                                                if (matchedKey !== key) delete next[matchedKey];
                                                                if (val === '') delete next[key];
                                                                else next[key] = val;
                                                                return next;
                                                            });
                                                        }}
                                                        style={{
                                                            width: 92,
                                                            padding: '6px 8px',
                                                            borderRadius: 8,
                                                            border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.15)',
                                                            background: isDark ? 'rgba(20, 23, 30, 0.8)' : '#fff',
                                                            color: 'inherit',
                                                            fontSize: 13,
                                                            fontWeight: 700,
                                                            textAlign: 'right'
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div style={{
                                padding: '16px 24px',
                                borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(16, 20, 28, 0.08)',
                                display: 'flex',
                                justifyContent: 'flex-end',
                                gap: 10
                            }}>
                                <button
                                    type="button"
                                    disabled={savingPrices}
                                    onClick={() => setPriceModalOpen(false)}
                                    style={{
                                        padding: '9px 18px',
                                        borderRadius: 10,
                                        border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.12)',
                                        background: 'transparent',
                                        color: isDark ? '#cbd5e1' : '#475569',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPrices}
                                    style={{
                                        padding: '9px 22px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #22c58b 0%, #059669 100%)',
                                        color: '#fff',
                                        fontWeight: 800,
                                        cursor: savingPrices ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 4px 14px rgba(16,185,129,0.35)'
                                    }}
                                >
                                    {savingPrices ? 'Saving…' : 'Save Prices'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

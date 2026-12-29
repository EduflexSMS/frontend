import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import { MotionConfig } from 'framer-motion';
import { ThemeContextProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import ViewStudents from './pages/ViewStudents';
import LoginPage from './pages/LoginPage';
import PrivateRoute from './components/PrivateRoute';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AddStudent from './pages/AddStudent';
import ClassReport from './pages/ClassReport';
import DailyReport from './pages/DailyReport';
import AddSubject from './pages/AddSubject';
import Dashboard from './pages/Dashboard';
import Teachers from './pages/Teachers';
import PageTransition from './components/PageTransition';
import QRScanner from './pages/QRScanner';
import POS from './pages/POS';
import Exams from './pages/Exams';
import ParentPortal from './pages/ParentPortal';
import TuteManagement from './pages/TuteManagement';
import WhatsAppGroups from './pages/WhatsAppGroups';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          color: 'var(--text)',
          background: 'var(--bg)',
          textAlign: 'center',
          gap: 12,
        }}>
          <h2 style={{ margin: 0 }}>Something went wrong.</h2>
          <pre style={{
            padding: '12px 16px',
            borderRadius: 12,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            color: 'var(--text-2)',
            fontSize: 13,
            maxWidth: 640,
            overflowX: 'auto',
          }}>{this.state.error && this.state.error.toString()}</pre>
        </div>
      );
    }

    return this.props.children;
  }
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
      <Routes location={location}>
      <Route path="/login" element={
        <PageTransition>
          <LoginPage />
        </PageTransition>
      } />
      <Route path="/portal" element={
        <PageTransition>
          <ParentPortal />
        </PageTransition>
      } />

      {/* Protected Routes */}
      <Route element={<PrivateRoute />}>
        {/* Admin Routes */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<ViewStudents />} />
          <Route path="add-student" element={<AddStudent />} />
          <Route path="add-subject" element={<AddSubject />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="reports" element={<ClassReport />} />
          <Route path="exams" element={<Exams />} />
          <Route path="daily-report" element={<DailyReport />} />
          <Route path="pos" element={<POS />} />
          <Route path="tutes" element={<TuteManagement />} />
          <Route path="whatsapp" element={<WhatsAppGroups />} />
        </Route>

        {/* Role-Based Dashboards */}
        <Route path="/student-dashboard" element={
          <PageTransition>
            <StudentDashboard />
          </PageTransition>
        } />
        <Route path="/teacher-dashboard" element={
          <PageTransition>
            <TeacherDashboard />
          </PageTransition>
        } />
        <Route path="/teacher/exams" element={
          <PageTransition>
            <Exams isTeacherView={true} />
          </PageTransition>
        } />
        <Route path="/qr-scanner" element={
          <PageTransition>
            <QRScanner />
          </PageTransition>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      <ThemeContextProvider>
        <CssBaseline />
        <ErrorBoundary>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </ErrorBoundary>
      </ThemeContextProvider>
    </MotionConfig>
  );
}

export default App;

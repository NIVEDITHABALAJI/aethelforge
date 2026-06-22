import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import AuthPage from './pages/Auth';
import DashboardPage from './pages/Dashboard';
import DebatePage from './pages/Debate';
import InterviewPage from './pages/Interview';
import QuizPage from './pages/Quiz';
import FlashcardsPage from './pages/Flashcards';
import NotesPage from './pages/Notes';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="loading-screen"><span className="spinner"></span> Loading AethelForge...</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1a1828', color: '#e8e4f0', border: '1px solid rgba(167,139,250,0.2)' },
          }}
        />
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="debate" element={<DebatePage />} />
            <Route path="interview" element={<InterviewPage />} />
            <Route path="quiz" element={<QuizPage />} />
            <Route path="flashcards" element={<FlashcardsPage />} />
            <Route path="notes" element={<NotesPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

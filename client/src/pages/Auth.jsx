import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import './Auth.css';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password };

      const res = await api.post(endpoint, payload);
      login(res.data.user, res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setForm({ name: '', email: '', password: '' });
    setError('');
  };

  return (
    <div className="auth-root">
      <div className="auth-bg">
        <div className="auth-grid"></div>
        {[...Array(6)].map((_, i) => (
          <div key={i} className={`orb orb-${i+1}`}></div>
        ))}
      </div>

      <div className="auth-left">
        <div className="brand">
          <div className="brand-icon">
            <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <polygon points="20,3 37,12 37,28 20,37 3,28 3,12" fill="none" stroke="#a78bfa" strokeWidth="1.5"/>
              <polygon points="20,10 30,16 30,24 20,30 10,24 10,16" fill="none" stroke="#7c3aed" strokeWidth="1"/>
              <circle cx="20" cy="20" r="4" fill="#a78bfa"/>
              <line x1="20" y1="3" x2="20" y2="10" stroke="#a78bfa" strokeWidth="1"/>
              <line x1="37" y1="12" x2="30" y2="16" stroke="#a78bfa" strokeWidth="1"/>
              <line x1="37" y1="28" x2="30" y2="24" stroke="#a78bfa" strokeWidth="1"/>
              <line x1="20" y1="37" x2="20" y2="30" stroke="#a78bfa" strokeWidth="1"/>
              <line x1="3" y1="28" x2="10" y2="24" stroke="#a78bfa" strokeWidth="1"/>
              <line x1="3" y1="12" x2="10" y2="16" stroke="#a78bfa" strokeWidth="1"/>
            </svg>
          </div>
          <span className="brand-name">AethelForge</span>
        </div>

        <div className="hero-text">
          <h1>Forge your <em>mastery.</em></h1>
          <p>Debate with AI. Ace mock interviews. Generate quizzes, flashcards, and smart notes — all in one intelligent study arena.</p>
        </div>

        <div className="modules-preview">
          {[
            { icon: '⚔', label: 'AI Debate Arena' },
            { icon: '💼', label: 'Mock Interviews' },
            { icon: '🧠', label: 'Smart Quizzes' },
            { icon: '🃏', label: 'Flashcard Decks' },
            { icon: '📝', label: 'Smart Notes' },
            { icon: '📊', label: 'Progress Tracker' },
          ].map((m) => (
            <div key={m.label} className="mod-chip">
              <span>{m.icon}</span> {m.label}
            </div>
          ))}
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="card-header">
            <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
            <p>{mode === 'login' ? 'Sign in to continue your journey' : 'Start forging your mastery today'}</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="e.g. Arjun Sharma"
                  value={form.name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                value={form.password}
                onChange={handleChange}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && <div className="error-msg" role="alert">{error}</div>}

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <span className="spinner"></span>
              ) : (
                mode === 'login' ? 'Sign in to AethelForge' : 'Create my account'
              )}
            </button>
          </form>

          <div className="switch-mode">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button onClick={switchMode} className="switch-btn">
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import './Interview.css';

const ROLES = [
  { key: 'fullstack',     label: 'Full Stack Developer', icon: '💻' },
  { key: 'frontend',      label: 'Frontend Developer',   icon: '🎨' },
  { key: 'backend',       label: 'Backend Developer',    icon: '⚙️' },
  { key: 'sde',           label: 'Software Engineer',    icon: '🛠️' },
  { key: 'data_analyst',  label: 'Data Analyst',         icon: '📊' },
  { key: 'product_manager', label: 'Product Manager',   icon: '📋' },
  { key: 'mba',           label: 'MBA / Business Analyst', icon: '💼' },
  { key: 'devops',        label: 'DevOps Engineer',      icon: '🔧' },
];

const LEVELS = ['fresher', 'junior', 'mid-level'];

export default function InterviewPage() {
  const [phase, setPhase] = useState('setup'); // setup | interview | result
  const [role, setRole] = useState('');
  const [level, setLevel] = useState('fresher');
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [roleName, setRoleName] = useState('');

  const startInterview = async () => {
    if (!role) return toast.error('Please select a role');
    setLoading(true);
    try {
      const res = await api.post('/interview/questions', { role, level });
      setQuestions(res.data.questions);
      setRoleName(res.data.role);
      setPhase('interview');
      setCurrentQ(0);
      setFeedbacks([]);
    } catch {
      toast.error('Failed to generate questions. Check your API key.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return toast.error('Please type your answer');
    setLoading(true);
    try {
      const q = questions[currentQ];
      const res = await api.post('/interview/feedback', { role: roleName, question: q.question, answer });
      const newFeedbacks = [...feedbacks, { question: q, answer, feedback: res.data }];
      setFeedbacks(newFeedbacks);
      setAnswer('');

      if (currentQ + 1 >= questions.length) {
        const avg = newFeedbacks.reduce((s, f) => s + f.feedback.score, 0) / newFeedbacks.length;
        await api.post('/interview/complete', { role: roleName, averageScore: avg, totalQuestions: questions.length });
        setPhase('result');
      } else {
        setCurrentQ(i => i + 1);
      }
    } catch {
      toast.error('Failed to get feedback');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setPhase('setup'); setRole(''); setQuestions([]);
    setCurrentQ(0); setAnswer(''); setFeedbacks([]);
  };

  const avgScore = feedbacks.length
    ? Math.round(feedbacks.reduce((s, f) => s + f.feedback.score, 0) / feedbacks.length * 10)
    : 0;

  return (
    <div className="interview-page">
      {phase === 'setup' && (
        <div>
          <div className="page-header">
            <h1>💼 Mock Interview</h1>
            <p>Select your target role and get 5 AI-generated interview questions with instant feedback.</p>
          </div>
          <div className="card">
            <div className="field-group" style={{ marginBottom: '1.5rem' }}>
              <label className="field-label">Select Role</label>
              <div className="role-grid">
                {ROLES.map(r => (
                  <button key={r.key}
                    className={`role-card ${role === r.key ? 'active' : ''}`}
                    onClick={() => setRole(r.key)}>
                    <span className="role-icon">{r.icon}</span>
                    <span className="role-label">{r.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: '1.5rem' }}>
              <label className="field-label">Experience Level</label>
              <div className="level-toggle">
                {LEVELS.map(l => (
                  <button key={l} className={`level-btn ${level === l ? 'active' : ''}`}
                    onClick={() => setLevel(l)}>
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <button className="btn btn-primary" onClick={startInterview} disabled={loading || !role}>
              {loading ? <span className="spinner"></span> : '🎯 Start Interview'}
            </button>
          </div>
        </div>
      )}

      {phase === 'interview' && questions.length > 0 && (
        <div>
          <div className="interview-header">
            <div>
              <h2>{roleName} Interview</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{level} level · 5 questions</p>
            </div>
            <div className="q-progress">
              {questions.map((_, i) => (
                <div key={i} className={`q-dot ${i < currentQ ? 'done' : i === currentQ ? 'current' : ''}`}></div>
              ))}
            </div>
          </div>

          <div className="question-card card">
            <div className="q-meta">
              <span className="badge badge-purple">{questions[currentQ]?.type}</span>
              <span className="q-num">Question {currentQ + 1} of {questions.length}</span>
            </div>
            <div className="q-text">{questions[currentQ]?.question}</div>
            <div className="hint-box">💡 {questions[currentQ]?.hint}</div>
          </div>

          <div className="answer-area">
            <textarea className="textarea" placeholder="Type your answer here... Be specific and use examples."
              value={answer} onChange={e => setAnswer(e.target.value)} rows={5} disabled={loading} />
            <button className="btn btn-primary" onClick={submitAnswer} disabled={loading || !answer.trim()}>
              {loading ? <span className="spinner"></span> : currentQ + 1 >= questions.length ? '🏁 Submit Final Answer' : '➤ Submit & Next'}
            </button>
          </div>

          {/* Previous feedbacks */}
          {feedbacks.length > 0 && (
            <div className="prev-feedbacks">
              <h3>Previous Answers</h3>
              {feedbacks.map((f, i) => (
                <div className="prev-feedback-card" key={i}>
                  <div className="prev-q">Q{i + 1}: {f.question.question}</div>
                  <div className="prev-score">Score: <strong style={{ color: 'var(--accent)' }}>{f.feedback.score}/10</strong></div>
                  <div className="prev-tip">💡 {f.feedback.tip}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {phase === 'result' && (
        <div>
          <div className="page-header">
            <h1>🎯 Interview Complete!</h1>
            <p>{roleName} · {level}</p>
          </div>

          <div className="result-header-card card">
            <div className="overall-score">
              <div className="big-score" style={{ color: avgScore >= 70 ? 'var(--green)' : avgScore >= 50 ? 'var(--amber)' : 'var(--red)' }}>
                {avgScore}<span style={{ fontSize: '20px' }}>/100</span>
              </div>
              <div className="score-desc">Overall Performance</div>
            </div>
            <div className="score-verdict">
              {avgScore >= 70 ? '🌟 Excellent! Ready for interviews.' : avgScore >= 50 ? '👍 Good effort! Keep practicing.' : '📚 Needs improvement. Review the feedback below.'}
            </div>
          </div>

          <div className="feedbacks-list">
            {feedbacks.map((f, i) => (
              <div className="feedback-detail card" key={i}>
                <div className="fd-header">
                  <span className="fd-q">Q{i + 1}: {f.question.question}</span>
                  <span className="fd-score">{f.feedback.score}/10</span>
                </div>
                <div className="fd-answer"><strong>Your answer:</strong> {f.answer}</div>
                <div className="fd-grid">
                  <div>
                    <div className="fd-section-title">✅ Strengths</div>
                    <ul>{f.feedback.strengths?.map((s, j) => <li key={j}>{s}</li>)}</ul>
                  </div>
                  <div>
                    <div className="fd-section-title">📈 Missing</div>
                    <ul>{f.feedback.weaknesses?.map((s, j) => <li key={j}>{s}</li>)}</ul>
                  </div>
                </div>
                <div className="model-answer"><strong>Model Answer:</strong> {f.feedback.modelAnswer}</div>
              </div>
            ))}
          </div>

          <button className="btn btn-primary" onClick={reset}>💼 New Interview</button>
        </div>
      )}
    </div>
  );
}

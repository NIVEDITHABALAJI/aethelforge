import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import './Debate.css';

const SUGGESTED_TOPICS = [
  'Social media does more harm than good',
  'Artificial Intelligence will replace human jobs',
  'Remote work is better than office work',
  'Online education is as effective as classroom learning',
  'Electric vehicles are the future of transportation',
];

export default function DebatePage() {
  const [phase, setPhase] = useState('setup'); // setup | debate | result
  const [topic, setTopic] = useState('');
  const [userSide, setUserSide] = useState('for');
  const [history, setHistory] = useState([]);
  const [userInput, setUserInput] = useState('');
  const [aiSide, setAiSide] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0);
  const MAX_ROUNDS = 5;

  const startDebate = async () => {
    if (!topic.trim()) return toast.error('Please enter a debate topic');
    setLoading(true);
    try {
      const res = await api.post('/debate/start', { topic, userSide });
      setAiSide(res.data.aiSide);
      setHistory([{ role: 'ai', text: res.data.aiArgument }]);
      setRound(1);
      setPhase('debate');
    } catch {
      toast.error('Failed to start debate. Check your API key.');
    } finally {
      setLoading(false);
    }
  };

  const submitArgument = async () => {
    if (!userInput.trim()) return toast.error('Please enter your argument');
    const newHistory = [...history, { role: 'user', text: userInput }];
    setHistory(newHistory);
    setUserInput('');
    setLoading(true);

    if (round >= MAX_ROUNDS) {
      await scoreDebate(newHistory);
      return;
    }

    try {
      const res = await api.post('/debate/respond', { topic, userSide, history: newHistory, userArgument: userInput });
      setHistory([...newHistory, { role: 'ai', text: res.data.aiResponse }]);
      setRound(r => r + 1);
    } catch {
      toast.error('Failed to get AI response');
    } finally {
      setLoading(false);
    }
  };

  const scoreDebate = async (finalHistory) => {
    try {
      const res = await api.post('/debate/score', { topic, userSide, history: finalHistory });
      setResult(res.data);
      setPhase('result');
    } catch {
      toast.error('Failed to score debate');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setPhase('setup'); setTopic(''); setHistory([]);
    setUserInput(''); setResult(null); setRound(0);
  };

  return (
    <div className="debate-page">
      {/* Setup */}
      {phase === 'setup' && (
        <div className="debate-setup">
          <div className="page-header">
            <h1>⚔️ AI Debate Arena</h1>
            <p>Choose a topic, pick your side, and debate against AI across 5 rounds.</p>
          </div>

          <div className="card setup-card">
            <div className="field-group">
              <label>Debate Topic</label>
              <input className="input" placeholder="e.g. Social media does more harm than good"
                value={topic} onChange={e => setTopic(e.target.value)} />
            </div>

            <div className="field-group">
              <label>Suggested Topics</label>
              <div className="topic-chips">
                {SUGGESTED_TOPICS.map(t => (
                  <button key={t} className={`topic-chip ${topic === t ? 'active' : ''}`}
                    onClick={() => setTopic(t)}>{t}</button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label>Your Side</label>
              <div className="side-toggle">
                <button className={`side-btn ${userSide === 'for' ? 'active-for' : ''}`}
                  onClick={() => setUserSide('for')}>👍 For (Support)</button>
                <button className={`side-btn ${userSide === 'against' ? 'active-against' : ''}`}
                  onClick={() => setUserSide('against')}>👎 Against (Oppose)</button>
              </div>
            </div>

            <button className="btn btn-primary" onClick={startDebate} disabled={loading || !topic.trim()}>
              {loading ? <span className="spinner"></span> : '⚔️ Start Debate'}
            </button>
          </div>
        </div>
      )}

      {/* Debate */}
      {phase === 'debate' && (
        <div className="debate-arena">
          <div className="arena-header">
            <div>
              <h2>"{topic}"</h2>
              <div className="sides-info">
                <span className="badge badge-green">You: {userSide === 'for' ? 'For ✅' : 'Against ❌'}</span>
                <span className="badge badge-red" style={{marginLeft:'8px'}}>AI: {aiSide === 'for' ? 'For ✅' : 'Against ❌'}</span>
              </div>
            </div>
            <div className="round-counter">
              <div className="round-num">{round}</div>
              <div className="round-label">/ {MAX_ROUNDS} rounds</div>
            </div>
          </div>

          <div className="chat-history">
            {history.map((msg, i) => (
              <div key={i} className={`chat-bubble ${msg.role}`}>
                <div className="bubble-label">{msg.role === 'ai' ? '🤖 AI Opponent' : '👤 You'}</div>
                <div className="bubble-text">{msg.text}</div>
              </div>
            ))}
            {loading && (
              <div className="chat-bubble ai">
                <div className="bubble-label">🤖 AI Opponent</div>
                <div className="typing-indicator"><span></span><span></span><span></span></div>
              </div>
            )}
          </div>

          <div className="input-area">
            <textarea className="textarea" placeholder="Type your argument here..."
              value={userInput} onChange={e => setUserInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) submitArgument(); }}
              disabled={loading} rows={3} />
            <div className="input-actions">
              <span className="hint-text">Ctrl+Enter to submit</span>
              <button className="btn btn-primary" onClick={submitArgument}
                disabled={loading || !userInput.trim()}>
                {round >= MAX_ROUNDS ? '🏁 Finish & Score' : '➤ Submit Argument'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Result */}
      {phase === 'result' && result && (
        <div className="debate-result">
          <div className="page-header">
            <h1>🏆 Debate Results</h1>
            <p>"{topic}"</p>
          </div>

          <div className="score-cards">
            <div className="score-card you">
              <div className="score-label">Your Score</div>
              <div className="score-circle" style={{ '--clr': '#a78bfa' }}>{result.userScore}</div>
            </div>
            <div className="vs-divider">VS</div>
            <div className="score-card ai">
              <div className="score-label">AI Score</div>
              <div className="score-circle" style={{ '--clr': '#60a5fa' }}>{result.aiScore}</div>
            </div>
          </div>

          <div className="metrics-row">
            {[['Logic', result.logic], ['Clarity', result.clarity], ['Evidence', result.evidence]].map(([label, val]) => (
              <div className="metric-card" key={label}>
                <div className="metric-label">{label}</div>
                <div className="metric-bar"><div className="metric-fill" style={{ width: `${val * 10}%` }}></div></div>
                <div className="metric-val">{val}/10</div>
              </div>
            ))}
          </div>

          <div className="feedback-grid">
            <div className="feedback-card strengths">
              <h4>✅ Strengths</h4>
              <ul>{result.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
            <div className="feedback-card improvements">
              <h4>📈 Improvements</h4>
              <ul>{result.improvements?.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          </div>

          <div className="verdict-card">
            <h4>⚖️ Verdict</h4>
            <p>{result.verdict}</p>
          </div>

          <button className="btn btn-primary" onClick={reset}>⚔️ New Debate</button>
        </div>
      )}
    </div>
  );
}

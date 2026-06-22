import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import './Quiz.css';

export default function QuizPage() {
  const [phase, setPhase] = useState('setup'); // setup | quiz | result
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(30);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (phase === 'quiz' && selected === null) {
      setTimer(30);
      timerRef.current = setInterval(() => {
        setTimer(t => {
          if (t <= 1) { handleTimeout(); return 30; }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [phase, currentQ]);

  const handleTimeout = () => {
    clearInterval(timerRef.current);
    const q = questions[currentQ];
    setSelected('TIMEOUT');
    setAnswers(prev => [...prev, { question: q, selected: 'TIMEOUT', correct: false }]);
  };

  const generateQuiz = async () => {
    if (!topic.trim()) return toast.error('Please enter a topic');
    setLoading(true);
    try {
      const res = await api.post('/quiz/generate', { topic, difficulty });
      setQuestions(res.data.questions);
      setCurrentQ(0); setAnswers([]); setSelected(null);
      setStartTime(Date.now());
      setPhase('quiz');
    } catch {
      toast.error('Failed to generate quiz. Check your API key.');
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (opt) => {
    if (selected !== null) return;
    clearInterval(timerRef.current);
    const q = questions[currentQ];
    const correct = opt.startsWith(q.answer);
    setSelected(opt);
    setAnswers(prev => [...prev, { question: q, selected: opt, correct }]);
  };

  const nextQuestion = async () => {
    if (currentQ + 1 >= questions.length) {
      const score = answers.filter(a => a.correct).length;
      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      try {
        await api.post('/quiz/result', { topic, score, totalQuestions: questions.length, timeTakenSeconds: timeTaken });
      } catch {}
      setPhase('result');
    } else {
      setCurrentQ(i => i + 1);
      setSelected(null);
    }
  };

  const reset = () => {
    setPhase('setup'); setTopic(''); setQuestions([]);
    setCurrentQ(0); setSelected(null); setAnswers([]);
  };

  const score = answers.filter(a => a.correct).length;
  const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;

  return (
    <div className="quiz-page">
      {phase === 'setup' && (
        <div>
          <div className="page-header">
            <h1>🧠 Smart Quiz</h1>
            <p>Generate a 10-question MCQ quiz on any topic using AI.</p>
          </div>
          <div className="card quiz-setup">
            <div className="field-group">
              <label className="field-label">Topic</label>
              <input className="input" placeholder="e.g. React Hooks, World War II, Machine Learning..."
                value={topic} onChange={e => setTopic(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && generateQuiz()} />
            </div>
            <div className="field-group">
              <label className="field-label">Difficulty</label>
              <div className="diff-toggle">
                {['easy', 'medium', 'hard'].map(d => (
                  <button key={d} className={`diff-btn ${difficulty === d ? 'active' : ''}`}
                    onClick={() => setDifficulty(d)}>
                    {d === 'easy' ? '🟢' : d === 'medium' ? '🟡' : '🔴'} {d.charAt(0).toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn btn-primary" onClick={generateQuiz} disabled={loading || !topic.trim()}>
              {loading ? <><span className="spinner"></span> Generating...</> : '🧠 Generate Quiz'}
            </button>
          </div>
        </div>
      )}

      {phase === 'quiz' && questions.length > 0 && (
        <div>
          <div className="quiz-header">
            <div className="quiz-meta">
              <span className="badge badge-purple">{topic}</span>
              <span className="q-counter">{currentQ + 1} / {questions.length}</span>
            </div>
            <div className={`timer ${timer <= 10 ? 'urgent' : ''}`}>{timer}s</div>
          </div>

          <div className="quiz-progress-bar">
            <div className="quiz-progress-fill" style={{ width: `${((currentQ) / questions.length) * 100}%` }}></div>
          </div>

          <div className="question-box card">
            <div className="q-text">{questions[currentQ]?.question}</div>
            <div className="options-grid">
              {questions[currentQ]?.options.map((opt, i) => {
                const letter = opt.charAt(0);
                const isCorrect = letter === questions[currentQ].answer;
                const isSelected = opt === selected;
                let cls = 'option-btn';
                if (selected !== null) {
                  if (isCorrect) cls += ' correct';
                  else if (isSelected && !isCorrect) cls += ' wrong';
                  else cls += ' dimmed';
                }
                return (
                  <button key={i} className={cls} onClick={() => selectAnswer(opt)}>
                    <span className="opt-letter">{letter}</span>
                    <span className="opt-text">{opt.slice(3)}</span>
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className={`explanation ${answers[answers.length - 1]?.correct ? 'correct-exp' : 'wrong-exp'}`}>
                <div className="exp-status">{answers[answers.length - 1]?.correct ? '✅ Correct!' : selected === 'TIMEOUT' ? '⏰ Time\'s up!' : '❌ Wrong!'}</div>
                <div className="exp-text">{questions[currentQ]?.explanation}</div>
                <button className="btn btn-primary" onClick={nextQuestion} style={{ marginTop: '12px' }}>
                  {currentQ + 1 >= questions.length ? '🏁 See Results' : 'Next Question →'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'result' && (
        <div>
          <div className="page-header">
            <h1>🏆 Quiz Results</h1>
            <p>{topic} · {difficulty}</p>
          </div>

          <div className="result-summary card">
            <div className="result-score-circle" style={{ '--pct': pct }}>
              <div className="score-inside">
                <div className="score-big">{pct}%</div>
                <div className="score-sub">{score}/{questions.length} correct</div>
              </div>
            </div>
            <div className="result-verdict">
              {pct >= 80 ? '🌟 Excellent mastery!' : pct >= 60 ? '👍 Good understanding.' : '📚 Keep studying this topic.'}
            </div>
          </div>

          <div className="answers-review">
            <h3>Question Review</h3>
            {answers.map((a, i) => (
              <div key={i} className={`review-item ${a.correct ? 'correct' : 'wrong'}`}>
                <div className="review-q">
                  <span>{a.correct ? '✅' : '❌'}</span>
                  <span>Q{i + 1}: {a.question.question}</span>
                </div>
                {!a.correct && (
                  <div className="review-correct">Correct: {a.question.answer}. {a.question.explanation}</div>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem' }}>
            <button className="btn btn-primary" onClick={reset}>🔄 New Quiz</button>
            <button className="btn btn-secondary" onClick={() => { setAnswers([]); setCurrentQ(0); setSelected(null); setStartTime(Date.now()); setPhase('quiz'); }}>
              🔁 Retry Same Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

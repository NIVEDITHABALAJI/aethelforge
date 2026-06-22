import { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import './Dashboard.css';

const MODULE_META = {
  debate:    { icon: '⚔️', label: 'Debates',    color: '#a78bfa' },
  interview: { icon: '💼', label: 'Interviews', color: '#60a5fa' },
  quiz:      { icon: '🧠', label: 'Quizzes',    color: '#34d399' },
  flashcard: { icon: '🃏', label: 'Flashcards', color: '#fbbf24' },
  notes:     { icon: '📝', label: 'Notes',      color: '#f472b6' },
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="chart-tooltip">
        <p className="tooltip-label">{label}</p>
        <p className="tooltip-value">{payload[0].value} sessions</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(res => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) return (
    <div className="dash-loading">
      <span className="spinner"></span>
      <span>Loading your dashboard...</span>
    </div>
  );

  const counts = stats?.counts || {};
  const activity = stats?.activity || [];
  const moduleCounts = stats?.moduleCounts || [];
  const weakTopics = stats?.weakTopics || [];
  const streak = stats?.streak || 0;

  const moduleChartData = Object.entries(MODULE_META).map(([key, meta]) => {
    const found = moduleCounts.find(m => m.module === key);
    return { name: meta.label, count: found?.count || 0, color: meta.color };
  });

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h1>{greeting()}, {user?.name?.split(' ')[0]}!</h1>
          <p>Here's your study progress at a glance.</p>
        </div>
        <div className="streak-badge">
          <span className="streak-fire">🔥</span>
          <div>
            <div className="streak-num">{streak}</div>
            <div className="streak-label">day streak</div>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="stat-grid">
        {[
          { icon: '⚔️', label: 'Debates', value: counts.total_debates || 0, color: '#a78bfa' },
          { icon: '🧠', label: 'Quizzes', value: counts.total_quizzes || 0, color: '#34d399' },
          { icon: '📝', label: 'Notes', value: counts.total_notes || 0, color: '#f472b6' },
          { icon: '🃏', label: 'Flashcard Decks', value: counts.total_decks || 0, color: '#fbbf24' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon" style={{ background: s.color + '22' }}>{s.icon}</div>
            <div className="stat-info">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="charts-row">
        {/* Activity chart */}
        <div className="chart-card">
          <h3>14-Day Activity</h3>
          <p>Study sessions over the last 2 weeks</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={activity}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,139,250,0.1)" />
              <XAxis dataKey="date" tick={{ fill: '#7c6e9a', fontSize: 11 }}
                tickFormatter={d => new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric' })} />
              <YAxis tick={{ fill: '#7c6e9a', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="sessions" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Module usage chart */}
        <div className="chart-card">
          <h3>Module Usage</h3>
          <p>Sessions per module</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={moduleChartData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,139,250,0.1)" />
              <XAxis dataKey="name" tick={{ fill: '#7c6e9a', fontSize: 11 }} />
              <YAxis tick={{ fill: '#7c6e9a', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="#a78bfa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weak topics */}
      {weakTopics.length > 0 && (
        <div className="weak-topics-card">
          <h3>⚠️ Topics to Revise</h3>
          <p>These quiz topics need more practice (below 60% average)</p>
          <div className="weak-list">
            {weakTopics.map(t => (
              <div className="weak-item" key={t.topic}>
                <span className="weak-topic">{t.topic}</span>
                <div className="weak-bar-wrap">
                  <div className="weak-bar" style={{ width: `${t.avg_pct}%` }}></div>
                </div>
                <span className="weak-pct">{t.avg_pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && moduleCounts.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🚀</div>
          <h3>Start your journey!</h3>
          <p>Use any module to begin tracking your progress here.</p>
        </div>
      )}
    </div>
  );
}

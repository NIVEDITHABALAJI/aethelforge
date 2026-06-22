const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats  — all stats for the dashboard
router.get('/stats', authMiddleware, async (req, res) => {
  const userId = req.user.id;

  try {
    // Total sessions per module
    const moduleCounts = await pool.query(
      `SELECT module, COUNT(*)::int AS count, AVG(score)::int AS avg_score
       FROM study_sessions WHERE user_id = $1 GROUP BY module`,
      [userId]
    );

    // Sessions over last 14 days (for activity chart)
    const activity = await pool.query(
      `SELECT DATE(created_at) AS date, COUNT(*)::int AS sessions
       FROM study_sessions WHERE user_id = $1
       AND created_at >= NOW() - INTERVAL '14 days'
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      [userId]
    );

    // Quiz weak topics (topics with lowest avg score)
    const weakTopics = await pool.query(
      `SELECT topic, AVG(score * 100.0 / total_questions)::int AS avg_pct, COUNT(*)::int AS attempts
       FROM quiz_results WHERE user_id = $1
       GROUP BY topic HAVING AVG(score * 100.0 / total_questions) < 60
       ORDER BY avg_pct ASC LIMIT 5`,
      [userId]
    );

    // Streak: count consecutive days with at least 1 session
    const streakRes = await pool.query(
      `SELECT DATE(created_at) AS day FROM study_sessions
       WHERE user_id = $1 GROUP BY day ORDER BY day DESC`,
      [userId]
    );

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < streakRes.rows.length; i++) {
      const day = new Date(streakRes.rows[i].day);
      const expected = new Date(today);
      expected.setDate(today.getDate() - i);
      if (day.toDateString() === expected.toDateString()) streak++;
      else break;
    }

    // Total notes and flashcard decks
    const counts = await pool.query(
      `SELECT
        (SELECT COUNT(*) FROM notes WHERE user_id = $1)::int AS total_notes,
        (SELECT COUNT(*) FROM flashcard_decks WHERE user_id = $1)::int AS total_decks,
        (SELECT COUNT(*) FROM debate_logs WHERE user_id = $1)::int AS total_debates,
        (SELECT COUNT(*) FROM quiz_results WHERE user_id = $1)::int AS total_quizzes`,
      [userId]
    );

    res.json({
      moduleCounts: moduleCounts.rows,
      activity: activity.rows,
      weakTopics: weakTopics.rows,
      streak,
      counts: counts.rows[0],
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

module.exports = router;

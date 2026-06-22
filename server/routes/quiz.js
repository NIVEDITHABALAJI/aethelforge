const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

// POST /api/quiz/generate
router.post('/generate', authMiddleware, async (req, res) => {
  const { topic, count = 10, difficulty = 'medium' } = req.body;
  if (!topic) return res.status(400).json({ error: 'Topic is required.' });

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are a quiz generator. Respond ONLY with valid JSON, no markdown.' },
        { role: 'user', content: `Generate ${count} multiple choice questions about "${topic}" at ${difficulty} difficulty. Each question must have exactly 4 options with one correct answer. Respond ONLY in this JSON format:\n{"questions": [\n  {\n    "id": 1,\n    "question": "...",\n    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],\n    "answer": "A",\n    "explanation": "Brief explanation of why this is correct in 1-2 sentences"\n  }\n]}` }
      ],
      temperature: 0.6,
      response_format: { type: 'json_object' },
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    const questions = parsed.questions || Object.values(parsed)[0];

    res.json({ topic, difficulty, questions });
  } catch (err) {
    console.error('Quiz generate error:', err);
    res.status(500).json({ error: 'Failed to generate quiz.' });
  }
});

// POST /api/quiz/result
router.post('/result', authMiddleware, async (req, res) => {
  const { topic, score, totalQuestions, timeTakenSeconds } = req.body;

  try {
    await pool.query(
      `INSERT INTO quiz_results (user_id, topic, score, total_questions, time_taken_seconds)
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user.id, topic, score, totalQuestions, timeTakenSeconds]
    );

    await pool.query(
      `INSERT INTO study_sessions (user_id, module, topic, score) VALUES ($1, 'quiz', $2, $3)`,
      [req.user.id, topic, Math.round((score / totalQuestions) * 100)]
    );

    res.json({ message: 'Quiz result saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save result.' });
  }
});

// GET /api/quiz/history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM quiz_results WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ results: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history.' });
  }
});

module.exports = router;
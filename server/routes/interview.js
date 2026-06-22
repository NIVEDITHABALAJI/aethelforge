const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

const ROLES = {
  sde: 'Software Development Engineer',
  frontend: 'Frontend Developer',
  backend: 'Backend Developer',
  fullstack: 'Full Stack Developer',
  data_analyst: 'Data Analyst',
  product_manager: 'Product Manager',
  mba: 'MBA / Business Analyst',
  devops: 'DevOps Engineer',
};

// POST /api/interview/questions
router.post('/questions', authMiddleware, async (req, res) => {
  const { role, level = 'fresher' } = req.body;
  if (!role) return res.status(400).json({ error: 'Role is required.' });

  const roleName = ROLES[role] || role;

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are an expert technical interviewer. Respond ONLY with valid JSON, no markdown.' },
        { role: 'user', content: `Generate 5 realistic interview questions for a ${level} ${roleName} position. Mix of: 1 intro question, 2 technical questions, 1 behavioral question, 1 situation-based question. Respond ONLY in this JSON format:\n[\n  { "id": 1, "question": "...", "type": "intro|technical|behavioral|situational", "hint": "what interviewer looks for in 1 sentence" }\n]` }
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' },
    });

    let raw = completion.choices[0].message.content;
    let parsed = JSON.parse(raw);
    const questions = Array.isArray(parsed) ? parsed : parsed.questions || Object.values(parsed)[0];

    res.json({ role: roleName, level, questions });
  } catch (err) {
    console.error('Interview questions error:', err);
    res.status(500).json({ error: 'Failed to generate questions.' });
  }
});

// POST /api/interview/feedback
router.post('/feedback', authMiddleware, async (req, res) => {
  const { role, question, answer } = req.body;
  if (!question || !answer) return res.status(400).json({ error: 'Question and answer required.' });

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are an experienced interviewer. Respond ONLY with valid JSON, no markdown.' },
        { role: 'user', content: `Position: ${role}\nQuestion asked: "${question}"\nCandidate's answer: "${answer}"\n\nGive structured feedback. Respond ONLY in this JSON format:\n{\n  "score": <number 1-10>,\n  "strengths": ["what was good in 1 sentence", "..."],\n  "weaknesses": ["what was missing", "..."],\n  "modelAnswer": "A strong 3-4 sentence model answer for this question",\n  "tip": "One specific improvement tip for the candidate"\n}` }
      ],
      temperature: 0.5,
      response_format: { type: 'json_object' },
    });

    const feedback = JSON.parse(completion.choices[0].message.content);
    res.json(feedback);
  } catch (err) {
    console.error('Interview feedback error:', err);
    res.status(500).json({ error: 'Failed to generate feedback.' });
  }
});

// POST /api/interview/complete
router.post('/complete', authMiddleware, async (req, res) => {
  const { role, averageScore, totalQuestions } = req.body;

  try {
    await pool.query(
      `INSERT INTO study_sessions (user_id, module, topic, score) VALUES ($1, 'interview', $2, $3)`,
      [req.user.id, role, Math.round(averageScore * 10)]
    );
    res.json({ message: 'Interview session saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save session.' });
  }
});

module.exports = router;
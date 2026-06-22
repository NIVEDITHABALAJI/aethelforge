const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

// POST /api/debate/start  — get AI's opening argument
router.post('/start', authMiddleware, async (req, res) => {
  const { topic, userSide } = req.body;
  if (!topic || !userSide) return res.status(400).json({ error: 'Topic and side are required.' });

  const aiSide = userSide === 'for' ? 'against' : 'for';

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: `You are an expert debater arguing ${aiSide} the topic: "${topic}". Give a strong, concise opening argument in 3-4 sentences. Be persuasive and factual. Do NOT mention you are AI. Speak in first person as a confident debater.` },
        { role: 'user', content: 'Give your opening argument.' }
      ],
      temperature: 0.8,
    });

    const aiArgument = completion.choices[0].message.content;
    res.json({ aiSide, aiArgument });
  } catch (err) {
    console.error('Debate start error:', err);
    res.status(500).json({ error: 'Failed to start debate.' });
  }
});

// POST /api/debate/respond  — AI responds to user's argument
router.post('/respond', authMiddleware, async (req, res) => {
  const { topic, userSide, history, userArgument } = req.body;
  const aiSide = userSide === 'for' ? 'against' : 'for';

  try {
    const historyText = history
      .map(h => `${h.role === 'user' ? 'Opponent' : 'You'}: ${h.text}`)
      .join('\n');

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: `You are debating ${aiSide} the topic: "${topic}". Respond with a sharp counter-argument in 3-4 sentences. Stay on topic, be persuasive.` },
        { role: 'user', content: `Debate history:\n${historyText}\nOpponent's latest argument: "${userArgument}"\n\nGive your counter-argument.` }
      ],
      temperature: 0.8,
    });

    const aiResponse = completion.choices[0].message.content;
    res.json({ aiResponse });
  } catch (err) {
    console.error('Debate respond error:', err);
    res.status(500).json({ error: 'Failed to generate response.' });
  }
});

// POST /api/debate/score  — score the completed debate
router.post('/score', authMiddleware, async (req, res) => {
  const { topic, userSide, history } = req.body;

  try {
    const debateText = history
      .map(h => `${h.role === 'user' ? 'User' : 'AI'}: ${h.text}`)
      .join('\n');

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You are a debate judge. Respond ONLY with valid JSON, no markdown formatting, no extra text.' },
        { role: 'user', content: `Analyze this debate on the topic: "${topic}"\nUser was arguing: ${userSide}\n\nFull debate:\n${debateText}\n\nScore the USER's performance. Respond ONLY in this exact JSON format:\n{\n  "userScore": <number 0-100>,\n  "aiScore": <number 0-100>,\n  "logic": <number 0-10>,\n  "clarity": <number 0-10>,\n  "evidence": <number 0-10>,\n  "strengths": ["point1", "point2"],\n  "improvements": ["point1", "point2"],\n  "verdict": "<1 sentence summary of who won and why>"\n}` }
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const scores = JSON.parse(completion.choices[0].message.content);

    await pool.query(
      `INSERT INTO debate_logs (user_id, topic, user_side, ai_score, user_score, feedback)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [req.user.id, topic, userSide, scores.aiScore, scores.userScore, scores.verdict]
    );

    await pool.query(
      `INSERT INTO study_sessions (user_id, module, topic, score) VALUES ($1, 'debate', $2, $3)`,
      [req.user.id, topic, scores.userScore]
    );

    res.json(scores);
  } catch (err) {
    console.error('Debate score error:', err);
    res.status(500).json({ error: 'Failed to score debate.' });
  }
});

// GET /api/debate/history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM debate_logs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ debates: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history.' });
  }
});

module.exports = router;
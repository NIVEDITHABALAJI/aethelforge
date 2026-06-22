const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

// GET /api/notes
router.get('/', authMiddleware, async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT * FROM notes WHERE user_id = $1';
    const params = [req.user.id];

    if (search) {
      query += ` AND (title ILIKE $2 OR content ILIKE $2)`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY updated_at DESC';
    const result = await pool.query(query, params);
    res.json({ notes: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notes.' });
  }
});

// POST /api/notes
router.post('/', authMiddleware, async (req, res) => {
  const { title, content, tags = [] } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required.' });

  try {
    const result = await pool.query(
      'INSERT INTO notes (user_id, title, content, tags) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, title, content || '', tags]
    );
    res.status(201).json({ note: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create note.' });
  }
});

// PUT /api/notes/:id
router.put('/:id', authMiddleware, async (req, res) => {
  const { title, content, tags } = req.body;
  try {
    const result = await pool.query(
      `UPDATE notes SET title = COALESCE($1, title), content = COALESCE($2, content),
       tags = COALESCE($3, tags), updated_at = NOW()
       WHERE id = $4 AND user_id = $5 RETURNING *`,
      [title, content, tags, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Note not found.' });
    res.json({ note: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update note.' });
  }
});

// DELETE /api/notes/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM notes WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    res.json({ message: 'Note deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note.' });
  }
});

// POST /api/notes/:id/summarize
router.post('/:id/summarize', authMiddleware, async (req, res) => {
  try {
    const noteRes = await pool.query('SELECT * FROM notes WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!noteRes.rows.length) return res.status(404).json({ error: 'Note not found.' });

    const note = noteRes.rows[0];

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You summarize study notes into clear bullet points.' },
        { role: 'user', content: `Summarize the following notes into clear, concise bullet points (max 8 bullets). Each bullet should capture a key concept. Start each bullet with "• ".\nNotes:\n${note.content}` }
      ],
      temperature: 0.4,
    });

    const summary = completion.choices[0].message.content;
    res.json({ summary });
  } catch (err) {
    console.error('Summarize error:', err);
    res.status(500).json({ error: 'Failed to summarize note.' });
  }
});

module.exports = router;
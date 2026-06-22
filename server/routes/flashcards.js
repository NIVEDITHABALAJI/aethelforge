const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const Groq = require('groq-sdk');

const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

// POST /api/flashcards/generate
router.post('/generate', authMiddleware, async (req, res) => {
  const { text, title, count = 10 } = req.body;
  if (!text || !title) return res.status(400).json({ error: 'Text and title are required.' });

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'You extract flashcards from text. Respond ONLY with valid JSON, no markdown.' },
        { role: 'user', content: `Extract ${count} key term-definition pairs from this text for flashcard study:\n"${text}"\n\nRespond ONLY in this JSON format:\n{"cards": [\n  { "term": "...", "definition": "Clear, concise definition in 1-2 sentences" }\n]}` }
      ],
      temperature: 0.4,
      response_format: { type: 'json_object' },
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    const cards = parsed.cards || Object.values(parsed)[0];

    const deckResult = await pool.query(
      'INSERT INTO flashcard_decks (user_id, title) VALUES ($1, $2) RETURNING id',
      [req.user.id, title]
    );
    const deckId = deckResult.rows[0].id;

    for (const card of cards) {
      await pool.query(
        'INSERT INTO flashcards (deck_id, term, definition) VALUES ($1, $2, $3)',
        [deckId, card.term, card.definition]
      );
    }

    res.status(201).json({ deckId, title, cards });
  } catch (err) {
    console.error('Flashcard generate error:', err);
    res.status(500).json({ error: 'Failed to generate flashcards.' });
  }
});

// GET /api/flashcards/decks
router.get('/decks', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT fd.*, COUNT(f.id)::int AS card_count
       FROM flashcard_decks fd
       LEFT JOIN flashcards f ON f.deck_id = fd.id
       WHERE fd.user_id = $1
       GROUP BY fd.id ORDER BY fd.created_at DESC`,
      [req.user.id]
    );
    res.json({ decks: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch decks.' });
  }
});

// GET /api/flashcards/decks/:deckId
router.get('/decks/:deckId', authMiddleware, async (req, res) => {
  try {
    const deck = await pool.query(
      'SELECT * FROM flashcard_decks WHERE id = $1 AND user_id = $2',
      [req.params.deckId, req.user.id]
    );
    if (!deck.rows.length) return res.status(404).json({ error: 'Deck not found.' });

    const cards = await pool.query(
      'SELECT * FROM flashcards WHERE deck_id = $1 ORDER BY created_at ASC',
      [req.params.deckId]
    );

    res.json({ deck: deck.rows[0], cards: cards.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch deck.' });
  }
});

// PATCH /api/flashcards/:cardId/difficulty
router.patch('/:cardId/difficulty', authMiddleware, async (req, res) => {
  const { difficulty } = req.body;
  const nextReviewMap = { easy: 7, medium: 3, hard: 1 };
  const days = nextReviewMap[difficulty] || 3;

  try {
    await pool.query(
      `UPDATE flashcards SET difficulty = $1, next_review = NOW() + INTERVAL '${days} days' WHERE id = $2`,
      [difficulty, req.params.cardId]
    );
    res.json({ message: 'Difficulty updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update.' });
  }
});

// DELETE /api/flashcards/decks/:deckId
router.delete('/decks/:deckId', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM flashcard_decks WHERE id = $1 AND user_id = $2',
      [req.params.deckId, req.user.id]
    );
    res.json({ message: 'Deck deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete deck.' });
  }
});

module.exports = router;
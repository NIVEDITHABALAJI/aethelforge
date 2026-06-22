import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import './Flashcards.css';

export default function FlashcardsPage() {
  const [view, setView] = useState('decks'); // decks | create | study
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [studyDeck, setStudyDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => { loadDecks(); }, []);

  const loadDecks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/flashcards/decks');
      setDecks(res.data.decks);
    } catch { toast.error('Failed to load decks'); }
    finally { setLoading(false); }
  };

  const generateDeck = async () => {
    if (!title.trim() || !text.trim()) return toast.error('Please enter a title and text');
    setGenerating(true);
    try {
      const res = await api.post('/flashcards/generate', { title, text });
      toast.success(`Created ${res.data.cards.length} flashcards!`);
      setTitle(''); setText('');
      setView('decks');
      loadDecks();
    } catch { toast.error('Failed to generate flashcards'); }
    finally { setGenerating(false); }
  };

  const studyCards = async (deck) => {
    try {
      const res = await api.get(`/flashcards/decks/${deck.id}`);
      setCards(res.data.cards);
      setStudyDeck(deck);
      setCardIndex(0); setFlipped(false);
      setView('study');
    } catch { toast.error('Failed to load cards'); }
  };

  const deleteDeck = async (id) => {
    if (!confirm('Delete this deck?')) return;
    try {
      await api.delete(`/flashcards/decks/${id}`);
      toast.success('Deck deleted');
      loadDecks();
    } catch { toast.error('Failed to delete'); }
  };

  const markDifficulty = async (difficulty) => {
    try {
      await api.patch(`/flashcards/${cards[cardIndex].id}/difficulty`, { difficulty });
    } catch {}
    if (cardIndex + 1 >= cards.length) {
      toast.success('🎉 Deck complete!');
      setView('decks');
    } else {
      setCardIndex(i => i + 1);
      setFlipped(false);
    }
  };

  return (
    <div className="flashcards-page">
      {view === 'decks' && (
        <div>
          <div className="page-header-row">
            <div className="page-header" style={{ margin: 0 }}>
              <h1>🃏 Flashcard Decks</h1>
              <p>AI-generated flashcards with spaced repetition.</p>
            </div>
            <button className="btn btn-primary" onClick={() => setView('create')}>+ New Deck</button>
          </div>

          {loading ? <div className="loading-screen"><span className="spinner"></span></div> : (
            decks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🃏</div>
                <h3>No decks yet</h3>
                <p>Create your first deck by pasting any text — AI will extract key flashcards.</p>
                <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setView('create')}>Create First Deck</button>
              </div>
            ) : (
              <div className="decks-grid">
                {decks.map(deck => (
                  <div className="deck-card card" key={deck.id}>
                    <div className="deck-top">
                      <div className="deck-icon">🃏</div>
                      <div className="deck-info">
                        <div className="deck-title">{deck.title}</div>
                        <div className="deck-count">{deck.card_count} cards</div>
                      </div>
                    </div>
                    <div className="deck-date">{new Date(deck.created_at).toLocaleDateString()}</div>
                    <div className="deck-actions">
                      <button className="btn btn-primary" onClick={() => studyCards(deck)}>Study</button>
                      <button className="btn btn-danger" onClick={() => deleteDeck(deck.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {view === 'create' && (
        <div>
          <div className="page-header-row">
            <div className="page-header" style={{ margin: 0 }}>
              <h1>Create Flashcard Deck</h1>
              <p>Paste any text and AI will extract key term-definition pairs.</p>
            </div>
            <button className="btn btn-secondary" onClick={() => setView('decks')}>← Back</button>
          </div>

          <div className="card create-form">
            <div className="field-group">
              <label className="field-label">Deck Title</label>
              <input className="input" placeholder="e.g. React Fundamentals, Indian History..."
                value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Paste Your Text / Notes</label>
              <textarea className="textarea" placeholder="Paste any text, notes, or content here. AI will extract key flashcards from it..."
                value={text} onChange={e => setText(e.target.value)} rows={10} />
            </div>
            <button className="btn btn-primary" onClick={generateDeck} disabled={generating || !title || !text}>
              {generating ? <><span className="spinner"></span> Generating cards...</> : '✨ Generate Flashcards'}
            </button>
          </div>
        </div>
      )}

      {view === 'study' && cards.length > 0 && (
        <div>
          <div className="page-header-row">
            <div className="page-header" style={{ margin: 0 }}>
              <h1>{studyDeck?.title}</h1>
              <p>Card {cardIndex + 1} of {cards.length}</p>
            </div>
            <button className="btn btn-secondary" onClick={() => setView('decks')}>← Exit</button>
          </div>

          <div className="study-progress-bar">
            <div className="study-progress-fill" style={{ width: `${(cardIndex / cards.length) * 100}%` }}></div>
          </div>

          <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(f => !f)}>
            <div className="card-inner">
              <div className="card-front">
                <div className="card-side-label">TERM</div>
                <div className="card-content">{cards[cardIndex]?.term}</div>
                <div className="flip-hint">Click to reveal definition</div>
              </div>
              <div className="card-back">
                <div className="card-side-label">DEFINITION</div>
                <div className="card-content">{cards[cardIndex]?.definition}</div>
              </div>
            </div>
          </div>

          {flipped && (
            <div className="difficulty-buttons">
              <p>How well did you know this?</p>
              <div className="diff-row">
                <button className="btn diff-easy" onClick={() => markDifficulty('easy')}>😄 Easy</button>
                <button className="btn diff-medium" onClick={() => markDifficulty('medium')}>🤔 Medium</button>
                <button className="btn diff-hard" onClick={() => markDifficulty('hard')}>😓 Hard</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

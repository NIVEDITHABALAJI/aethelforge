import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import './Notes.css';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => { loadNotes(); }, []);

  const loadNotes = async (q = '') => {
    setLoading(true);
    try {
      const res = await api.get(`/notes${q ? `?search=${q}` : ''}`);
      setNotes(res.data.notes);
    } catch { toast.error('Failed to load notes'); }
    finally { setLoading(false); }
  };

  const selectNote = (note) => {
    setSelected(note);
    setTitle(note.title);
    setContent(note.content || '');
    setTags((note.tags || []).join(', '));
    setSummary('');
    setIsNew(false);
  };

  const newNote = () => {
    setSelected(null);
    setTitle(''); setContent(''); setTags(''); setSummary('');
    setIsNew(true);
  };

  const saveNote = async () => {
    if (!title.trim()) return toast.error('Title is required');
    setSaving(true);
    try {
      const tagsArr = tags.split(',').map(t => t.trim()).filter(Boolean);
      if (isNew) {
        const res = await api.post('/notes', { title, content, tags: tagsArr });
        setSelected(res.data.note);
        setIsNew(false);
        toast.success('Note created!');
      } else {
        const res = await api.put(`/notes/${selected.id}`, { title, content, tags: tagsArr });
        setSelected(res.data.note);
        toast.success('Note saved!');
      }
      loadNotes();
    } catch { toast.error('Failed to save note'); }
    finally { setSaving(false); }
  };

  const deleteNote = async () => {
    if (!selected || !confirm('Delete this note?')) return;
    try {
      await api.delete(`/notes/${selected.id}`);
      toast.success('Note deleted');
      setSelected(null); setTitle(''); setContent(''); setIsNew(false);
      loadNotes();
    } catch { toast.error('Failed to delete'); }
  };

  const summarize = async () => {
    if (!selected?.id) return toast.error('Save the note first');
    setSummarizing(true);
    try {
      const res = await api.post(`/notes/${selected.id}/summarize`);
      setSummary(res.data.summary);
    } catch { toast.error('Failed to summarize'); }
    finally { setSummarizing(false); }
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    loadNotes(e.target.value);
  };

  return (
    <div className="notes-page">
      {/* Sidebar */}
      <div className="notes-sidebar">
        <div className="sidebar-top">
          <h2>📝 Notes</h2>
          <button className="btn btn-primary new-note-btn" onClick={newNote}>+ New</button>
        </div>
        <input className="input search-input" placeholder="Search notes..." value={search} onChange={handleSearch} />
        <div className="notes-list">
          {loading ? <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}><span className="spinner"></span></div>
            : notes.length === 0 ? <div className="no-notes">No notes found</div>
            : notes.map(note => (
              <div key={note.id} className={`note-item ${selected?.id === note.id ? 'active' : ''}`}
                onClick={() => selectNote(note)}>
                <div className="note-item-title">{note.title}</div>
                <div className="note-item-meta">
                  {new Date(note.updated_at).toLocaleDateString()}
                  {note.tags?.length > 0 && <span className="note-tag">{note.tags[0]}</span>}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Editor */}
      <div className="notes-editor">
        {(selected || isNew) ? (
          <>
            <div className="editor-header">
              <input className="title-input" placeholder="Note title..." value={title} onChange={e => setTitle(e.target.value)} />
              <div className="editor-actions">
                <button className="btn btn-secondary" onClick={summarize} disabled={summarizing || isNew}>
                  {summarizing ? <span className="spinner"></span> : '✨ Summarize'}
                </button>
                <button className="btn btn-primary" onClick={saveNote} disabled={saving}>
                  {saving ? <span className="spinner"></span> : '💾 Save'}
                </button>
                {!isNew && <button className="btn btn-danger" onClick={deleteNote}>🗑</button>}
              </div>
            </div>

            <input className="input tags-input" placeholder="Tags (comma separated): react, javascript..."
              value={tags} onChange={e => setTags(e.target.value)} />

            <textarea className="notes-textarea"
              placeholder="Start writing your notes here... (Markdown supported)"
              value={content} onChange={e => setContent(e.target.value)} />

            {summary && (
              <div className="summary-panel">
                <div className="summary-header">
                  <h4>✨ AI Summary</h4>
                  <button onClick={() => setSummary('')} className="close-summary">✕</button>
                </div>
                <div className="summary-content">{summary}</div>
              </div>
            )}
          </>
        ) : (
          <div className="editor-empty">
            <div className="empty-icon">📝</div>
            <h3>Select a note or create a new one</h3>
            <p>Your notes support Markdown and can be summarized with AI.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={newNote}>Create New Note</button>
          </div>
        )}
      </div>
    </div>
  );
}

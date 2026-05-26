import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const WikiModal = ({ user, onClose }) => {
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [selectedArticle, setSelectedArticle] = useState(null);

    // Form states
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('General');
    const [content, setContent] = useState('');

    const categories = ['General', 'Development', 'Design', 'AI & ML', 'HR', 'Announcements'];

    const fetchArticles = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/wiki`);
            const data = await res.json();
            if (data.articles) setArticles(data.articles);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchArticles();
    }, []);

    const handleCreateArticle = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            await fetch(`${API_URL}/wiki`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title,
                    content,
                    category,
                    author: user?.name || user?.email.split('@')[0]
                })
            });
            setIsCreating(false);
            setTitle(''); setContent(''); setCategory('General');
            fetchArticles();
        } catch (err) {
            console.error(err);
        }
    };

    if (selectedArticle) {
        return (
            <div className="auth-modal" style={{ zIndex: 2000 }}>
                <div className="chat-backdrop" onClick={onClose}></div>
                <div className="auth-card" style={{ maxWidth: '900px', width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <button onClick={() => setSelectedArticle(null)} style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', cursor: 'pointer', fontWeight: 600, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ← Back to Wiki
                        </button>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <div>
                                <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(88, 101, 242, 0.1)', color: 'var(--primary-blue)', fontWeight: 600, textTransform: 'uppercase' }}>
                                    {selectedArticle.category || 'General'}
                                </span>
                                <h1 style={{ margin: '0.5rem 0', color: 'var(--text-main)', fontSize: '2.5rem' }}>{selectedArticle.title}</h1>
                            </div>
                        </div>

                        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--input-border)' }}>
                            Written by <strong style={{ color: 'var(--text-main)' }}>{selectedArticle.author}</strong> • Published on {new Date(selectedArticle.created_at).toLocaleDateString()}
                        </div>

                        <div className="wiki-content" style={{ color: 'var(--text-main)', fontSize: '1.1rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                            {selectedArticle.content}
                        </div>

                        <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--input-border)', textAlign: 'center' }}>
                            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>End of Article</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-modal" style={{ zIndex: 2000 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '1000px', width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h1 style={{ margin: 0, color: 'var(--text-main)', fontSize: '2rem' }}>📚 Knowledge Wiki</h1>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <button className="cta-button" onClick={() => setIsCreating(!isCreating)} style={{ padding: '10px 20px' }}>
                                {isCreating ? 'Cancel' : '+ Publish AI Article'}
                            </button>
                        )}
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '2rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    {isCreating ? (
                        <form onSubmit={handleCreateArticle} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label>Article Title</label>
                                    <input type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Getting Started with React" />
                                </div>
                                <div className="form-group" style={{ width: '200px' }}>
                                    <label>Category</label>
                                    <select value={category} onChange={e => setCategory(e.target.value)} style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontFamily: 'inherit' }}>
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Content (Markdown Supported)</label>
                                <textarea rows="10" required value={content} onChange={e => setContent(e.target.value)} placeholder="# My Awesome Guide\nWrite your markdown content here..." style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontFamily: 'monospace' }}></textarea>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="auth-btn" style={{ flex: 1 }}>Publish Article</button>
                                <button type="button" onClick={() => setIsCreating(false)} style={{ flex: 1, background: 'transparent', border: '1px solid var(--input-border)', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {loading ? (
                                <p style={{ textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>Loading articles...</p>
                            ) : articles.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed var(--input-border)', gridColumn: '1 / -1' }}>
                                    <p>No wiki articles yet.</p>
                                </div>
                            ) : (
                                articles.map(art => (
                                    <div key={art.id} onClick={() => setSelectedArticle(art)} className="glass-card" style={{ padding: '1.5rem', borderTop: '4px solid var(--primary-blue)', cursor: 'pointer', transition: 'transform 0.2s', display: 'flex', flexDirection: 'column' }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                            <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary-blue)', fontWeight: 600 }}>
                                                {art.category || 'General'}
                                            </span>
                                        </div>
                                        <h3 style={{ margin: '0 0 1rem 0', color: 'var(--text-main)' }}>{art.title}</h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5, flex: 1, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                                            {art.content}
                                        </p>
                                        <div style={{ marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>{art.author}</span>
                                            <span>Read More →</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div >
        </div >
    );
};


export default WikiModal;

import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const NewsModal = ({ user, onClose }) => {
    const [newsItems, setNewsItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);

    // Form inputs
    const [title, setTitle] = useState('');
    const [summary, setSummary] = useState('');
    const [source, setSource] = useState('');
    const [url, setUrl] = useState('');
    const [category, setCategory] = useState('News');

    const fetchNews = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/news`);
            const data = await res.json();
            if (data.news) setNewsItems(data.news);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const fetchNews = async () => {
            setLoading(true);
            try {
                const res = await fetch(`${API_URL}/news`);
                const data = await res.json();
                if (data.news) setNewsItems(data.news);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchNews();
    }, []);

    const handleAddNews = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/news`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ title, summary, source, url, category })
            });
            const data = await res.json();
            if (res.ok) {
                setShowAddForm(false);
                setTitle('');
                setSummary('');
                setSource('');
                setUrl('');
                setCategory('News');
                fetchNews(); // refresh list
            } else {
                alert(data.error || 'Failed to add news');
            }
        } catch (err) {
            console.error(err);
        }
    };

    if (selectedItem) {
        return (
            <div className="auth-modal" style={{ zIndex: 2000 }}>
                <div className="chat-backdrop" onClick={onClose}></div>
                <div className="auth-card" style={{ maxWidth: '700px', width: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <button onClick={() => setSelectedItem(null)} style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', cursor: 'pointer', fontWeight: 600, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ← Back to Feed
                        </button>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>

                    <div style={{ overflowY: 'auto', paddingRight: '10px' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                            {selectedItem.category} • {selectedItem.source}
                        </div>
                        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-main)', fontSize: '2rem' }}>{selectedItem.title}</h2>

                        <div style={{ color: 'var(--text-main)', fontSize: '1.1rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                            {selectedItem.summary}
                            {"\n\n"}
                            Stay informed with the latest updates from the AI Club. This section provides in-depth coverage of the selected topic, including key insights, impact analysis, and relevant background information tailored for the Enterprise community.
                        </div>

                        {selectedItem.url && selectedItem.url !== '#' && (
                            <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid var(--primary-blue)' }}>
                                <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>External Link:</p>
                                <a href={selectedItem.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-blue)', wordBreak: 'break-all' }}>{selectedItem.url}</a>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-modal" style={{ zIndex: 2000 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '800px', width: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ margin: 0 }}>📰 AI News & Announcements</h2>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <button className="cta-button" onClick={() => setShowAddForm(true)} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>+ Add News</button>
                        )}
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                        {loading ? (
                            <p style={{ textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>Loading news feed...</p>
                        ) : newsItems.length === 0 ? (
                            <p style={{ textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>No news items available.</p>
                        ) : (
                            newsItems.map(item => (
                                <div key={item.id} onClick={() => setSelectedItem(item)} style={{ textDecoration: 'none', display: 'block' }}>
                                    <div className="glass-card" style={{ padding: '1.5rem', height: '100%', display: 'flex', flexDirection: 'column', transition: 'transform 0.2s', cursor: 'pointer' }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                                            {item.category} • {item.source}
                                        </div>
                                        <h3 style={{ margin: '0 0 1rem 0', color: 'var(--text-main)' }}>{item.title}</h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5, flex: 1 }}>{item.summary}</p>
                                        <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>Read full story →</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Nested Add News Modal */}
            {showAddForm && (
                <div className="action-modal" style={{ zIndex: 2003 }}>
                    <div className="action-backdrop" onClick={() => setShowAddForm(false)}></div>
                    <div className="action-card" style={{ maxWidth: '600px', width: '90%' }}>
                        <h3>Publish New Announcement</h3>
                        <form onSubmit={handleAddNews}>
                            <div className="input-group">
                                <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Headline / Title</label>
                                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. System Maintenance..." style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }} />
                            </div>

                            <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Category</label>
                                    <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}>
                                        <option value="News">News</option>
                                        <option value="Announcement">Announcement</option>
                                        <option value="Events">Events</option>
                                        <option value="Alert">Alert</option>
                                    </select>
                                </div>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Source (Optional)</label>
                                    <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. IT Department" style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }} />
                                </div>
                            </div>

                            <div className="input-group" style={{ marginTop: '16px' }}>
                                <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Summary / Content</label>
                                <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows="5" placeholder="Enter the full announcement details here..." style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem', resize: 'vertical' }}></textarea>
                            </div>

                            <div className="input-group" style={{ marginTop: '16px' }}>
                                <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>External URL Link (Optional)</label>
                                <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="e.g. https://company.com" style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }} />
                            </div>

                            <div className="action-buttons" style={{ marginTop: '24px' }}>
                                <button type="button" className="cancel-btn" onClick={() => setShowAddForm(false)}>Cancel</button>
                                <button type="submit" className="cta-button">Publish</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NewsModal;

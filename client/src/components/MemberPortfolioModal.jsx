import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const MemberPortfolioModal = ({ email, onClose }) => {
    const [portfolio, setPortfolio] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!email) return;
        setIsLoading(true);
        fetch(`${API_URL}/users/${encodeURIComponent(email)}/portfolio`)
            .then(res => {
                if (!res.ok) throw new Error('Failed to load portfolio');
                return res.json();
            })
            .then(data => {
                setPortfolio(data);
                setIsLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setIsLoading(false);
            });
    }, [email]);

    const avatarColor = (name) => {
        const colors = ['#5865F2', '#3ba55c', '#f0b132', '#ed4245', '#a855f7', '#06b6d4', '#f97316'];
        let hash = 0;
        for (let i = 0; i < (name || '').length; i++) hash = (name.charCodeAt(i) + ((hash << 5) - hash)) | 0;
        return colors[Math.abs(hash) % colors.length];
    };

    if (isLoading) {
        return (
            <div className="auth-modal" style={{ zIndex: 2005 }}>
                <div className="chat-backdrop" onClick={onClose}></div>
                <div className="auth-card" style={{ maxWidth: '600px', width: '95%', background: '#1e1f22', padding: '40px', borderRadius: '16px', textAlign: 'center', color: '#fff' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>⏳</div>
                    <p>Loading portfolio...</p>
                </div>
            </div>
        );
    }

    if (error || !portfolio?.profile) {
        return (
            <div className="auth-modal" style={{ zIndex: 2005 }}>
                <div className="chat-backdrop" onClick={onClose}></div>
                <div className="auth-card" style={{ maxWidth: '600px', width: '95%', background: '#1e1f22', padding: '40px', borderRadius: '16px', textAlign: 'center', color: '#ed4245' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>⚠️</div>
                    <p>{error || 'Member not found.'}</p>
                    <button onClick={onClose} style={{ marginTop: '20px', padding: '8px 16px', background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Close</button>
                </div>
            </div>
        );
    }

    const { profile, stats, teams } = portfolio;
    const name = profile.name || email.split('@')[0];
    const initial = name.charAt(0).toUpperCase();

    // Parse skills
    let skills = [];
    if (profile.skills_tags) {
        try {
            skills = JSON.parse(profile.skills_tags);
        } catch {
            skills = profile.skills_tags.split(',').map(s => s.trim());
        }
    } else {
        // Mock some skills if none exist based on their designation or generic
        skills = ['React', 'Node.js', 'Python', 'AI/ML', 'System Design'].sort(() => 0.5 - Math.random()).slice(0, 3);
    }

    const channels = teams.filter(t => t.type === 'channel');
    const projects = teams.filter(t => t.type === 'card');

    return (
        <div className="auth-modal" style={{ zIndex: 2005 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '650px', width: '95%', background: '#1e1f22', padding: 0, overflow: 'hidden', borderRadius: '16px', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>

                {/* Header Banner */}
                <div style={{ height: '120px', background: `linear-gradient(135deg, ${avatarColor(name)}, #2b2d31)`, position: 'relative' }}>
                    <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(0,0,0,0.3)', border: 'none', color: '#fff', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                </div>

                <div style={{ padding: '0 24px 24px 24px', position: 'relative' }}>
                    {/* Avatar */}
                    <div style={{
                        width: '100px', height: '100px', borderRadius: '50%', background: avatarColor(name),
                        border: '6px solid #1e1f22', position: 'absolute', top: '-50px', left: '24px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '2.5rem', fontWeight: 'bold', boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
                    }}>
                        {profile.avatar_url ? <img src={profile.avatar_url} alt={name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : initial}
                    </div>

                    {/* Profile Info */}
                    <div style={{ marginTop: '60px', marginBottom: '20px' }}>
                        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {name}
                            {profile.designation && <span style={{ fontSize: '0.8rem', background: 'rgba(88,101,242,0.2)', color: '#a5b4fc', padding: '2px 8px', borderRadius: '12px', fontWeight: 500 }}>{profile.designation}</span>}
                        </h2>
                        <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{profile.email}</p>
                        <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.85)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                            {profile.bio || `Passionate member of the Enterprise AI Club. Focused on building great user experiences and leveraging AI to solve complex problems.`}
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                        {/* Stats Panel */}
                        <div style={{ flex: '1 1 200px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '16px' }}>
                            <h3 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📈 Activity Stats</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>{stats.messages}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Messages</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>{stats.wiki}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Wiki Articles</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>{stats.tasks}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Project Tasks</div>
                                </div>
                            </div>
                        </div>

                        {/* Skills & Links Panel */}
                        <div style={{ flex: '1 1 250px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '16px' }}>
                                <h3 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#5865F2', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🚀 Top Skills</h3>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {skills.map((skill, i) => (
                                        <span key={i} style={{ background: 'rgba(88,101,242,0.1)', border: '1px solid rgba(88,101,242,0.3)', color: '#a5b4fc', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem' }}>
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '8px' }}>
                                {profile.github_link ? (
                                    <a href={profile.github_link} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', background: '#2b2d31', padding: '10px', borderRadius: '8px', color: '#fff', fontSize: '0.9rem', border: '1px solid rgba(255,255,255,0.08)' }}>🐙 GitHub</a>
                                ) : (
                                    <div style={{ flex: 1, textAlign: 'center', background: '#2b2d31', padding: '10px', borderRadius: '8px', color: 'rgba(255,255,255,0.3)', fontSize: '0.9rem', border: '1px solid rgba(255,255,255,0.05)' }}>🐙 GitHub</div>
                                )}
                                {profile.linkedin_link ? (
                                    <a href={profile.linkedin_link} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', background: '#0077b5', padding: '10px', borderRadius: '8px', color: '#fff', fontSize: '0.9rem' }}>💼 LinkedIn</a>
                                ) : (
                                    <div style={{ flex: 1, textAlign: 'center', background: 'rgba(0,119,181,0.2)', padding: '10px', borderRadius: '8px', color: 'rgba(255,255,255,0.3)', fontSize: '0.9rem' }}>💼 LinkedIn</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Projects & Teams */}
                    <div style={{ marginTop: '20px' }}>
                        <h3 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Projects ({projects.length})</h3>
                        {projects.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {projects.map(p => (
                                    <span key={p.id} style={{ background: '#2b2d31', padding: '6px 12px', borderRadius: '6px', fontSize: '0.85rem', color: '#fff', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        📋 {p.name}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Not currently assigned to any projects.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MemberPortfolioModal;

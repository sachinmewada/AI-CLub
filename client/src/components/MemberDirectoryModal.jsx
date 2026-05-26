import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const MemberDirectoryModal = ({ user, onClose }) => {
    const [members, setMembers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [skillsQuery, setSkillsQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const fetchMembers = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (searchQuery) params.append('query', searchQuery);
            if (skillsQuery) params.append('skills', skillsQuery);

            const res = await fetch(`${API_URL}/members/search?${params.toString()}`);
            const data = await res.json();
            if (data.members) {
                setMembers(data.members);
            }
        } catch (err) {
            console.error("Failed to fetch directory", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Debounce search
        const timeout = setTimeout(() => {
            fetchMembers();
        }, 300);
        return () => clearTimeout(timeout);
    }, [searchQuery, skillsQuery]);

    const handlePromote = async (email) => {
        if (!window.confirm(`Promote ${email} to Admin?`)) return;
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/admin/promote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message);
                fetchMembers();
            } else {
                alert(data.error);
            }
        } catch (err) {
            console.error("Failed to promote member", err);
        }
    };

    const handleDemote = async (email) => {
        if (!window.confirm(`Demote ${email} to regular Member?`)) return;
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/admin/demote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message);
                fetchMembers();
            } else {
                alert(data.error);
            }
        } catch (err) {
            console.error("Failed to demote member", err);
        }
    };

    return (
        <div className="auth-modal chat-modal" style={{ zIndex: 2000 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '800px', width: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <div>
                        <h2 style={{ margin: 0 }}>AI Smart Match & Directory</h2>
                        {user?.role === 'SuperAdmin' && <p style={{ margin: '4px 0 0 0', color: 'var(--primary-blue)', fontSize: '0.8rem', fontWeight: 600 }}>👑 Administrative Management Mode</p>}
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="Search by name or bio..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontFamily: 'inherit' }}
                        />
                    </div>
                    <div style={{ flex: 1, position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="🧠 AI Smart Match: Enter skills (e.g. React, Python)..."
                            value={skillsQuery}
                            onChange={(e) => setSkillsQuery(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px', border: '1px solid #5865F2', background: 'rgba(88, 101, 242, 0.05)', color: 'var(--text-main)', fontFamily: 'inherit', boxShadow: '0 0 5px rgba(88, 101, 242, 0.3)' }}
                        />
                    </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {loading ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>Loading directory...</p>
                    ) : members.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No AI Club members found matching your search.</p>
                    ) : (
                        members.map(member => (
                            <div key={member.id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', gap: '1.5rem', alignItems: 'flex-start', borderLeft: member.role === 'Admin' ? '4px solid var(--primary-blue)' : member.role === 'SuperAdmin' ? '4px solid #ffaa00' : 'none' }}>
                                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: member.role === 'SuperAdmin' ? '#ffaa00' : 'var(--primary-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem', fontWeight: 'bold', flexShrink: 0 }}>
                                    {member.name.charAt(0)}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <h3 style={{ margin: 0 }}>{member.name}</h3>
                                                {member.role && (
                                                    <span style={{
                                                        fontSize: '0.6rem',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        background: member.role === 'SuperAdmin' ? '#ffaa00' : member.role === 'Admin' ? 'var(--primary-blue)' : 'rgba(255,255,255,0.1)',
                                                        color: 'white',
                                                        fontWeight: 'bold',
                                                        textTransform: 'uppercase'
                                                    }}>
                                                        {member.role}
                                                    </span>
                                                )}
                                            </div>
                                            <p style={{ color: 'var(--primary-blue)', fontSize: '0.85rem', fontWeight: 600, margin: '0.2rem 0' }}>{member.experience_level}</p>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                {member.github_link && <a href={member.github_link} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'underline' }}>GitHub</a>}
                                                {member.linkedin_link && <a href={member.linkedin_link} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'underline' }}>LinkedIn</a>}
                                            </div>
                                            {user?.role === 'SuperAdmin' && member.email !== user?.email && member.role !== 'SuperAdmin' && (
                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                    {member.role === 'Admin' ? (
                                                        <button
                                                            onClick={() => handleDemote(member.email)}
                                                            className="cta-button"
                                                            style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#f23f42' }}
                                                        >
                                                            ↓ Demote to Member
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handlePromote(member.email)}
                                                            className="cta-button"
                                                            style={{ padding: '4px 10px', fontSize: '0.75rem', background: 'var(--primary-blue)' }}
                                                        >
                                                            ↑ Promote to Admin
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '1rem', lineHeight: 1.5 }}>
                                        {member.bio || 'This member has not written a bio yet.'}
                                    </p>

                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        {member.skills_tags && (() => {
                                            try {
                                                const tags = JSON.parse(member.skills_tags);
                                                return tags.map(tag => (
                                                    <span key={tag} style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary-blue)', padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.8rem', fontWeight: 500, border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                                                        {tag}
                                                    </span>
                                                ));
                                            } catch (e) {
                                                return null;
                                            }
                                        })()}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default MemberDirectoryModal;

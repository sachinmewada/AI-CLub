import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const medalColors = ['#FFD700', '#C0C0C0', '#CD7F32'];
const medals = ['🥇', '🥈', '🥉'];

const LeaderboardModal = ({ onClose }) => {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('messages');

    useEffect(() => {
        fetch(`${API_URL}/leaderboard`)
            .then(res => res.json())
            .then(d => { setData(d); setIsLoading(false); })
            .catch(() => setIsLoading(false));
    }, []);

    const tabs = [
        { id: 'messages', label: '💬 Most Active', key: 'message_count', unit: 'messages', data: data?.messages },
        { id: 'wiki', label: '📚 Knowledge', key: 'wiki_count', unit: 'articles', data: data?.wiki },
        { id: 'projects', label: '🔨 Builders', key: 'task_count', unit: 'tasks', data: data?.projects },
    ];

    const activeTabData = tabs.find(t => t.id === activeTab);
    const rows = activeTabData?.data || [];
    const maxScore = rows[0]?.[activeTabData?.key] || 1;

    const avatarColor = (name) => {
        const colors = ['#5865F2', '#3ba55c', '#f0b132', '#ed4245', '#a855f7', '#06b6d4', '#f97316'];
        let hash = 0;
        for (let i = 0; i < (name || '').length; i++) hash = (name.charCodeAt(i) + ((hash << 5) - hash)) | 0;
        return colors[Math.abs(hash) % colors.length];
    };

    return (
        <div className="auth-modal" style={{ zIndex: 2001 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '600px', width: '95%', background: '#1e1f22', padding: 0, overflow: 'hidden', borderRadius: '16px' }}>

                {/* Header */}
                <div style={{ padding: '20px 24px', background: 'linear-gradient(120deg, #f0b132, #ed4245)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                    <div>
                        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            🏆 Contribution Leaderboard
                        </h2>
                        <p style={{ margin: '4px 0 0 0', color: 'rgba(255,255,255,0.8)', fontSize: '0.82rem' }}>
                            Celebrating top contributors across the AI Club
                        </p>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: '8px', width: '36px', height: '36px', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', padding: '0 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: '#2b2d31' }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                background: 'none', border: 'none', padding: '14px 16px', cursor: 'pointer',
                                color: activeTab === tab.id ? '#fff' : '#949ba4', fontWeight: activeTab === tab.id ? 700 : 400,
                                fontSize: '0.88rem', borderBottom: activeTab === tab.id ? '2px solid #f0b132' : '2px solid transparent',
                                transition: 'color 0.2s', whiteSpace: 'nowrap'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div style={{ padding: '20px', overflowY: 'auto', maxHeight: '60vh' }}>
                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>⏳</div>
                            Loading leaderboard...
                        </div>
                    ) : rows.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🏁</div>
                            <p>No data yet — be the first to contribute!</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {rows.map((row, i) => {
                                const score = row[activeTabData.key];
                                const pct = Math.round((score / maxScore) * 100);
                                const isTop3 = i < 3;
                                return (
                                    <div
                                        key={i}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: '14px',
                                            padding: '12px 16px',
                                            background: isTop3 ? `rgba(${i === 0 ? '255,215,0' : i === 1 ? '192,192,192' : '205,127,50'}, 0.06)` : 'rgba(255,255,255,0.03)',
                                            border: `1px solid ${isTop3 ? `rgba(${i === 0 ? '255,215,0' : i === 1 ? '192,192,192' : '205,127,50'}, 0.2)` : 'rgba(255,255,255,0.05)'}`,
                                            borderRadius: '10px', transition: 'transform 0.15s',
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        {/* Rank */}
                                        <div style={{ width: '28px', textAlign: 'center', fontSize: isTop3 ? '1.3rem' : '0.9rem', color: isTop3 ? medalColors[i] : '#777', fontWeight: 700, flexShrink: 0 }}>
                                            {isTop3 ? medals[i] : `#${i + 1}`}
                                        </div>

                                        {/* Avatar */}
                                        <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: avatarColor(row.user_name), display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '1rem', flexShrink: 0 }}>
                                            {(row.user_name || '?')[0].toUpperCase()}
                                        </div>

                                        {/* Name + bar */}
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                                                <span style={{ fontWeight: 600, color: '#fff', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {row.user_name || 'Unknown'}
                                                </span>
                                                <span style={{ fontSize: '0.8rem', color: isTop3 ? medalColors[i] : '#777', fontWeight: 700, flexShrink: 0, marginLeft: '8px' }}>
                                                    {score} {activeTabData.unit}
                                                </span>
                                            </div>
                                            {/* Progress bar */}
                                            <div style={{ height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{
                                                    height: '100%', width: `${pct}%`, borderRadius: '4px',
                                                    background: isTop3 ? `linear-gradient(90deg, ${medalColors[i]}, ${medalColors[i]}99)` : '#5865F2',
                                                    transition: 'width 0.8s ease'
                                                }} />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.07)', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    🤖 Rankings update in real time based on platform activity
                </div>
            </div>
        </div>
    );
};

export default LeaderboardModal;

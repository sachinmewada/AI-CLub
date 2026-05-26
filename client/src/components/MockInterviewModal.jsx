import React, { useState, useRef, useEffect } from 'react';

const API_URL = '/api';

// Simple markdown-to-JSX renderer for code blocks and bold
function RenderMessage({ text }) {
    const parts = text.split(/(```[\s\S]*?```|`[^`]+`|\*\*[^*]+\*\*)/g);
    return (
        <span>
            {parts.map((part, i) => {
                if (part.startsWith('```') && part.endsWith('```')) {
                    const code = part.slice(3, -3).replace(/^[a-z]+\n/, '');
                    return (
                        <pre key={i} style={{ background: '#1a1b1e', borderRadius: '6px', padding: '10px 14px', overflowX: 'auto', fontSize: '0.85rem', margin: '8px 0', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'monospace' }}>
                            <code style={{ color: '#a9dc76' }}>{code}</code>
                        </pre>
                    );
                } else if (part.startsWith('`') && part.endsWith('`')) {
                    return <code key={i} style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.9em', color: '#a9dc76' }}>{part.slice(1, -1)}</code>;
                } else if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={i}>{part.slice(2, -2)}</strong>;
                }
                // Handle line breaks
                return <span key={i}>{part.split('\n').map((line, j) => <span key={j}>{line}{j < part.split('\n').length - 1 && <br />}</span>)}</span>;
            })}
        </span>
    );
}

const MockInterviewModal = ({ user, onClose }) => {
    const [phase, setPhase] = useState('setup'); // 'setup' | 'interview'
    const [topic, setTopic] = useState('Frontend Development (React)');
    const [difficulty, setDifficulty] = useState('Intermediate');
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (phase === 'interview') {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
            if (!isLoading) inputRef.current?.focus();
        }
    }, [messages, phase, isLoading]);

    const startInterview = async () => {
        setPhase('interview');
        setIsLoading(true);
        try {
            const initialHistory = [{ role: 'user', content: `Hello! I am ready for my ${difficulty} interview on ${topic}. Please ask the first question.` }];

            const res = await fetch(`${API_URL}/ai/interview`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, difficulty, history: initialHistory })
            });
            const data = await res.json();

            if (data.reply) {
                setMessages([
                    ...initialHistory,
                    { role: 'assistant', content: data.reply }
                ]);
            } else {
                setMessages([{ role: 'assistant', content: '⚠️ Could not start interview. Please try again.' }]);
            }
        } catch (e) {
            setMessages([{ role: 'assistant', content: '⚠️ Network error. Please check your connection.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');

        const newMessages = [...messages, { role: 'user', content: userMessage }];
        setMessages(newMessages);
        setIsLoading(true);

        try {
            const res = await fetch(`${API_URL}/ai/interview`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, difficulty, history: newMessages })
            });
            const data = await res.json();

            if (data.reply) {
                setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
            } else {
                setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ ' + (data.error || 'Something went wrong.') }]);
            }
        } catch {
            setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Network error. Please check your connection.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const endInterview = () => {
        setInput('end interview');
        // trigger the effect of sending this message
        setTimeout(() => {
            const form = document.getElementById('interview-form');
            if (form) form.requestSubmit();
        }, 100);
    };

    return (
        <div className="auth-modal" style={{ zIndex: 2005 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '800px', width: '95%', height: '85vh', background: '#1e1f22', padding: 0, overflow: 'hidden', borderRadius: '16px', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>

                {/* Header */}
                <div style={{ padding: '16px 24px', background: 'linear-gradient(135deg, #1d4ed8, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                    <div>
                        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            🎙️ AI Mock Interview Assistant
                        </h2>
                        {phase === 'interview' && (
                            <p style={{ margin: '4px 0 0 0', color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem', display: 'flex', gap: '8px' }}>
                                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '12px' }}>{topic}</span>
                                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '12px' }}>{difficulty}</span>
                            </p>
                        )}
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: '8px', width: '36px', height: '36px', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}>✕</button>
                </div>

                {phase === 'setup' ? (
                    /* Setup Screen */
                    <div style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', overflowY: 'auto' }}>
                        <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>👨‍💻</div>
                        <h3 style={{ color: 'var(--text-main)', fontSize: '1.4rem', marginBottom: '8px' }}>Configure Your Interview</h3>
                        <p style={{ color: 'var(--text-muted)', textAlign: 'center', maxWidth: '500px', marginBottom: '30px' }}>
                            Practice your technical interviewing skills in a pressure-free environment. Gemini will act as your interviewer, asking questions and evaluating your responses.
                        </p>

                        <div style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '8px', fontWeight: 500 }}>Interview Topic / Role</label>
                                <select
                                    value={topic}
                                    onChange={e => setTopic(e.target.value)}
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--card-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontSize: '1rem', outline: 'none' }}
                                >
                                    <option value="Frontend Development (React)">Frontend Development (React)</option>
                                    <option value="Backend Development (Node.js)">Backend Development (Node.js)</option>
                                    <option value="Python Data Structures & Algorithms">Python Data Structures & Algorithms</option>
                                    <option value="Machine Learning / Data Science">Machine Learning / Data Science</option>
                                    <option value="Database Design (SQL)">Database Design (SQL)</option>
                                    <option value="System Design">System Design</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '8px', fontWeight: 500 }}>Difficulty Level</label>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    {['Beginner', 'Intermediate', 'Advanced'].map(diff => (
                                        <button
                                            key={diff}
                                            onClick={() => setDifficulty(diff)}
                                            style={{
                                                flex: 1, padding: '10px', borderRadius: '8px', border: `1px solid ${difficulty === diff ? '#5865F2' : 'var(--card-border)'}`,
                                                background: difficulty === diff ? 'rgba(88, 101, 242, 0.1)' : 'var(--input-bg)',
                                                color: difficulty === diff ? '#a5b4fc' : 'var(--text-main)', cursor: 'pointer', transition: 'all 0.2s', fontWeight: difficulty === diff ? 600 : 400
                                            }}
                                        >
                                            {diff}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                onClick={startInterview}
                                style={{ width: '100%', padding: '14px', borderRadius: '8px', background: 'linear-gradient(135deg, #1d4ed8, #a855f7)', color: '#fff', fontSize: '1.1rem', fontWeight: 600, border: 'none', cursor: 'pointer', marginTop: '10px', boxShadow: '0 4px 15px rgba(29, 78, 216, 0.4)', transition: 'transform 0.2s' }}
                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                Start Interview
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Interview Interface */
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#2b2d31' }}>

                        {/* Messages Area */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {messages.filter(m => m.role === 'assistant' || (m.role === 'user' && !m.content.includes("Hello! I am ready for my"))).map((msg, i) => (
                                <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: '12px', alignItems: 'flex-start' }}>
                                    {msg.role === 'assistant' && (
                                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #1d4ed8, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>🎙️</div>
                                    )}
                                    <div style={{
                                        maxWidth: '85%',
                                        padding: '12px 16px',
                                        borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                        background: msg.role === 'user' ? '#1d4ed8' : '#1e1f22',
                                        color: '#fff',
                                        fontSize: '0.95rem',
                                        lineHeight: '1.6',
                                        border: msg.role === 'assistant' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                    }}>
                                        <RenderMessage text={msg.content} />
                                    </div>
                                    {msg.role === 'user' && (
                                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#3ba55c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', color: '#fff', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>
                                            {user?.name?.[0]?.toUpperCase() || 'U'}
                                        </div>
                                    )}
                                </div>
                            ))}

                            {isLoading && (
                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #1d4ed8, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>🎙️</div>
                                    <div style={{ padding: '12px 16px', borderRadius: '16px 16px 16px 4px', background: '#1e1f22', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                                        {[0, 1, 2].map(d => (
                                            <div key={d} style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a5b4fc', animation: 'bounce 1.2s infinite', animationDelay: `${d * 0.2}s` }} />
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div ref={bottomRef} />
                        </div>

                        {/* Input Area */}
                        <div style={{ padding: '16px 20px', background: '#1e1f22', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <form id="interview-form" onSubmit={sendMessage} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <textarea
                                    ref={inputRef}
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            sendMessage(e);
                                        }
                                    }}
                                    placeholder="Type your answer here... (Shift+Enter for new line)"
                                    style={{
                                        width: '100%', minHeight: '80px', maxHeight: '150px',
                                        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                                        borderRadius: '10px', padding: '12px 16px', color: '#fff',
                                        fontSize: '0.95rem', resize: 'vertical', outline: 'none', lineHeight: '1.5',
                                        transition: 'border-color 0.2s'
                                    }}
                                    disabled={isLoading}
                                    onFocus={e => e.target.style.borderColor = '#5865F2'}
                                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                                />
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <button
                                        type="button"
                                        onClick={endInterview}
                                        disabled={isLoading || messages.length <= 1}
                                        style={{ background: 'transparent', border: '1px solid #ed4245', color: '#ed4245', padding: '8px 16px', borderRadius: '6px', cursor: (isLoading || messages.length <= 1) ? 'not-allowed' : 'pointer', fontSize: '0.9rem', transition: 'background 0.2s', opacity: (isLoading || messages.length <= 1) ? 0.5 : 1 }}
                                        onMouseEnter={e => { if (!isLoading && messages.length > 1) e.currentTarget.style.background = 'rgba(237,66,69,0.1)'; }}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                    >
                                        End Interview & Get Feedback
                                    </button>

                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button
                                            type="button"
                                            onClick={() => { setInput('Can you give me a hint?'); inputRef.current?.focus(); }}
                                            disabled={isLoading}
                                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', padding: '8px 16px', borderRadius: '6px', cursor: isLoading ? 'not-allowed' : 'pointer', fontSize: '0.9rem', transition: 'background 0.2s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                        >
                                            💡 Hint
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!input.trim() || isLoading}
                                            style={{
                                                background: input.trim() && !isLoading ? 'linear-gradient(135deg, #1d4ed8, #a855f7)' : 'rgba(255,255,255,0.08)',
                                                border: 'none', color: '#fff', padding: '8px 24px', borderRadius: '6px',
                                                cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed', fontSize: '0.95rem', fontWeight: 600,
                                                boxShadow: input.trim() && !isLoading ? '0 4px 15px rgba(29, 78, 216, 0.4)' : 'none'
                                            }}
                                        >
                                            {isLoading ? 'Sending...' : 'Send Answer'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MockInterviewModal;

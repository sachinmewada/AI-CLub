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
                        <pre key={i} style={{ background: '#1a1b1e', borderRadius: '6px', padding: '10px 14px', overflowX: 'auto', fontSize: '0.8rem', margin: '8px 0', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'monospace' }}>
                            <code style={{ color: '#a9dc76' }}>{code}</code>
                        </pre>
                    );
                } else if (part.startsWith('`') && part.endsWith('`')) {
                    return <code key={i} style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.85em', color: '#a9dc76' }}>{part.slice(1, -1)}</code>;
                } else if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={i}>{part.slice(2, -2)}</strong>;
                }
                // Handle line breaks
                return <span key={i}>{part.split('\n').map((line, j) => <span key={j}>{line}{j < part.split('\n').length - 1 && <br />}</span>)}</span>;
            })}
        </span>
    );
}

const AIChatbot = ({ user }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'code-review'
    const [messages, setMessages] = useState([
        { role: 'assistant', content: '👋 Hi! I\'m your Enterprise AI Hub Assistant. Ask me anything about ML, Python, project ideas, code debugging, or AI concepts!' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    // Code Review State
    const [codeInput, setCodeInput] = useState('');
    const [codeLanguage, setCodeLanguage] = useState('python');
    const [codeReview, setCodeReview] = useState(null);
    const [isCodeLoading, setIsCodeLoading] = useState(false);

    // Voice Input State
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    useEffect(() => {
        if (isOpen && !isMinimized) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isOpen, isMinimized]);

    useEffect(() => {
        if (isOpen && !isMinimized) {
            inputRef.current?.focus();
        }
    }, [isOpen, isMinimized]);

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setIsLoading(true);

        try {
            const history = messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', content: m.content }));
            const res = await fetch(`${API_URL}/ai/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMessage, history })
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

    const clearChat = () => {
        setMessages([{ role: 'assistant', content: '👋 Hi! I\'m your Enterprise AI Hub Assistant. Ask me anything about ML, Python, project ideas, code debugging, or AI concepts!' }]);
    };

    const handleCodeReview = async () => {
        if (!codeInput.trim() || isCodeLoading) return;
        setIsCodeLoading(true);
        setCodeReview(null);
        try {
            const prompt = `You are an expert ${codeLanguage} code reviewer.
Review the following code and provide structured feedback. Reply ONLY with valid JSON, no markdown:\n{
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "overall_quality": "Good/Fair/Needs Work",
  "score": 75,
  "refactored_snippet": "// improved version here",
  "summary": "One sentence review"
}

Code to review (${codeLanguage}):
\`\`\`${codeLanguage}
${codeInput.substring(0, 5000)}
\`\`\``;

            const res = await fetch(`${API_URL}/ai/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: prompt, history: [] })
            });
            const data = await res.json();
            if (data.reply) {
                const clean = data.reply.replace(/```json\n?|\n?```/g, '').trim();
                setCodeReview(JSON.parse(clean));
            } else {
                setCodeReview({ error: data.error || 'Review failed.' });
            }
        } catch (e) {
            setCodeReview({ error: 'Could not parse review. ' + e.message });
        } finally {
            setIsCodeLoading(false);
        }
    };

    const suggestions = [
        'Explain transformers in simple terms',
        'Write a Python script to load a CSV',
        'How do I fine-tune a model?',
        'Generate a project README template',
    ];

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Speech recognition is not supported in this browser.");
            return;
        }

        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onstart = () => setIsListening(true);
        recognitionRef.current.onend = () => setIsListening(false);
        recognitionRef.current.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            setIsListening(false);
        };
        recognitionRef.current.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInput(prev => prev ? `${prev} ${transcript}` : transcript);
            inputRef.current?.focus();
        };

        recognitionRef.current.start();
    };

    return (
        <>
            {/* Floating Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    style={{
                        position: 'fixed',
                        bottom: '28px',
                        right: '28px',
                        width: '58px',
                        height: '58px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #5865F2, #a855f7)',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        boxShadow: '0 4px 20px rgba(88, 101, 242, 0.5)',
                        zIndex: 9999,
                        transition: 'transform 0.2s, box-shadow 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; e.currentTarget.style.boxShadow = '0 6px 28px rgba(88,101,242,0.7)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(88,101,242,0.5)'; }}
                    title="Open AI Assistant"
                >
                    🤖
                </button>
            )}

            {/* Chat Panel */}
            {isOpen && (
                <div style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    width: '380px',
                    height: isMinimized ? '56px' : '580px',
                    background: 'rgba(30,31,34,0.98)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
                    zIndex: 9999,
                    overflow: 'hidden',
                    transition: 'height 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '14px 16px',
                        background: 'linear-gradient(120deg, #5865F2 0%, #a855f7 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexShrink: 0,
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ fontSize: '1.4rem' }}>🤖</div>
                            <div>
                                <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>AI Club Assistant</div>
                                <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ width: '6px', height: '6px', background: '#3ba55c', borderRadius: '50%', display: 'inline-block' }}></span>
                                    Powered by Gemini
                                </div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={clearChat} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }} title="Clear chat">🗑️</button>
                            <button onClick={() => setIsMinimized(!isMinimized)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }} title={isMinimized ? 'Expand' : 'Minimize'}>
                                {isMinimized ? '▲' : '▼'}
                            </button>
                            <button onClick={() => setIsOpen(false)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }} title="Close">✕</button>
                        </div>
                    </div>

                    {/* Tab Bar */}
                    {!isMinimized && (
                        <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.25)', flexShrink: 0 }}>
                            {[{ id: 'chat', label: '💬 Chat' }, { id: 'code-review', label: '💻 Code Review' }].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    style={{
                                        flex: 1, background: 'none', border: 'none', padding: '10px', cursor: 'pointer',
                                        color: activeTab === tab.id ? '#fff' : 'rgba(255,255,255,0.5)',
                                        fontWeight: activeTab === tab.id ? 700 : 400, fontSize: '0.82rem',
                                        borderBottom: activeTab === tab.id ? '2px solid #a855f7' : '2px solid transparent',
                                        transition: 'all 0.2s'
                                    }}
                                >{tab.label}</button>
                            ))}
                        </div>
                    )}

                    {!isMinimized && activeTab === 'chat' && (
                        <>
                            {/* Messages */}
                            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {messages.map((msg, i) => (
                                    <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: '8px', alignItems: 'flex-start' }}>
                                        {msg.role === 'assistant' && (
                                            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg, #5865F2, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', flexShrink: 0 }}>🤖</div>
                                        )}
                                        <div style={{
                                            maxWidth: '80%',
                                            padding: '10px 14px',
                                            borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                            background: msg.role === 'user' ? 'linear-gradient(135deg, #5865F2, #4752c4)' : 'rgba(255,255,255,0.07)',
                                            color: '#fff',
                                            fontSize: '0.875rem',
                                            lineHeight: '1.5',
                                            border: msg.role === 'assistant' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                                            wordBreak: 'break-word',
                                        }}>
                                            <RenderMessage text={msg.content} />
                                        </div>
                                        {msg.role === 'user' && (
                                            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#3ba55c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#fff', fontWeight: 'bold', flexShrink: 0 }}>
                                                {user?.name?.[0]?.toUpperCase() || 'U'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {isLoading && (
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg, #5865F2, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}>🤖</div>
                                        <div style={{ padding: '10px 14px', borderRadius: '16px 16px 16px 4px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '4px', alignItems: 'center' }}>
                                            {[0, 1, 2].map(d => (
                                                <div key={d} style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#5865F2', animation: 'bounce 1.2s infinite', animationDelay: `${d * 0.2}s` }} />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Quick suggestions - only show if 1 message */}
                                {messages.length === 1 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                                        <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>Quick questions:</div>
                                        {suggestions.map((s, i) => (
                                            <button
                                                key={i}
                                                onClick={() => { setInput(s); inputRef.current?.focus(); }}
                                                style={{ textAlign: 'left', padding: '8px 12px', background: 'rgba(88,101,242,0.12)', border: '1px solid rgba(88,101,242,0.3)', borderRadius: '8px', color: '#a5b4fc', cursor: 'pointer', fontSize: '0.8rem', transition: 'background 0.2s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(88,101,242,0.25)'}
                                                onMouseLeave={e => e.currentTarget.style.background = 'rgba(88,101,242,0.12)'}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <div ref={bottomRef} />
                            </div>

                            {/* Input */}
                            <form onSubmit={sendMessage} style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.2)' }}>
                                <input
                                    ref={inputRef}
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    placeholder="Ask anything about AI, ML, code..."
                                    style={{ flex: 1, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '10px', padding: '10px 14px', color: '#fff', fontSize: '0.875rem', outline: 'none' }}
                                    disabled={isLoading}
                                    onFocus={e => e.target.style.borderColor = '#5865F2'}
                                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                                />
                                <button
                                    type="button"
                                    onClick={toggleListening}
                                    style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '10px',
                                        background: isListening ? '#ed4245' : 'rgba(255,255,255,0.08)',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#fff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '1.2rem',
                                        transition: 'all 0.2s',
                                        flexShrink: 0,
                                        boxShadow: isListening ? '0 0 12px rgba(237, 66, 69, 0.4)' : 'none',
                                        animation: isListening ? 'pulse-red 1.5s infinite' : 'none'
                                    }}
                                    title={isListening ? "Stop listening" : "Start voice input"}
                                >
                                    {isListening ? '🛑' : '🎤'}
                                </button>
                                <button
                                    type="submit"
                                    disabled={!input.trim() || isLoading}
                                    style={{ width: '40px', height: '40px', borderRadius: '10px', background: input.trim() && !isLoading ? 'linear-gradient(135deg, #5865F2, #a855f7)' : 'rgba(255,255,255,0.08)', border: 'none', cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', transition: 'background 0.2s', flexShrink: 0 }}
                                >
                                    ➤
                                </button>
                            </form>
                        </>
                    )}

                    {/* Code Review Panel */}
                    {!isMinimized && activeTab === 'code-review' && (
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: '14px', gap: '12px' }}>
                            {/* Language + Textarea */}
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', flexShrink: 0 }}>Language:</label>
                                <select
                                    value={codeLanguage}
                                    onChange={e => setCodeLanguage(e.target.value)}
                                    style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', borderRadius: '6px', padding: '4px 8px', fontSize: '0.8rem', flex: 1 }}
                                >
                                    {['python', 'javascript', 'typescript', 'java', 'sql', 'go', 'c++', 'rust'].map(l => (
                                        <option key={l} value={l} style={{ background: '#1e1f22' }}>{l}</option>
                                    ))}
                                </select>
                            </div>
                            <textarea
                                value={codeInput}
                                onChange={e => setCodeInput(e.target.value)}
                                placeholder={`Paste your ${codeLanguage} code here...`}
                                style={{ flex: '0 0 160px', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#a9dc76', fontFamily: 'monospace', fontSize: '0.78rem', resize: 'none', outline: 'none', lineHeight: '1.5' }}
                            />
                            <button
                                onClick={handleCodeReview}
                                disabled={!codeInput.trim() || isCodeLoading}
                                style={{ padding: '10px', background: codeInput.trim() && !isCodeLoading ? 'linear-gradient(135deg, #5865F2, #a855f7)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: codeInput.trim() && !isCodeLoading ? 'pointer' : 'not-allowed', transition: 'background 0.2s' }}
                            >
                                {isCodeLoading ? '⏳ Reviewing...' : '🔍 Review Code'}
                            </button>

                            {/* Review Results */}
                            {isCodeLoading && (
                                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', padding: '12px' }}>⚙️ Gemini is reviewing your code...</div>
                            )}
                            {codeReview?.error && (
                                <div style={{ color: '#ed4245', padding: '10px', background: 'rgba(237,66,69,0.1)', borderRadius: '8px', fontSize: '0.82rem' }}>⚠️ {codeReview.error}</div>
                            )}
                            {codeReview && !codeReview.error && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {/* Score */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '1.6rem', fontWeight: 800, color: codeReview.score >= 80 ? '#23a55a' : codeReview.score >= 60 ? '#f0b132' : '#ed4245' }}>{codeReview.score}</div>
                                        <div>
                                            <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.85rem' }}>{codeReview.overall_quality}</div>
                                            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem' }}>{codeReview.summary}</div>
                                        </div>
                                    </div>
                                    {/* Issues */}
                                    {codeReview.issues?.length > 0 && (
                                        <div style={{ background: 'rgba(237,66,69,0.08)', border: '1px solid rgba(237,66,69,0.25)', borderRadius: '8px', padding: '10px 12px' }}>
                                            <div style={{ color: '#ed4245', fontWeight: 600, fontSize: '0.8rem', marginBottom: '6px' }}>⚠️ Issues</div>
                                            <ul style={{ margin: 0, paddingLeft: '16px', color: 'rgba(255,255,255,0.8)', fontSize: '0.78rem', lineHeight: '1.7' }}>
                                                {codeReview.issues.map((s, i) => <li key={i}>{s}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {/* Suggestions */}
                                    {codeReview.suggestions?.length > 0 && (
                                        <div style={{ background: 'rgba(88,101,242,0.08)', border: '1px solid rgba(88,101,242,0.25)', borderRadius: '8px', padding: '10px 12px' }}>
                                            <div style={{ color: '#a5b4fc', fontWeight: 600, fontSize: '0.8rem', marginBottom: '6px' }}>💡 Suggestions</div>
                                            <ul style={{ margin: 0, paddingLeft: '16px', color: 'rgba(255,255,255,0.8)', fontSize: '0.78rem', lineHeight: '1.7' }}>
                                                {codeReview.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {/* Refactored snippet */}
                                    {codeReview.refactored_snippet && (
                                        <div style={{ background: 'rgba(35,165,90,0.07)', border: '1px solid rgba(35,165,90,0.2)', borderRadius: '8px', padding: '10px 12px' }}>
                                            <div style={{ color: '#23a55a', fontWeight: 600, fontSize: '0.8rem', marginBottom: '6px' }}>✨ Refactored</div>
                                            <pre style={{ margin: 0, background: '#1a1b1e', borderRadius: '6px', padding: '8px 10px', overflowX: 'auto', fontSize: '0.72rem', color: '#a9dc76', fontFamily: 'monospace' }}>{codeReview.refactored_snippet}</pre>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            <style>{`
                @keyframes bounce {
                    0%, 60%, 100% { transform: translateY(0); }
                    30% { transform: translateY(-8px); }
                }
                @keyframes pulse-red {
                    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(237, 66, 69, 0.7); }
                    70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(237, 66, 69, 0); }
                    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(237, 66, 69, 0); }
                }
            `}</style>
        </>
    );
};

export default AIChatbot;

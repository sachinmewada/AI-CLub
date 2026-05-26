import React, { useState } from 'react';

const API_URL = '/api';

const ResumeAnalyzer = ({ onClose }) => {
    const [resumeText, setResumeText] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [interviewPrep, setInterviewPrep] = useState(null);
    const [isPrepping, setIsPrepping] = useState(false);

    const handleAnalyze = async (e) => {
        e.preventDefault();
        if (!resumeText.trim()) return;
        setIsLoading(true);
        setError('');
        setAnalysis(null);

        try {
            const body = { resume_text: resumeText };
            if (selectedFile) {
                body.file_data = {
                    data: selectedFile.base64,
                    mimeType: selectedFile.type
                };
            }

            const res = await fetch(`${API_URL}/ai/analyze-resume`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (data.analysis) {
                setAnalysis(data.analysis);
            } else {
                setError(data.error || 'Analysis failed.');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGeneratePrep = async () => {
        if (!analysis && !resumeText.trim()) return;
        setIsPrepping(true);
        try {
            const res = await fetch(`${API_URL}/ai/generate-interview-prep`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resume_text: resumeText, analysis })
            });
            const data = await res.json();
            if (data.technical || data.behavioral) {
                setInterviewPrep(data);
            }
        } catch (err) {
            console.error('Prep fail:', err);
        } finally {
            setIsPrepping(false);
        }
    };

    const handleFile = (file) => {
        if (!file) return;

        const isImage = file.type.startsWith('image/');
        const isPDF = file.type === 'application/pdf';
        const isText = file.type === 'text/plain';
        const isWord = file.type === 'application/msword' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        if (!isImage && !isPDF && !isText && !isWord) {
            setError('Unsupported file type. Please upload a .txt, .pdf, .doc, .docx, or image file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            const base64Content = ev.target.result;
            if (isText) {
                setResumeText(base64Content);
                setSelectedFile(null);
            } else {
                setSelectedFile({
                    name: file.name,
                    type: file.type,
                    base64: base64Content
                });
                // Clear text area if a file is uploaded to focus on the file
                setResumeText(`[File Uploaded: ${file.name}]`);
            }
        };

        if (isText) {
            reader.readAsText(file);
        } else {
            reader.readAsDataURL(file);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragActive(false);
        const file = e.dataTransfer.files[0];
        handleFile(file);
    };

    const scoreColor = (score) => {
        if (score >= 80) return '#23a55a';
        if (score >= 60) return '#f0b132';
        return '#ed4245';
    };

    const scoreLabel = (score) => {
        if (score >= 80) return 'Strong';
        if (score >= 60) return 'Good';
        return 'Needs Work';
    };

    return (
        <div className="auth-modal" style={{ zIndex: 2001 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '900px', width: '95%', height: '90vh', display: 'flex', flexDirection: 'column', background: '#1e1f22', padding: 0, overflow: 'hidden' }}>

                {/* Header */}
                <div style={{ padding: '20px 24px', background: 'linear-gradient(120deg, #5865F2, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                    <div>
                        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            📄 AI Resume Analyzer
                        </h2>
                        <p style={{ margin: '4px 0 0 0', color: 'rgba(255,255,255,0.75)', fontSize: '0.85rem' }}>Powered by Gemini — Paste your resume to get AI-powered skill analysis</p>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: '8px', width: '36px', height: '36px', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', gap: '0', flexDirection: 'row' }}>
                    {/* Input Panel */}
                    <div style={{ width: '40%', minWidth: '320px', padding: '20px', borderRight: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1rem', fontWeight: 600 }}>Paste Your Resume Text</h3>

                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                            onDragLeave={() => setDragActive(false)}
                            onDrop={handleDrop}
                            style={{ border: `2px dashed ${dragActive ? '#5865F2' : 'rgba(255,255,255,0.15)'}`, borderRadius: '10px', padding: '16px', textAlign: 'center', transition: 'border-color 0.2s', cursor: 'pointer', background: dragActive ? 'rgba(88,101,242,0.06)' : 'transparent' }}
                            onClick={() => document.getElementById('resume-file-input').click()}
                        >
                            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📄</div>
                            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>Drop a .txt, .pdf, .docx, or image here or click to upload</p>
                            <input id="resume-file-input" type="file" accept=".txt,.pdf,.doc,.docx,image/*" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
                        </div>

                        {selectedFile && (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(88,101,242,0.1)', border: '1px solid rgba(88,101,242,0.3)', borderRadius: '8px', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#a5b4fc', overflow: 'hidden' }}>
                                    <span>📎</span>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedFile.name}</span>
                                </div>
                                <button onClick={() => { setSelectedFile(null); setResumeText(''); }} style={{ background: 'none', border: 'none', color: '#ed4245', cursor: 'pointer', fontSize: '1.1rem' }}>✕</button>
                            </div>
                        )}

                        <textarea
                            value={resumeText}
                            onChange={e => setResumeText(e.target.value)}
                            placeholder="Or paste your resume content here...

Name: John Doe
Email: john@example.com

SKILLS
Python, TensorFlow, PyTorch, scikit-learn, pandas, SQL...

EXPERIENCE
ML Engineer at XYZ..."
                            style={{ flex: 1, minHeight: '320px', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem', resize: 'none', outline: 'none', lineHeight: '1.5', fontFamily: 'monospace' }}
                        />

                        <button
                            onClick={handleAnalyze}
                            disabled={!resumeText.trim() || isLoading}
                            style={{ padding: '12px', background: resumeText.trim() && !isLoading ? 'linear-gradient(135deg, #5865F2, #a855f7)' : 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '10px', color: '#fff', fontWeight: 700, fontSize: '0.95rem', cursor: resumeText.trim() && !isLoading ? 'pointer' : 'not-allowed', transition: 'background 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        >
                            {isLoading ? (
                                <>⏳ Analyzing with Gemini...</>
                            ) : (
                                <>🔍 Analyze Resume</>
                            )}
                        </button>

                        {error && (
                            <div style={{ padding: '10px 14px', background: 'rgba(237,66,69,0.15)', border: '1px solid rgba(237,66,69,0.3)', borderRadius: '8px', color: '#ed4245', fontSize: '0.85rem' }}>
                                ⚠️ {error}
                            </div>
                        )}
                    </div>

                    {/* Results Panel */}
                    <div style={{ flex: 1, padding: '20px', overflow: 'auto' }}>
                        {!analysis && !isLoading ? (
                            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center', gap: '12px' }}>
                                <div style={{ fontSize: '4rem' }}>🤖</div>
                                <h3 style={{ margin: 0, color: 'var(--text-main)' }}>Ready to Analyze</h3>
                                <p style={{ maxWidth: '300px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                                    Paste your resume on the left and click Analyze. Gemini will extract your skills, identify gaps, and provide personalized suggestions.
                                </p>
                            </div>
                        ) : isLoading ? (
                            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                                <div style={{ fontSize: '3rem', animation: 'spin 1s linear infinite' }}>⚙️</div>
                                <p style={{ color: 'var(--text-muted)' }}>Gemini is analyzing your resume...</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {/* Score Card */}
                                <div style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${scoreColor(analysis.overall_score)}44`, borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                                    <div style={{ textAlign: 'center', minWidth: '80px' }}>
                                        <div style={{ fontSize: '2.5rem', fontWeight: 800, color: scoreColor(analysis.overall_score) }}>{analysis.overall_score}</div>
                                        <div style={{ fontSize: '0.75rem', color: scoreColor(analysis.overall_score), fontWeight: 600 }}>{scoreLabel(analysis.overall_score)}</div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ 100</div>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={{ margin: '0 0 4px 0', color: 'var(--text-main)', fontSize: '1.1rem' }}>{analysis.name}</h3>
                                        <div style={{ display: 'inline-block', padding: '3px 10px', background: 'rgba(88,101,242,0.2)', borderRadius: '20px', color: '#a5b4fc', fontSize: '0.8rem', marginBottom: '8px' }}>{analysis.experience_level}</div>
                                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>{analysis.summary}</p>
                                    </div>
                                </div>

                                {/* Skills Grid */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    {/* Skills Found */}
                                    <div style={{ background: 'rgba(35,165,90,0.08)', border: '1px solid rgba(35,165,90,0.2)', borderRadius: '10px', padding: '16px' }}>
                                        <h4 style={{ margin: '0 0 12px 0', color: '#23a55a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            ✅ Skills Found <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.8rem' }}>({analysis.skills_found?.length || 0})</span>
                                        </h4>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {(analysis.skills_found || []).map((s, i) => (
                                                <span key={i} style={{ padding: '3px 10px', background: 'rgba(35,165,90,0.15)', border: '1px solid rgba(35,165,90,0.3)', borderRadius: '20px', color: '#57f287', fontSize: '0.78rem' }}>{s}</span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Skill Gaps */}
                                    <div style={{ background: 'rgba(237,66,69,0.08)', border: '1px solid rgba(237,66,69,0.2)', borderRadius: '10px', padding: '16px' }}>
                                        <h4 style={{ margin: '0 0 12px 0', color: '#ed4245', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            ⚠️ Skill Gaps <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.8rem' }}>({analysis.skill_gaps?.length || 0})</span>
                                        </h4>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {(analysis.skill_gaps || []).map((s, i) => (
                                                <span key={i} style={{ padding: '3px 10px', background: 'rgba(237,66,69,0.12)', border: '1px solid rgba(237,66,69,0.3)', borderRadius: '20px', color: '#fa7070', fontSize: '0.78rem' }}>{s}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Suggestions */}
                                {analysis.suggestions && analysis.suggestions.length > 0 && (
                                    <div style={{ background: 'rgba(88,101,242,0.06)', border: '1px solid rgba(88,101,242,0.2)', borderRadius: '10px', padding: '16px' }}>
                                        <h4 style={{ margin: '0 0 12px 0', color: '#a5b4fc' }}>💡 Suggestions</h4>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            {analysis.suggestions.map((s, i) => (
                                                <div key={i} style={{ padding: '12px', background: 'rgba(88,101,242,0.08)', borderRadius: '8px', borderLeft: '3px solid #5865F2' }}>
                                                    <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem', marginBottom: '4px' }}>{s.title}</div>
                                                    <div style={{ color: 'var(--text-muted)', fontSize: '0.83rem', lineHeight: '1.4' }}>{s.description}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Interview Prep Section */}
                                <div style={{ marginTop: '10px' }}>
                                    {!interviewPrep ? (
                                        <button 
                                            onClick={handleGeneratePrep}
                                            disabled={isPrepping || !analysis}
                                            style={{ width: '100%', padding: '14px', background: analysis ? 'rgba(88,101,242,0.1)' : 'rgba(255,255,255,0.05)', border: '1px dashed rgba(88,101,242,0.4)', borderRadius: '12px', color: analysis ? '#a5b4fc' : 'var(--text-muted)', cursor: analysis ? 'pointer' : 'not-allowed', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '1rem' }}
                                        >
                                            {isPrepping ? '⚡ Generating Prep...' : '🎯 Generate Tailored Interview Questions'}
                                        </button>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <h3 style={{ margin: 0, color: '#fff' }}>🎯 Interview Prep Guide</h3>
                                                <button onClick={() => setInterviewPrep(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem' }}>Clear</button>
                                            </div>

                                            {/* Technical Questions */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                <h4 style={{ margin: '0 0 16px 0', color: '#5865F2', display: 'flex', alignItems: 'center', gap: '8px' }}>💻 Technical Focus</h4>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    {interviewPrep.technical.map((q, i) => (
                                                        <div key={i} style={{ borderBottom: i === interviewPrep.technical.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                                                            <div style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 500, marginBottom: '6px' }}>Q{i+1}: {q.question}</div>
                                                            <details style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                                <summary style={{ cursor: 'pointer', color: '#c084fc', marginBottom: '4px' }}>Expert Guidance</summary>
                                                                <div style={{ padding: '8px', background: 'rgba(168, 85, 247, 0.05)', borderRadius: '4px', fontStyle: 'italic' }}>{q.hidden_guidance}</div>
                                                            </details>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Behavioral Questions */}
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                <h4 style={{ margin: '0 0 16px 0', color: '#a855f7', display: 'flex', alignItems: 'center', gap: '8px' }}>🤝 Behavioral / Culture Fit</h4>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    {interviewPrep.behavioral.map((q, i) => (
                                                        <div key={i} style={{ borderBottom: i === interviewPrep.behavioral.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                                                            <div style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 500, marginBottom: '6px' }}>Q{i+1}: {q.question}</div>
                                                            <details style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                                <summary style={{ cursor: 'pointer', color: '#c084fc', marginBottom: '4px' }}>STAR Strategy</summary>
                                                                <div style={{ padding: '8px', background: 'rgba(168, 85, 247, 0.05)', borderRadius: '4px', fontStyle: 'italic' }}>{q.hidden_guidance}</div>
                                                            </details>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default ResumeAnalyzer;

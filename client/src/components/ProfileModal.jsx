import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const ProfileModal = ({ user, onClose }) => {
    const [bio, setBio] = useState('');
    const [experience, setExperience] = useState('Beginner');
    const [github, setGithub] = useState('');
    const [linkedin, setLinkedin] = useState('');
    const [skillsInput, setSkillsInput] = useState('');
    const [skills, setSkills] = useState([]);
    const [avatarUrl, setAvatarUrl] = useState('');
    const [isDragging, setIsDragging] = useState(false);

    const [loading, setLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    // Load initial data by searching directory for exact email match
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch(`${API_URL}/members/search?query=${encodeURIComponent(user.email)}`);
                const data = await res.json();
                if (data.members && data.members.length > 0) {
                    const emp = data.members[0];
                    setBio(emp.bio || '');
                    setExperience(emp.experience_level || 'Beginner');
                    setGithub(emp.github_link || '');
                    setLinkedin(emp.linkedin_link || '');
                    setAvatarUrl(emp.avatar_url || '');
                    if (emp.skills_tags) {
                        try {
                            const parsedSkills = JSON.parse(emp.skills_tags);
                            setSkills(parsedSkills);
                            setSkillsInput(parsedSkills.join(', '));
                        } catch (e) {
                            console.error("Failed to parse skills", e);
                        }
                    }
                }
            } catch (err) {
                console.error("Error loading profile", err);
            }
        };
        fetchProfile();
    }, [user.email]);

    const handleFile = (file) => {
        if (!file || !file.type.startsWith('image/')) {
            setErrorMsg('Please upload a valid image file.');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setErrorMsg('File too large. Max 2MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => setAvatarUrl(e.target.result);
        reader.readAsDataURL(file);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');
        setSuccessMsg('');

        // Parse comma separated skills
        const parsedSkills = skillsInput.split(',').map(s => s.trim()).filter(s => s !== '');

        try {
            const res = await fetch(`${API_URL}/members/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}` // Assuming user object has token now. We will map this in App.jsx
                },
                body: JSON.stringify({
                    bio,
                    skills_tags: parsedSkills,
                    experience_level: experience,
                    github_link: github,
                    linkedin_link: linkedin,
                    avatar_url: avatarUrl
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            setSuccessMsg('Profile updated successfully!');
            setTimeout(() => onClose(), 1500);
        } catch (err) {
            setErrorMsg(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-modal chat-modal" style={{ zIndex: 2000 }}>
            <div className="chat-backdrop" style={{ zIndex: 2001 }} onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '600px', width: '95%', zIndex: 2002, background: '#1e1f22', padding: '30px', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
                <form className="auth-form active" onSubmit={handleSave} style={{ gap: '20px' }}>
                    <h2 style={{ margin: 0, color: '#fff', textAlign: 'center' }}>My Profile</h2>
                    
                    {/* Avatar Section */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                        <div 
                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFile(e.dataTransfer.files[0]); }}
                            onClick={() => document.getElementById('avatar-input').click()}
                            style={{ 
                                width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', 
                                border: `2px dashed ${isDragging ? 'var(--primary-blue)' : 'rgba(255,255,255,0.1)'}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                                position: 'relative', overflow: 'hidden', transition: 'all 0.3s'
                            }}
                        >
                            {avatarUrl ? (
                                <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                    <div style={{ fontSize: '1.5rem' }}>📸</div>
                                    <div style={{ fontSize: '0.7rem' }}>Upload Photo</div>
                                </div>
                            )}
                            <input id="avatar-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Drag and drop or click to upload</p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div className="input-group">
                            <label>Bio</label>
                            <textarea
                                value={bio}
                                onChange={e => setBio(e.target.value)}
                                rows="3"
                                placeholder="Tell us about your background..."
                                style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontFamily: 'inherit', resize: 'vertical' }}
                            ></textarea>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div className="input-group">
                                <label>Experience Level</label>
                                <select value={experience} onChange={e => setExperience(e.target.value)}>
                                    <option value="Beginner">Beginner</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Advanced">Advanced</option>
                                    <option value="Expert">Expert</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label>Skills (comma separated)</label>
                                <input
                                    type="text"
                                    value={skillsInput}
                                    onChange={e => setSkillsInput(e.target.value)}
                                    placeholder="e.g. React, Python"
                                />
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div className="input-group">
                            <label>GitHub Link</label>
                            <input type="url" value={github} onChange={e => setGithub(e.target.value)} placeholder="https://github.com/..." />
                        </div>
                        <div className="input-group">
                            <label>LinkedIn Link</label>
                            <input type="url" value={linkedin} onChange={e => setLinkedin(e.target.value)} placeholder="https://linkedin.com/..." />
                        </div>
                    </div>

                    {errorMsg && <p style={{ color: '#ed4245', margin: 0, textAlign: 'center', fontSize: '0.85rem' }}>⚠️ {errorMsg}</p>}
                    {successMsg && <p style={{ color: '#23a55a', margin: 0, textAlign: 'center', fontSize: '0.85rem' }}>✅ {successMsg}</p>}

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '10px' }}>
                        <button type="button" className="cta-button" onClick={onClose} style={{ flex: 1, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', boxShadow: 'none' }}>Cancel</button>
                        <button type="submit" className="cta-button" style={{ flex: 2, background: 'linear-gradient(135deg, #5865F2, #a855f7)' }} disabled={loading}>
                            {loading ? 'Saving Changes...' : 'Save Profile'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProfileModal;

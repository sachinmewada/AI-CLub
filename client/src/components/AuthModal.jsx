import React, { useState } from 'react';

const API_URL = '/api';

const AuthModal = ({ onClose, onSuccess, defaultTab = 'login' }) => {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    // Form states
    const [empId, setEmpId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            onSuccess(data.user, data.token);
        } catch (err) {
            setErrorMsg(err.message);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            // Sending name as well, though the API currently just expects email/password
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, name, empId })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            onSuccess(data.user, data.token);
        } catch (err) {
            setErrorMsg(err.message);
        }
    };

    const handleForgot = (e) => {
        e.preventDefault();
        // Simulate forgot password flow
        setSuccessMsg('Reset link sent! Redirecting...');
        setErrorMsg('');
        setTimeout(() => {
            setSuccessMsg('');
            setActiveTab('reset');
        }, 2000);
    };

    return (
        <div className="auth-modal">
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card">

                {/* Only show tabs if we are not in forgot/reset flow */}
                {['login', 'register'].includes(activeTab) && (
                    <div className="auth-tabs">
                        <button
                            className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
                            onClick={() => { setActiveTab('login'); setErrorMsg(''); setSuccessMsg(''); }}
                        >
                            Login
                        </button>
                        <button
                            className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
                            onClick={() => { setActiveTab('register'); setErrorMsg(''); setSuccessMsg(''); }}
                        >
                            Register
                        </button>
                    </div>
                )}

                {/* --- LOGIN FORM --- */}
                {activeTab === 'login' && (
                    <form className="auth-form active" onSubmit={handleLogin}>
                        <h3>Welcome Back!</h3>
                        <div className="input-group">
                            <label>Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Enter your email" autoComplete="off" />
                        </div>
                        <div className="input-group">
                            <label>Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter password" autoComplete="new-password" />
                        </div>

                        {errorMsg && <p className="auth-error-message" style={{ color: '#f23f42', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{errorMsg}</p>}
                        {successMsg && <p className="auth-error-message" style={{ color: '#23a559', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{successMsg}</p>}

                        <button type="submit" className="cta-button form-submit">Login & Connect</button>
                        <div style={{ marginTop: '12px', textAlign: 'center' }}>
                            <button type="button" onClick={() => setActiveTab('forgot')} style={{ background: 'none', border: 'none', color: '#00a8ff', fontSize: '0.85rem', cursor: 'pointer' }}>
                                Forgot Password?
                            </button>
                        </div>
                    </form>
                )}

                {/* --- REGISTER FORM --- */}
                {activeTab === 'register' && (
                    <form className="auth-form active" onSubmit={handleRegister}>
                        <h3>Create an Account</h3>
                        <div className="input-group">
                            <label>Emp ID</label>
                            <input type="text" value={empId} onChange={e => setEmpId(e.target.value)} required placeholder="e.g. EMP-526" />
                        </div>
                        <div className="input-group">
                            <label>Name</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Your full name" />
                        </div>
                        <div className="input-group">
                            <label>Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Enter your email" />
                        </div>
                        <div className="input-group">
                            <label>Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Create password" />
                        </div>

                        {errorMsg && <p className="auth-error-message" style={{ color: '#f23f42', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{errorMsg}</p>}

                        <button type="submit" className="cta-button form-submit">Register & Connect</button>
                    </form>
                )}

                {/* --- FORGOT PASSWORD FORM --- */}
                {activeTab === 'forgot' && (
                    <form className="auth-form active" onSubmit={handleForgot}>
                        <h3>Reset Password</h3>
                        <p style={{ color: '#b5bac1', fontSize: '0.85rem', marginBottom: '20px', textAlign: 'center' }}>
                            Enter your email to receive a mock reset link.
                        </p>
                        <div className="input-group">
                            <label>Email</label>
                            <input type="email" required placeholder="Enter your registered email" autoComplete="off" />
                        </div>

                        {successMsg && <p className="auth-error-message" style={{ color: '#23a559', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{successMsg}</p>}

                        <button type="submit" className="cta-button form-submit">Send Reset Link</button>
                        <div style={{ marginTop: '12px', textAlign: 'center' }}>
                            <button type="button" onClick={() => setActiveTab('login')} style={{ background: 'none', border: 'none', color: '#b5bac1', fontSize: '0.85rem', cursor: 'pointer' }}>
                                &larr; Back to Login
                            </button>
                        </div>
                    </form>
                )}

                {/* --- RESET PASSWORD FORM --- */}
                {activeTab === 'reset' && (
                    <form className="auth-form active" onSubmit={(e) => {
                        e.preventDefault();
                        if (password !== confirmPassword) {
                            setErrorMsg("Passwords do not match!");
                            return;
                        }
                        setSuccessMsg("Password updated! Please login.");
                        setErrorMsg('');
                        setTimeout(() => { setActiveTab('login'); setSuccessMsg(''); setPassword(''); }, 1500);
                    }}>
                        <h3>Create New Password</h3>
                        <div className="input-group">
                            <label>New Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter new password" />
                        </div>
                        <div className="input-group">
                            <label>Confirm Password</label>
                            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required placeholder="Confirm new password" />
                        </div>

                        {errorMsg && <p className="auth-error-message" style={{ color: '#f23f42', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{errorMsg}</p>}
                        {successMsg && <p className="auth-error-message" style={{ color: '#23a559', margin: '10px 0', textAlign: 'center', fontSize: '0.9rem' }}>{successMsg}</p>}

                        <button type="submit" className="cta-button form-submit" style={{ backgroundColor: '#23a559' }}>Reset & Login</button>
                    </form>
                )}

            </div>
        </div>
    );
};

export default AuthModal;

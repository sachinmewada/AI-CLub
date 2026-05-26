import React, { useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';

const LandingPage = ({ onOpenAuth, onOpenProfile, openTeamDetails, user, onLogout, onOpenChat }) => {
    const { theme, toggleTheme } = useTheme();
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

        return () => observer.disconnect();
    }, []);
    const teams = [
        { name: 'Customer Engagement', icon: '🏛️', desc: 'Enterprise service AI' },
        { name: 'Business Solutions', icon: '🛒', desc: 'E-commerce bots' },
        { name: 'Higher Education', icon: '🎓', desc: 'Admission AI' },
        { name: 'Management Services', icon: '🏫', desc: 'System portals' },
        { name: 'Customer Support', icon: '🎧', desc: 'Smart chatbots' },
        { name: 'Self-Service Solutions', icon: '📱', desc: 'Interface optimizers' },
        { name: 'Skill & Development', icon: '📈', desc: 'Course recommenders' },
        { name: 'CoE (Center of Excellence)', icon: '💡', desc: 'Cross-team innovation' }
    ];

    return (
        <>
            <header className="header">
                <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src="/logo.png" alt="Enterprise Logo" style={{ height: '38px', width: '38px', objectFit: 'contain', borderRadius: '50%' }} />
                    <span className="accent">AI Hub</span>
                </div>

                {/* Right side of navbar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* Theme toggle */}
                    <button className="theme-toggle" onClick={toggleTheme}>
                        {theme === 'dark' ? (
                            <svg className="sun-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="5"></circle>
                                <line x1="12" y1="1" x2="12" y2="3"></line>
                                <line x1="12" y1="21" x2="12" y2="23"></line>
                                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                                <line x1="1" y1="12" x2="3" y2="12"></line>
                                <line x1="21" y1="12" x2="23" y2="12"></line>
                                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                            </svg>
                        ) : (
                            <svg className="moon-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                            </svg>
                        )}
                    </button>

                    {user ? (
                        /* Logged-in state */
                        <>
                            <button
                                onClick={onOpenProfile}
                                style={{ padding: '8px 14px', fontSize: '0.875rem', borderRadius: '8px', background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--card-border)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                                onMouseOver={e => e.target.style.borderColor = 'var(--primary-blue)'}
                                onMouseOut={e => e.target.style.borderColor = 'var(--card-border)'}
                            >
                                Profile
                            </button>
                            <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                👋 {user.name || user.email}
                            </span>
                            <button
                                className="cta-button"
                                onClick={onOpenChat}
                                style={{ padding: '8px 18px', fontSize: '0.875rem', borderRadius: '8px' }}
                            >
                                Connect With Teams
                            </button>
                            <button
                                onClick={onLogout}
                                style={{ padding: '8px 14px', fontSize: '0.875rem', borderRadius: '8px', background: 'rgba(237,66,69,0.15)', color: '#ed4245', border: '1px solid rgba(237,66,69,0.3)', cursor: 'pointer', fontWeight: 600 }}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        /* Guest state */
                        <>
                            <button
                                onClick={() => onOpenAuth('login')}
                                style={{ padding: '8px 18px', fontSize: '0.875rem', borderRadius: '8px', background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--card-border)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                                onMouseOver={e => e.target.style.borderColor = 'var(--primary-blue)'}
                                onMouseOut={e => e.target.style.borderColor = 'var(--card-border)'}
                            >
                                Login
                            </button>
                            <button
                                className="cta-button"
                                onClick={() => onOpenAuth('register')}
                                style={{ padding: '8px 18px', fontSize: '0.875rem', borderRadius: '8px' }}
                            >
                                Register
                            </button>
                        </>
                    )}
                </div>
            </header>

            <main>
                <section className="hero" id="hero">
                    <div className="hero-bg-animated"></div>
                    <div className="hero-content fade-in">
                        <div className="badge">Innovation Hub</div>
                        <h1>Enterprise AI Hub 🚀<br /><span className="gradient-text">Vibe Code Innovation</span></h1>
                        <p className="subtitle">Join 8 specialized teams building AI prototypes to transform Customer Service, Operations, and internal workflows.</p>
                        {user ? (
                            <button className="cta-button" onClick={onOpenChat}>Connect With Teams</button>
                        ) : (
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button className="cta-button" onClick={() => onOpenAuth('register')}>Join Now — Register Free</button>
                                <button
                                    onClick={() => onOpenAuth('login')}
                                    style={{ padding: '1rem 2rem', borderRadius: '12px', border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-main)', fontSize: '1.125rem', fontWeight: 600, cursor: 'pointer' }}
                                >Login</button>
                            </div>
                        )}
                    </div>
                </section>

                <section className="teams-section" id="teams">
                    <div className="container section-header fade-in">
                        <h2>Our <span className="gradient-text">8 Prototyping Teams</span></h2>
                        <p>Collaborate, build, and deploy AI solutions with real-world impact.</p>
                    </div>
                    <div className="container grid-container">
                        {teams.map((t, idx) => (
                            <div
                                key={t.name}
                                className={`glass-card team-card fade-in delay-${idx % 8} interactive-team-card`}
                                onClick={() => openTeamDetails(t.name)}
                                style={{ position: 'relative', cursor: user ? 'pointer' : 'pointer' }}
                                title={user ? t.name : '🔒 Login to view team members'}
                            >
                                {!user && (
                                    <div style={{ position: 'absolute', top: '12px', right: '12px', fontSize: '1rem', opacity: 0.5 }}>🔒</div>
                                )}
                                <div className="card-icon">{t.icon}</div>
                                <h3>{t.name}</h3>
                                <p>{t.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="events-section bg-alternate" id="events">
                    <div className="container section-header fade-in">
                        <h2>Upcoming <span className="gradient-text">Events</span></h2>
                        <p>Key dates for our prototype sprints and hackathons.</p>
                    </div>
                    <div className="container">
                        <div className="timeline fade-in">
                            <div className="timeline-item">
                                <div className="timeline-date">Feb 28</div>
                                <div className="timeline-content glass-card">
                                <h4>Kickoff + Antigravity Workshop</h4>
                                    <p>Get started with the Enterprise AI Hub and learn powerful AI development workflows.</p>
                                </div>
                            </div>
                            <div className="timeline-item">
                                <div className="timeline-date">Mar 7</div>
                                <div className="timeline-content glass-card">
                                    <h4>Team prototype sprints start</h4>
                                    <p>Teams begin building initial AI prototypes in their respective domains.</p>
                                </div>
                            </div>
                            <div className="timeline-item">
                                <div className="timeline-date">Mar 14</div>
                                <div className="timeline-content glass-card">
                                    <h4>CoE Cross-team Hackathon</h4>
                                    <p>A fast-paced collaborative event to share findings and code across teams.</p>
                                </div>
                            </div>
                            <div className="timeline-item">
                                <div className="timeline-date">Mar 21</div>
                                <div className="timeline-content glass-card">
                                    <h4>Leadership Demo Day</h4>
                                    <p>Present functional prototypes to leadership for feedback and deployment.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="impact-section" id="citizen-impact">
                    <div className="container section-header fade-in">
                        <h2>Impact on <span className="gradient-text">End Users</span></h2>
                        <p>How our AI prototypes translate to better service delivery.</p>
                    </div>
                    <div className="container grid-container">
                        <div className="glass-card impact-card fade-in">
                            <h4>🌍 Multilingual Access</h4>
                            <p>Breaking language barriers so users can interact with services in their native dialects using voice and text.</p>
                        </div>
                        <div className="glass-card impact-card fade-in delay-1">
                            <h4>⚡ Faster Issue Resolution</h4>
                            <p>Smart ticketing and AI triage reduce wait times for crucial documents like smart cards and certificates.</p>
                        </div>
                        <div className="glass-card impact-card fade-in delay-2">
                            <h4>🧑‍🏫 Empowering Students</h4>
                            <p>AI-driven course recommenders and streamlined university exam portals for seamless higher education access.</p>
                        </div>
                        <div className="glass-card impact-card fade-in delay-3">
                            <h4>🤖 Self-Service</h4>
                            <p>Upgrading touch UI optimizers on physical systems to ensure smooth operation even in low-bandwidth areas.</p>
                        </div>
                    </div>
                </section>

                <section className="value-section bg-alternate" id="team-value">
                    <div className="container section-header fade-in">
                        <h2>Value for the <span className="gradient-text">Enterprise Team</span></h2>
                        <p>Why you should spend your Fridays coding with us.</p>
                    </div>
                    <div className="container value-content grid-container">
                        <div className="glass-card value-card fade-in">
                            <div className="card-icon">🚀</div>
                            <h4>Learn "Vibe Coding"</h4>
                            <p>Master AI coding assistants like Antigravity, Cursor, and Copilot. Learn to prototype 10x faster than traditional coding.</p>
                        </div>
                        <div className="glass-card value-card fade-in delay-1">
                            <div className="card-icon">🧠</div>
                            <h4>Future-Proof Skills</h4>
                            <p>Gain hands-on experience with LLMs, prompt engineering, and agentic workflows that are shaping the future of tech.</p>
                        </div>
                        <div className="glass-card value-card fade-in delay-2">
                            <div className="card-icon">🤝</div>
                            <h4>Cross-Pollination</h4>
                            <p>Collaborate outside your usual silos. The CoE team ensures breakthroughs in one domain benefit all others.</p>
                        </div>
                    </div>
                </section>

                <section className="faq-section" id="faq">
                    <div className="container section-header fade-in">
                        <h2>Frequently Asked <span className="gradient-text">Questions</span></h2>
                        <p>Everything you need to know about joining and contributing.</p>
                    </div>
                    <div className="container faq-container fade-in">
                        <details className="faq-item glass-card">
                            <summary>Do I need to be a senior developer to join?</summary>
                            <div className="faq-answer">
                                <p>Not at all! We encourage "Vibe Coding"—using AI tools to write code. Bring your domain expertise; the AI will assist with the syntax.</p>
                            </div>
                        </details>
                        <details className="faq-item glass-card delay-1">
                            <summary>How much time commitment is required?</summary>
                            <div className="faq-answer">
                                <p>We meet regularly on Fridays at 4PM IST for sync-ups and demos. The rest is asynchronous based on your team's bandwidth.</p>
                            </div>
                        </details>
                        <details className="faq-item glass-card delay-2">
                            <summary>Will these prototypes go live?</summary>
                            <div className="faq-answer">
                                <p>Yes. The goal of the Leadership Demo Day is to get approval to integrate successful prototypes into production Enterprise systems.</p>
                            </div>
                        </details>
                        <details className="faq-item glass-card delay-3">
                            <summary>Can external users directly join the hub?</summary>
                            <div className="faq-answer">
                                <p>Currently, the Enterprise AI Hub is meant for internal teams and select partners building the infrastructure, but the end products directly serve our users.</p>
                            </div>
                        </details>
                    </div>
                </section>

                <section className="join-section bg-alternate" id="join">
                    <div className="container fade-in">
                        <div className="glass-card form-container">
                            <div className="form-header">
                                <h2>Ready to Build?</h2>
                                <p>Join a team and start prototyping today.</p>
                            </div>

                            <form id="join-form" onSubmit={(e) => { e.preventDefault(); onOpenAuth(); }}>
                                <div className="input-group">
                                    <label>Name</label>
                                    <input type="text" required placeholder="Your Name" />
                                </div>
                                <div className="input-group">
                                    <label>Email</label>
                                    <input type="email" required placeholder="your.email@example.com" />
                                </div>
                                <div className="input-group">
                                    <label>Select Team</label>
                                    <select required defaultValue="">
                                        <option value="" disabled>Choose your domain...</option>
                                        <option value="G2C">G2C - Citizen service AI</option>
                                        <option value="B2C">B2C - E-commerce bots</option>
                                        <option value="HigherEd">Higher Education - Admission AI</option>
                                        <option value="University">University Services - Exam portals</option>
                                        <option value="CustomerService">Customer Service - Smart chatbots</option>
                                        <option value="Kiosk">Kiosk Operations - Touch UI optimizers</option>
                                        <option value="Skills">Skill & Development - Course recommenders</option>
                                        <option value="CoE">CoE (Center of Excellence)</option>
                                    </select>
                                </div>
                                <div className="checkbox-group">
                                    <input type="checkbox" id="vibe-check" required />
                                    <label htmlFor="vibe-check">I'm ready to vibe code! 🚀</label>
                                </div>
                                <button type="submit" className="cta-button form-submit">Submit Application</button>
                            </form>
                        </div>
                    </div>
                </section>
            </main >

            <footer className="footer">
                <div className="container footer-content">
                    <div className="footer-links">
                        <button className="footer-link" onClick={onOpenAuth} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit' }}>
                            Open Connect Teams
                        </button>
                    </div>
                    <div className="footer-info-group">
                        <div className="footer-credit">Club Founder: Sachin Mewada</div>
                    </div>
                </div>
            </footer>
        </>
    );
};

export default LandingPage;

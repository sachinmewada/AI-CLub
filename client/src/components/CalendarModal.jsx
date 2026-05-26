import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const CalendarModal = ({ user, onClose }) => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);

    // Form states
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [location, setLocation] = useState('');

    // Countdown state trigger
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const getCountdown = (dateString, timeString) => {
        const eventDate = new Date(`${dateString}T${timeString}`);
        const diff = eventDate - currentTime;

        if (diff < 0) return 'Event Started / Passed';

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);

        if (days > 0) return `Starts in ${days}d ${hours}h`;
        if (hours > 0) return `Starts in ${hours}h ${minutes}m`;
        return `Starts in ${minutes}m`;
    };

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/events`);
            const data = await res.json();
            if (data.events) setEvents(data.events);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    const [selectedEvent, setSelectedEvent] = useState(null);

    const handleCreateEvent = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            await fetch(`${API_URL}/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title, description, date, time, location,
                    created_by: user?.name || user?.email.split('@')[0]
                })
            });
            setIsCreating(false);
            // reset form
            setTitle(''); setDescription(''); setDate(''); setTime(''); setLocation('');
            fetchEvents();
        } catch (err) {
            console.error(err);
        }
    };

    const [rsvped, setRsvped] = useState(false);

    if (selectedEvent) {
        return (
            <div className="auth-modal" style={{ zIndex: 2000 }}>
                <div className="chat-backdrop" onClick={onClose}></div>
                <div className="auth-card" style={{ maxWidth: '700px', width: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <button onClick={() => { setSelectedEvent(null); setRsvped(false); }} style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', cursor: 'pointer', fontWeight: 600, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ← Back to Calendar
                        </button>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>

                    <div style={{ overflowY: 'auto', paddingRight: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                            <div>
                                <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.8rem', marginBottom: '0.5rem' }}>{selectedEvent.title}</h2>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <span style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 600, background: 'rgba(245, 158, 11, 0.1)', padding: '0.3rem 0.6rem', borderRadius: '6px' }}>
                                        ⏳ {getCountdown(selectedEvent.date, selectedEvent.time)}
                                    </span>
                                    {rsvped && (
                                        <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', padding: '0.3rem 0.6rem', borderRadius: '6px' }}>
                                            ✓ RSVP Confirmed
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', flexWrap: 'wrap', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--input-border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', flex: '1 1 200px' }}>
                                <span style={{ fontSize: '1.5rem' }}>📅</span>
                                <div>
                                    <p style={{ margin: 0, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date & Time</p>
                                    <p style={{ margin: 0, color: 'var(--text-main)', fontWeight: 500 }}>{new Date(selectedEvent.date).toLocaleDateString()} at {selectedEvent.time}</p>
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', flex: '1 1 200px' }}>
                                <span style={{ fontSize: '1.5rem' }}>📍</span>
                                <div>
                                    <p style={{ margin: 0, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Location</p>
                                    <p style={{ margin: 0, color: 'var(--text-main)', fontWeight: 500 }}>{selectedEvent.location}</p>
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', flex: '1 1 200px' }}>
                                <span style={{ fontSize: '1.5rem' }}>👤</span>
                                <div>
                                    <p style={{ margin: 0, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Organized By</p>
                                    <p style={{ margin: 0, color: 'var(--text-main)', fontWeight: 500 }}>{selectedEvent.created_by}</p>
                                </div>
                            </div>
                        </div>

                        <div style={{ padding: '0.5rem 0' }}>
                            <h4 style={{ margin: '0 0 0.8rem 0', color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px' }}>Event Description</h4>
                            <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.7, fontSize: '1.1rem', whiteSpace: 'pre-wrap' }}>
                                {selectedEvent.description || "Join us for this exciting event centered around AI and innovation at Enterprise. We will be discussing key trends, hands-on implementation details, and collaborative opportunities within the club."}
                            </p>
                        </div>

                        <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem', borderTop: '1px solid var(--input-border)', paddingTop: '1.5rem' }}>
                            {!rsvped ? (
                                <button className="auth-btn" onClick={() => setRsvped(true)} style={{ flex: 2 }}>RSVP / Join Event</button>
                            ) : (
                                <button className="auth-btn" disabled style={{ flex: 2, background: 'var(--text-muted)', cursor: 'default', opacity: 0.7 }}>Already RSVP'd</button>
                            )}
                            <button onClick={() => setSelectedEvent(null)} style={{ flex: 1, background: 'transparent', border: '1px solid var(--input-border)', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Back</button>
                        </div>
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
                    <h2 style={{ margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        📅 AI Community Calendar
                    </h2>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <button className="cta-button" onClick={() => setIsCreating(!isCreating)} style={{ padding: '10px 20px' }}>
                                {isCreating ? 'Cancel' : '+ Add New Event'}
                            </button>
                        )}
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '2.5rem', cursor: 'pointer', color: 'var(--text-muted)', lineHeight: 1 }}>&times;</button>
                    </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    {isCreating ? (
                        <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="form-group">
                                <label>Event Title</label>
                                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Weekly Hackathon" />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea rows="3" value={description} onChange={e => setDescription(e.target.value)} placeholder="Details about the event..." style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontFamily: 'inherit' }}></textarea>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label>Date</label>
                                    <input type="date" required value={date} onChange={e => setDate(e.target.value)} />
                                </div>
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label>Time</label>
                                    <input type="time" required value={time} onChange={e => setTime(e.target.value)} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Location</label>
                                <input type="text" required value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Bhopal Office or Zoom Link" />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="auth-btn" style={{ flex: 1 }}>Publish Event</button>
                                <button type="button" onClick={() => setIsCreating(false)} style={{ flex: 1, background: 'transparent', border: '1px solid var(--input-border)', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {loading ? (
                                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading events...</p>
                            ) : events.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed var(--input-border)' }}>
                                    <p>No upcoming events.</p>
                                </div>
                            ) : (
                                events.map(ev => (
                                    <div key={ev.id} onClick={() => setSelectedEvent(ev)} className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--primary-blue)', cursor: 'pointer', transition: 'transform 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateX(5px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <h3 style={{ margin: '0 0 0.5rem 0' }}>{ev.title}</h3>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                                <span style={{ fontSize: '0.85rem', color: 'var(--primary-blue)', fontWeight: 600, background: 'rgba(59, 130, 246, 0.1)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
                                                    {new Date(ev.date).toLocaleDateString()} at {ev.time}
                                                </span>
                                                <span style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 600, background: 'rgba(245, 158, 11, 0.1)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
                                                    ⏳ {getCountdown(ev.date, ev.time)}
                                                </span>
                                            </div>
                                        </div>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem', marginTop: '0.5rem' }}>📍 {ev.location}</p>
                                        <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: 1.5, maxHeight: '3em', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ev.description}</p>
                                        <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>Organized by {ev.created_by}</span>
                                            <span style={{ color: 'var(--primary-blue)', fontWeight: 600 }}>View Details →</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CalendarModal;

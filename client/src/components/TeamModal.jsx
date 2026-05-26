import React, { useState, useEffect, useRef } from 'react';

const API_URL = '/api';

const TeamModal = ({ user, teamName, onClose, defaultShowAddMember = false }) => {
    const [members, setMembers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddMember, setShowAddMember] = useState(defaultShowAddMember);

    // Advanced Add Form States
    const [empId, setEmpId] = useState('');
    const [name, setName] = useState('');
    const [designation, setDesignation] = useState('');
    const [team, setTeam] = useState(teamName);
    const [emailId, setEmailId] = useState('');
    const [phone, setPhone] = useState('');

    // Edit Mode States
    const [editingMember, setEditingMember] = useState(null);
    const [editName, setEditName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editDesignation, setEditDesignation] = useState('');
    const [editPhone, setEditPhone] = useState('');

    // CSV Import States
    const csvInputRef = useRef(null);
    const [csvPreview, setCsvPreview] = useState(null); // Array of parsed rows
    const [importStatus, setImportStatus] = useState(null); // { added, skipped }

    useEffect(() => {
        fetchMembers();
        if (!team) setTeam(teamName);
    }, [teamName]);

    const fetchMembers = () => {
        fetch(`${API_URL}/teams/${encodeURIComponent(teamName)}/members`)
            .then(res => res.json())
            .then(data => setMembers(data.members))
            .catch(err => console.error(err));
    };

    const handleCSVImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        e.target.value = ''; // Reset so same file can be re-selected
        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
            if (lines.length < 2) return alert('CSV must have a header row and at least one data row.');
            const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
            const rows = lines.slice(1).map(line => {
                const values = line.split(',').map(v => v.trim());
                const obj = {};
                headers.forEach((h, i) => { obj[h] = values[i] || ''; });
                return obj;
            });
            setCsvPreview(rows);
            setImportStatus(null);
        };
        reader.readAsText(file);
    };

    const handleBulkImport = async () => {
        if (!csvPreview || csvPreview.length === 0) return;
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams/${encodeURIComponent(teamName)}/members/bulk`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ members: csvPreview })
            });

            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (err) {
                data = { error: text || 'Unknown error occurred' };
            }

            if (res.ok) {
                setImportStatus(data.results);
                fetchMembers();
            } else {
                alert(data.error || 'Bulk import failed');
            }
        } catch (err) {
            console.error(err);
            alert('Import request failed: ' + (err.message || 'Unknown error'));
        }
    };

    const handleAddMember = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams/${encodeURIComponent(teamName)}/members`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ employee_id: empId, name, designation, team, email: emailId, phone })
            });

            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (err) {
                data = { error: text || 'Unknown error occurred' };
            }

            if (res.ok) {
                setShowAddMember(false);
                setEmpId('');
                setName('');
                setDesignation('');
                setTeam(teamName);
                setEmailId('');
                setPhone('');
                fetchMembers(); // Re-fetch list
            } else {
                alert(data.error || 'Failed to add member');
            }
        } catch (err) {
            console.error(err);
            alert('Request failed. Check if server is running.');
        }
    };

    const handleDeleteMember = async (memberId) => {
        if (!window.confirm('Are you sure you want to remove this member from the team?')) return;
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams/${encodeURIComponent(teamName)}/members/${memberId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (res.ok) {
                fetchMembers();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to delete member');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleStartEdit = (m) => {
        setEditingMember(m);
        setEditName(m.name);
        setEditEmail(m.email);
        setEditDesignation(m.designation || '');
        setEditPhone(m.phone || '');
    };

    const handleUpdateMember = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams/${encodeURIComponent(teamName)}/members/${editingMember.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: editName, email: editEmail, designation: editDesignation, phone: editPhone })
            });
            if (res.ok) {
                setEditingMember(null);
                fetchMembers();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to update member');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const filteredMembers = members.filter(m =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.emp_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="auth-modal">
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '800px', width: '95%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px', marginBottom: '20px' }}>
                    <h3 style={{ margin: 0 }}>{teamName}</h3>
                    <button className="close-chat-btn" onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h4 style={{ color: '#f2f3f5', fontWeight: 500, margin: 0 }}>Team Members</h4>
                    <div style={{ flex: 1, maxWidth: '250px', margin: '0 16px' }}>
                        <input
                            type="text"
                            placeholder="Search members..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '6px 12px', borderRadius: '4px', fontSize: '0.85rem' }}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <>
                                {/* Hidden file input */}
                                <input
                                    ref={csvInputRef}
                                    type="file"
                                    accept=".csv"
                                    style={{ display: 'none' }}
                                    onChange={handleCSVImport}
                                />
                                <button
                                    className="cta-button"
                                    onClick={() => csvInputRef.current?.click()}
                                    style={{ padding: '6px 12px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #23a55a, #1a7a42)' }}
                                    title="Import members from a CSV file"
                                >
                                    📥 Import CSV
                                </button>
                                <button className="cta-button" onClick={() => setShowAddMember(true)} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>+ Add Member</button>
                            </>
                        )}
                    </div>
                </div>

                <div style={{ background: '#232428', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                        <thead style={{ display: 'table', width: '100%', tableLayout: 'fixed' }}>
                            <tr style={{ background: '#1e1f22', color: '#949ba4', borderBottom: '1px solid rgba(0,0,0,0.2)' }}>
                                <th style={{ padding: '12px', fontWeight: 500 }}>Emp ID</th>
                                <th style={{ padding: '12px', fontWeight: 500 }}>Name</th>
                                <th style={{ padding: '12px', fontWeight: 500 }}>Email</th>
                                <th style={{ padding: '12px', fontWeight: 500 }}>Phone</th>
                            </tr>
                        </thead>
                        <tbody style={{ display: 'block', maxHeight: '350px', overflowY: 'auto' }}>
                            {filteredMembers.length === 0 ? (
                                <tr>
                                    <td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#949ba4', width: '100%', display: 'table-cell' }}>No members found.</td>
                                </tr>
                            ) : (
                                filteredMembers.map(m => (
                                    <tr key={m.id} style={{ display: 'table', width: '100%', tableLayout: 'fixed', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={{ padding: '12px', color: '#b5bac1' }}>{m.emp_id}</td>
                                        <td style={{ padding: '12px', color: '#f2f3f5', fontWeight: 500 }}>{m.name}</td>
                                        <td style={{ padding: '12px', color: '#b5bac1', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.email}</td>
                                        <td style={{ padding: '12px', color: '#b5bac1' }}>{m.phone}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Nested Add Member Modal */}
                {showAddMember && (
                    <div className="action-modal" style={{ zIndex: 1003 }}>
                        <div className="action-backdrop" onClick={() => setShowAddMember(false)}></div>
                        <div className="action-card">
                            <h3>Add New Member</h3>
                            <form onSubmit={handleAddMember}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Emp ID</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. EMP-1001"
                                            value={empId}
                                            onChange={e => setEmpId(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Name</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Aarav Sharma"
                                            value={name}
                                            onChange={e => setName(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Designation</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Software Engineer"
                                            value={designation}
                                            onChange={e => setDesignation(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Team</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. G2C Deliverables"
                                            value={team}
                                            onChange={e => setTeam(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Email ID</label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="e.g. aarav@company.com"
                                            value={emailId}
                                            onChange={e => setEmailId(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Phone</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. +91 9876543210"
                                            value={phone}
                                            onChange={e => setPhone(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                </div>
                                <div className="action-buttons" style={{ marginTop: '24px' }}>
                                    <button type="button" className="cancel-btn" onClick={() => setShowAddMember(false)}>Cancel</button>
                                    <button type="submit" className="cta-button">Add to Team</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Edit Member Modal */}
                {editingMember && (
                    <div className="action-modal" style={{ zIndex: 1004 }}>
                        <div className="action-backdrop" onClick={() => setEditingMember(null)}></div>
                        <div className="action-card">
                            <h3>Edit Member Details</h3>
                            <form onSubmit={handleUpdateMember}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Email</label>
                                        <input
                                            type="email"
                                            required
                                            value={editEmail}
                                            onChange={e => setEditEmail(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Designation</label>
                                        <input
                                            type="text"
                                            value={editDesignation}
                                            onChange={e => setEditDesignation(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#949ba4', marginBottom: '4px' }}>Phone</label>
                                        <input
                                            type="text"
                                            value={editPhone}
                                            onChange={e => setEditPhone(e.target.value)}
                                            style={{ width: '100%', backgroundColor: '#1e1f22', border: '1px solid rgba(0,0,0,0.3)', color: '#dbdee1', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                        />
                                    </div>
                                </div>
                                <div className="action-buttons" style={{ marginTop: '24px' }}>
                                    <button type="button" className="cancel-btn" onClick={() => setEditingMember(null)}>Cancel</button>
                                    <button type="submit" className="cta-button">Update Details</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* CSV Preview & Import Modal */}
                {csvPreview && (
                    <div className="action-modal" style={{ zIndex: 1005 }}>
                        <div className="action-backdrop" onClick={() => { setCsvPreview(null); setImportStatus(null); }}></div>
                        <div className="action-card" style={{ maxWidth: '800px', width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ margin: 0 }}>📋 CSV Import Preview</h3>
                                <button onClick={() => { setCsvPreview(null); setImportStatus(null); }} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#949ba4' }}>&times;</button>
                            </div>

                            <p style={{ color: '#949ba4', fontSize: '0.85rem', margin: '0 0 12px 0' }}>
                                Found <strong style={{ color: '#dbdee1' }}>{csvPreview.length}</strong> rows. Expected columns: <code>emp_id, name, email, phone, designation</code>. Only registered users will be added.
                            </p>

                            {importStatus && (
                                <div style={{ padding: '10px 14px', borderRadius: '6px', background: importStatus.added > 0 ? 'rgba(35,165,90,0.15)' : 'rgba(237,66,69,0.15)', border: `1px solid ${importStatus.added > 0 ? '#23a55a' : '#ed4245'}`, marginBottom: '12px', fontSize: '0.9rem' }}>
                                    ✅ <strong>{importStatus.added}</strong> added successfully.&nbsp;
                                    {importStatus.skipped.length > 0 && <span>⏭️ <strong>{importStatus.skipped.length}</strong> skipped (e.g. {importStatus.skipped[0].reason}).</span>}
                                </div>
                            )}

                            <div style={{ flex: 1, overflowY: 'auto', background: '#1e1f22', borderRadius: '6px' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                    <thead>
                                        <tr style={{ background: '#111214', color: '#949ba4', textAlign: 'left' }}>
                                            <th style={{ padding: '10px 12px' }}>#</th>
                                            <th style={{ padding: '10px 12px' }}>Emp ID</th>
                                            <th style={{ padding: '10px 12px' }}>Name</th>
                                            <th style={{ padding: '10px 12px' }}>Email</th>
                                            <th style={{ padding: '10px 12px' }}>Phone</th>
                                            <th style={{ padding: '10px 12px' }}>Designation</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {csvPreview.map((row, i) => (
                                            <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#dbdee1' }}>
                                                <td style={{ padding: '8px 12px', color: '#949ba4' }}>{i + 1}</td>
                                                <td style={{ padding: '8px 12px' }}>{row.emp_id || row.empId || '—'}</td>
                                                <td style={{ padding: '8px 12px' }}>{row.name || '—'}</td>
                                                <td style={{ padding: '8px 12px' }}>{row.email || '—'}</td>
                                                <td style={{ padding: '8px 12px' }}>{row.phone || '—'}</td>
                                                <td style={{ padding: '8px 12px' }}>{row.designation || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="action-buttons" style={{ marginTop: '20px' }}>
                                <button className="cancel-btn" onClick={() => { setCsvPreview(null); setImportStatus(null); }}>Cancel</button>
                                {!importStatus && (
                                    <button className="cta-button" onClick={handleBulkImport}>Import {csvPreview.length} Members</button>
                                )}
                                {importStatus && (
                                    <button className="cta-button" onClick={() => { setCsvPreview(null); setImportStatus(null); }}>Done</button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div >
    );
};

export default TeamModal;

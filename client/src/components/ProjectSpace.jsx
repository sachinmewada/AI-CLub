import React, { useState, useEffect } from 'react';

const API_URL = '/api';

const ProjectSpace = ({ user, onClose, teamName: rawTeamName }) => {
    // Clean team name in case it has a hash
    const teamName = rawTeamName?.replace(/^#/, '') || 'general';

    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [newProjectName, setNewProjectName] = useState('');
    const [isCreatingProject, setIsCreatingProject] = useState(false);
    const [isKickstarting, setIsKickstarting] = useState(false);
    const [taskChecklists, setTaskChecklists] = useState({}); // {taskId: [steps]}
    const [loadingBreakdown, setLoadingBreakdown] = useState(null); // taskId

    // Task creation
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [addingToColumn, setAddingToColumn] = useState(null);

    // Resources & Tabs
    const [activeTab, setActiveTab] = useState('kanban'); // 'kanban', 'resources', 'ai'
    const [resources, setResources] = useState([]);
    const [isAddingResource, setIsAddingResource] = useState(false);
    const [newResource, setNewResource] = useState({ title: '', url: '', type: 'document' });

    // AI Recommendations
    const [aiRecommendations, setAiRecommendations] = useState([]);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState('');
    const [aiLoaded, setAiLoaded] = useState(false);

    // GitHub Integration
    const [githubRepoUrl, setGithubRepoUrl] = useState('');
    const [githubCommits, setGithubCommits] = useState([]);
    const [isGithubLoading, setIsGithubLoading] = useState(false);
    const [githubError, setGithubError] = useState('');
    const [linkedRepo, setLinkedRepo] = useState('');

    const fetchGithubData = async (projectId) => {
        setIsGithubLoading(true);
        setGithubError('');
        try {
            const res = await fetch(`${API_URL}/projects/${projectId}/github`);
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setLinkedRepo(data.repo || '');
            setGithubCommits(data.commits || []);
        } catch (err) {
            setGithubError(err.message || 'Could not fetch GitHub data.');
        } finally {
            setIsGithubLoading(false);
        }
    };

    const handleLinkGithub = async (e) => {
        e.preventDefault();
        setIsGithubLoading(true);
        setGithubError('');
        try {
            const res = await fetch(`${API_URL}/projects/${selectedProject.id}/github`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ repoUrl: githubRepoUrl })
            });
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setLinkedRepo(data.repo);
            setGithubRepoUrl('');
            fetchGithubData(selectedProject.id); // Refresh commits
        } catch (err) {
            setGithubError(err.message || 'Failed to link repository.');
            setIsGithubLoading(false);
        }
    };

    const fetchAiRecommendations = async () => {
        if (projects.length === 0) { setAiError('No projects found in this team.'); return; }
        setAiLoading(true);
        setAiError('');
        try {
            const res = await fetch(`${API_URL}/ai/recommendations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_skills: user?.skills_tags || user?.department || 'General',
                    user_name: user?.name || user?.email,
                    projects: projects.map(p => ({ id: p.id, name: p.name }))
                })
            });
            const data = await res.json();
            if (data.recommendations) {
                setAiRecommendations(data.recommendations);
                setAiLoaded(true);
            } else {
                setAiError(data.error || 'Could not fetch recommendations.');
            }
        } catch {
            setAiError('Network error.');
        } finally {
            setAiLoading(false);
        }
    };

    const stages = ['todo', 'in_progress', 'review', 'done'];
    const stageTitles = {
        'todo': 'To Do',
        'in_progress': 'In Progress',
        'review': 'In Review',
        'done': 'Done'
    };

    const fetchProjects = async () => {
        try {
            const res = await fetch(`${API_URL}/teams/${teamName}/projects`);
            const data = await res.json();
            if (data.projects) {
                setProjects(data.projects);
                // Auto-select first project if none selected
                if (!selectedProject && data.projects.length > 0) {
                    setSelectedProject(data.projects[0]);
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, [teamName]);

    useEffect(() => {
        if (selectedProject) {
            fetchTasks(selectedProject.id);
            fetchResources(selectedProject.id);
            fetchGithubData(selectedProject.id);
            setActiveTab('kanban');
        }
    }, [selectedProject]);

    const fetchTasks = async (projectId) => {
        try {
            const res = await fetch(`${API_URL}/projects/${projectId}/tasks`);
            const data = await res.json();
            if (data.tasks) {
                setTasks(data.tasks);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchResources = async (projectId) => {
        try {
            const res = await fetch(`${API_URL}/projects/${projectId}/resources`);
            const data = await res.json();
            if (data.resources) {
                setResources(data.resources);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateProject = async (e) => {
        if (e) e.preventDefault();
        if (!newProjectName.trim()) return;
        
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams/${teamName}/projects`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newProjectName, description: '' })
            });

            if (!res.ok) {
                const errorData = await res.json();
                alert(`Failed to create project: ${errorData.error || 'Unknown error'}`);
                return null;
            }

            const data = await res.json();
            setNewProjectName('');
            setIsCreatingProject(false);
            await fetchProjects();
            if (data && data.id) {
                setSelectedProject(data);
                return data;
            }
        } catch (err) {
            console.error(err);
            alert(`Network error: ${err.message}`);
        }
        return null;
    };

    const handleAIKickstart = async (e) => {
        e.preventDefault();
        if (!newProjectName.trim()) return;
        setIsKickstarting(true);

        try {
            // 1. Get AI generation
            const res = await fetch(`${API_URL}/ai/kickstart-project`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ project_name: newProjectName })
            });
            const aiData = await res.json();
            if (aiData.error) throw new Error(aiData.error);

            // 2. Create the project
            const token = localStorage.getItem('auth_token');
            const projRes = await fetch(`${API_URL}/teams/${teamName}/projects`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newProjectName, description: aiData.description })
            });
            const newProj = await projRes.json();
            
            if (newProj && newProj.id) {
                // 3. Create the tasks
                for (const task of aiData.initial_tasks) {
                    await fetch(`${API_URL}/projects/${newProj.id}/tasks`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            title: task.title,
                            description: task.description,
                            status: 'todo',
                            assignee: user?.name || user?.email.split('@')[0]
                        })
                    });
                }
                
                await fetchProjects();
                setSelectedProject(newProj);
                setIsCreatingProject(false);
                setNewProjectName('');
                alert('Project kickstarted with AI! 🚀 Tasks have been added to your board.');
            }
        } catch (err) {
            alert('AI Kickstart failed: ' + err.message);
        } finally {
            setIsKickstarting(false);
        }
    };

    const handleTaskBreakdown = async (taskId, taskTitle, taskDesc) => {
        setLoadingBreakdown(taskId);
        try {
            const res = await fetch(`${API_URL}/ai/breakdown-task`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task_title: taskTitle, task_description: taskDesc })
            });
            const data = await res.json();
            if (data.checklist) {
                setTaskChecklists(prev => ({ ...prev, [taskId]: data.checklist }));
            }
        } catch (err) {
            console.error('Breakdown failed:', err);
        } finally {
            setLoadingBreakdown(null);
        }
    };

    const handleCreateTask = async (e, column) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            await fetch(`${API_URL}/projects/${selectedProject.id}/tasks`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: newTaskTitle,
                    description: '',
                    status: column,
                    assignee: user?.name || user?.email.split('@')[0]
                })
            });
            setNewTaskTitle('');
            setAddingToColumn(null);
            fetchTasks(selectedProject.id);
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddResource = async (e) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('auth_token');
            await fetch(`${API_URL}/projects/${selectedProject.id}/resources`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(newResource)
            });
            setNewResource({ title: '', url: '', type: 'document' });
            setIsAddingResource(false);
            fetchResources(selectedProject.id);
        } catch (err) {
            console.error(err);
        }
    };

    // Drag and Drop Logic
    const [draggedTaskId, setDraggedTaskId] = useState(null);

    const handleDragStart = (e, taskId) => {
        setDraggedTaskId(taskId);
        // Required for Firefox
        e.dataTransfer.setData('text/plain', taskId);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const handleDrop = async (e, newStatus) => {
        e.preventDefault();
        if (!draggedTaskId) return;

        // Optimistically update UI
        setTasks(prev => prev.map(t => t.id === draggedTaskId ? { ...t, status: newStatus } : t));

        try {
            const token = localStorage.getItem('auth_token');
            await fetch(`${API_URL}/tasks/${draggedTaskId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            setDraggedTaskId(null);
        } catch (err) {
            console.error(err);
            // Re-fetch to revert on failure
            fetchTasks(selectedProject.id);
        }
    };

    const deleteProjectTask = async (taskId) => {
        if (!window.confirm('Are you sure you want to delete this task?')) return;

        // Optimistically update UI
        setTasks(prev => prev.filter(t => t.id !== taskId));

        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/tasks/${taskId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!res.ok) throw new Error('Failed to delete task');
        } catch (err) {
            console.error(err);
            // Re-fetch to revert on failure
            fetchTasks(selectedProject.id);
        }
    };

    return (
        <div className="auth-modal" style={{ zIndex: 2000 }}>
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="auth-card" style={{ maxWidth: '1200px', width: '95%', height: '85vh', display: 'flex', flexDirection: 'column', background: '#1e1f22' }}>

                {/* Header */}
                <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', background: '#2b2d31' }}>
                    <div>
                        <h2 style={{ margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            📋 AI Hub Workspace <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>#{teamName}</span>
                        </h2>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <select
                            value={selectedProject ? selectedProject.id : ''}
                            onChange={(e) => {
                                const proj = projects.find(p => p.id === parseInt(e.target.value));
                                setSelectedProject(proj);
                            }}
                            style={{ padding: '8px 12px', borderRadius: '4px', background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--input-border)' }}
                        >
                            <option value="" disabled>Select a Project</option>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <button className="auth-btn" onClick={() => setIsCreatingProject(true)} style={{ padding: '8px 16px' }}>+ New Project</button>
                        )}
                        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>&times;</button>
                    </div>
                </div>

                {/* Main Content Area */}
                <div style={{ flex: 1, overflowX: 'auto', display: 'flex', flexDirection: 'column' }}>
                    {isCreatingProject ? (
                        <div className="glass-card" style={{ padding: '30px', maxWidth: '450px', margin: '40px auto', background: '#2b2d31', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                            <h3 style={{ marginTop: 0, color: '#fff', textAlign: 'center' }}>Launch New Project</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', marginBottom: '20px' }}>Give your project a name to get started.</p>
                            <form onSubmit={handleCreateProject}>
                                <div className="form-group">
                                    <label style={{ color: 'var(--text-muted)' }}>Project Name</label>
                                    <input 
                                        type="text" 
                                        value={newProjectName} 
                                        onChange={e => setNewProjectName(e.target.value)} 
                                        required 
                                        placeholder="e.g., Smart Analytics Dashboard" 
                                        style={{ width: '100%', padding: '12px', background: '#1e1f22', border: '1px solid #444', color: '#fff', borderRadius: '8px' }}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
                                    <button 
                                        type="button" 
                                        className="cta-button" 
                                        onClick={handleAIKickstart}
                                        disabled={isKickstarting || !newProjectName.trim()}
                                        style={{ width: '100%', background: 'linear-gradient(135deg, #a855f7, #5865f2)', border: 'none', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
                                    >
                                        {isKickstarting ? '⚡ Generating...' : '✨ Kickstart with Gemini AI'}
                                    </button>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button type="submit" disabled={isKickstarting} style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid #444', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 }}>Manual Setup</button>
                                        <button type="button" onClick={() => setIsCreatingProject(false)} style={{ flex: 1, padding: '10px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
                                    </div>
                                </div>
                                {isKickstarting && (
                                    <p style={{ color: '#c084fc', fontSize: '0.8rem', textAlign: 'center', marginTop: '15px', animation: 'pulse 1.5s infinite' }}>
                                        Gemini is drafting your project plan and tasks...
                                    </p>
                                )}
                            </form>
                        </div>
                    ) : !selectedProject ? (
                        <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🗂️</div>
                            <h3>Select or create a project to load the Kanban board.</h3>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                            {/* Project Tabs */}
                            <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '0 20px', background: '#2b2d31' }}>
                                <button
                                    onClick={() => setActiveTab('kanban')}
                                    style={{ padding: '12px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'kanban' ? '2px solid var(--primary-blue)' : '2px solid transparent', color: activeTab === 'kanban' ? 'var(--text-main)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 500 }}
                                >
                                    Kanban Board
                                </button>
                                <button
                                    onClick={() => setActiveTab('resources')}
                                    style={{ padding: '12px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'resources' ? '2px solid var(--primary-blue)' : '2px solid transparent', color: activeTab === 'resources' ? 'var(--text-main)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 500 }}
                                >
                                    Resources & Shared Links
                                </button>
                                <button
                                    onClick={() => { setActiveTab('ai'); if (!aiLoaded && !aiLoading) fetchAiRecommendations(); }}
                                    style={{ padding: '12px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'ai' ? '2px solid #a855f7' : '2px solid transparent', color: activeTab === 'ai' ? '#c084fc' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}
                                >
                                    🤖 AI Recommendations
                                </button>
                                <button
                                    onClick={() => setActiveTab('github')}
                                    style={{ padding: '12px 20px', background: 'none', border: 'none', borderBottom: activeTab === 'github' ? '2px solid #fff' : '2px solid transparent', color: activeTab === 'github' ? '#fff' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}
                                >
                                    🐙 GitHub Hub
                                </button>
                            </div>

                            <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
                                {activeTab === 'kanban' ? (
                                    <div style={{ display: 'flex', gap: '20px', height: '100%', alignItems: 'stretch' }}>
                                        {stages.map(stage => (
                                            <div
                                                key={stage}
                                                style={{
                                                    flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column',
                                                    background: '#2b2d31', borderRadius: '8px',
                                                    border: `1px solid ${{ todo: '#5865f2', in_progress: '#f0b132', review: '#a855f7', done: '#23a55a' }[stage] || 'rgba(255,255,255,0.1)'}40`
                                                }}
                                                onDragOver={handleDragOver}
                                                onDrop={(e) => handleDrop(e, stage)}
                                            >
                                                <div style={{
                                                    padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)',
                                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                    background: `${{ todo: '#5865f2', in_progress: '#f0b132', review: '#a855f7', done: '#23a55a' }[stage] || '#444'}22`,
                                                    borderRadius: '8px 8px 0 0'
                                                }}>
                                                    <h4 style={{ margin: 0, fontSize: '0.85rem', color: { todo: '#8b9cf8', in_progress: '#f0b132', review: '#c084fc', done: '#3ba55c' }[stage], fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>{stageTitles[stage]}</h4>
                                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'var(--input-bg)', padding: '2px 8px', borderRadius: '12px' }}>
                                                        {tasks.filter(t => t.status === stage).length}
                                                    </span>
                                                </div>

                                                <div style={{ flex: 1, padding: '12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    {tasks.filter(t => t.status === stage).map(task => (
                                                        <div
                                                            key={task.id}
                                                            draggable
                                                            onDragStart={(e) => handleDragStart(e, task.id)}
                                                            className="kanban-item"
                                                            style={{ padding: '12px', background: 'var(--input-bg)', borderRadius: '6px', border: '1px solid var(--input-border)', cursor: 'grab', display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative' }}
                                                        >
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                                <div style={{ fontSize: '0.95rem', color: 'var(--text-main)', fontWeight: 500, paddingRight: '20px' }}>{task.title}</div>
                                                                {['Admin', 'SuperAdmin'].includes(user?.role) && (
                                                                    <button
                                                                        onClick={(e) => { e.stopPropagation(); deleteProjectTask(task.id); }}
                                                                        style={{ position: 'absolute', top: '8px', right: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }}
                                                                        title="Delete Task"
                                                                    >
                                                                        &times;
                                                                    </button>
                                                                )}
                                                            </div>
                                                            {taskChecklists[task.id] && (
                                                                <div style={{ padding: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', marginTop: '4px' }}>
                                                                    {taskChecklists[task.id].map((step, idx) => (
                                                                        <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                                                                            <input type="checkbox" readOnly style={{ marginTop: '2px', scale: '0.8' }} />
                                                                            <span>{step}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                                    {!taskChecklists[task.id] && (
                                                                        <button 
                                                                            onClick={(e) => { e.stopPropagation(); handleTaskBreakdown(task.id, task.title, task.description); }}
                                                                            disabled={loadingBreakdown === task.id}
                                                                            style={{ background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)', color: '#c084fc', borderRadius: '4px', fontSize: '0.7rem', padding: '2px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            {loadingBreakdown === task.id ? '⌛...' : '✨ Breakdown'}
                                                                        </button>
                                                                    )}
                                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>#{task.id}</span>
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                    {task.assignee && (
                                                                        <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: 'var(--primary-blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 'bold' }} title={task.assignee}>
                                                                            {task.assignee.charAt(0).toUpperCase()}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}

                                                    {['Admin', 'SuperAdmin'].includes(user?.role) && (
                                                        addingToColumn === stage ? (
                                                            <form onSubmit={(e) => handleCreateTask(e, stage)} style={{ marginTop: '4px' }}>
                                                                <input
                                                                    autoFocus
                                                                    type="text"
                                                                    value={newTaskTitle}
                                                                    onChange={e => setNewTaskTitle(e.target.value)}
                                                                    placeholder="Task title..."
                                                                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: 'none', outline: 'none', background: 'var(--input-border)', color: 'white', marginBottom: '8px' }}
                                                                    required
                                                                />
                                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                                    <button type="submit" style={{ flex: 1, padding: '4px', background: 'var(--primary-blue)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Add</button>
                                                                    <button type="button" onClick={() => setAddingToColumn(null)} style={{ flex: 1, padding: '4px', background: 'transparent', color: 'var(--text-muted)', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
                                                                </div>
                                                            </form>
                                                        ) : (
                                                            <button
                                                                onClick={() => setAddingToColumn(stage)}
                                                                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', textAlign: 'left', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', borderRadius: '4px' }}
                                                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                                                onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                                            >
                                                                <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>+</span> Add Task
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : activeTab === 'ai' ? (
                                    <div style={{ maxWidth: '700px', margin: '0 auto' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                            <div>
                                                <h3 style={{ margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>🤖 AI Project Recommendations</h3>
                                                <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Based on your skills, Gemini recommends these projects</p>
                                            </div>
                                            <button onClick={fetchAiRecommendations} disabled={aiLoading} style={{ padding: '8px 16px', background: 'linear-gradient(135deg, #5865F2, #a855f7)', border: 'none', borderRadius: '8px', color: '#fff', cursor: aiLoading ? 'not-allowed' : 'pointer', fontSize: '0.85rem', opacity: aiLoading ? 0.7 : 1 }}>
                                                {aiLoading ? '⏳ Loading...' : '🔄 Refresh'}
                                            </button>
                                        </div>
                                        {aiError && <div style={{ padding: '12px 16px', background: 'rgba(237,66,69,0.12)', border: '1px solid rgba(237,66,69,0.3)', borderRadius: '8px', color: '#ed4245', marginBottom: '16px' }}>⚠️ {aiError}</div>}
                                        {aiLoading ? (
                                            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                                                <div style={{ fontSize: '3rem', animation: 'pulse 1.5s infinite', marginBottom: '12px' }}>🤖</div>
                                                <p>Gemini is analyzing your skills and matching projects...</p>
                                            </div>
                                        ) : aiRecommendations.length > 0 ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                                {aiRecommendations.map((rec, i) => {
                                                    const scoreColor = rec.match_score >= 80 ? '#23a55a' : rec.match_score >= 60 ? '#f0b132' : '#ed4245';
                                                    return (
                                                        <div key={i} style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${scoreColor}33`, borderRadius: '12px', padding: '20px', display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                                                            <div style={{ textAlign: 'center', minWidth: '64px' }}>
                                                                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: scoreColor }}>{rec.match_score}</div>
                                                                <div style={{ fontSize: '0.7rem', color: scoreColor, fontWeight: 600 }}>MATCH</div>
                                                                <svg viewBox='0 0 36 36' style={{ width: '44px', height: '44px', margin: '4px auto 0' }}>
                                                                    <path d='M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831' fill='none' stroke='rgba(255,255,255,0.1)' strokeWidth='3' />
                                                                    <path d='M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831' fill='none' stroke={scoreColor} strokeWidth='3' strokeDasharray={`${rec.match_score}, 100`} strokeLinecap='round' />
                                                                </svg>
                                                            </div>
                                                            <div style={{ flex: 1 }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                                                    <span style={{ padding: '2px 8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>#{i + 1}</span>
                                                                    <h4 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1rem' }}>{rec.project_name}</h4>
                                                                </div>
                                                                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.5' }}>{rec.reason}</p>
                                                                <button
                                                                    onClick={() => { const p = projects.find(pr => pr.id === rec.project_id); if (p) { setSelectedProject(p); setActiveTab('kanban'); } }}
                                                                    style={{ marginTop: '12px', padding: '6px 14px', background: `${scoreColor}22`, border: `1px solid ${scoreColor}55`, borderRadius: '6px', color: scoreColor, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                                                                >
                                                                    View Board →
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : !aiLoading && aiLoaded ? (
                                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>No recommendations found. Make sure you have projects created in this team.</div>
                                        ) : null}
                                    </div>
                                ) : activeTab === 'github' ? (
                                    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                            <div>
                                                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>🐙 GitHub Activity Hub</h3>
                                                <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Track repository activity for this project</p>
                                            </div>
                                            {linkedRepo && (
                                                <button onClick={() => fetchGithubData(selectedProject.id)} disabled={isGithubLoading} style={{ padding: '8px 16px', background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '6px', color: '#fff', cursor: isGithubLoading ? 'not-allowed' : 'pointer' }}>
                                                    {isGithubLoading ? '⏳ Refreshing...' : '🔄 Refresh Commits'}
                                                </button>
                                            )}
                                        </div>

                                        {githubError && <div style={{ padding: '12px', background: 'rgba(237,66,69,0.1)', border: '1px solid rgba(237,66,69,0.3)', borderRadius: '8px', color: '#ed4245', marginBottom: '16px' }}>{githubError}</div>}

                                        {!linkedRepo ? (
                                            <div style={{ padding: '40px', background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '12px', textAlign: 'center' }}>
                                                <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🔗</div>
                                                <h4 style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>Link a GitHub Repository</h4>
                                                <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.9rem' }}>Connect a public GitHub repo to see live commit activity in this project space.</p>

                                                <form onSubmit={handleLinkGithub} style={{ display: 'flex', gap: '10px', maxWidth: '400px', margin: '0 auto' }}>
                                                    <input
                                                        type="text"
                                                        value={githubRepoUrl}
                                                        onChange={e => setGithubRepoUrl(e.target.value)}
                                                        placeholder="e.g. facebook/react or https://github.com/..."
                                                        required
                                                        style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid var(--input-border)', background: 'var(--bg-main)', color: '#fff' }}
                                                    />
                                                    <button type="submit" disabled={isGithubLoading} style={{ padding: '10px 20px', background: 'var(--primary-blue)', color: '#fff', border: 'none', borderRadius: '6px', cursor: isGithubLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
                                                        {isGithubLoading ? 'Linking...' : 'Connect'}
                                                    </button>
                                                </form>
                                            </div>
                                        ) : (
                                            <div>
                                                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <span style={{ fontSize: '1.5rem' }}>🐙</span>
                                                        <div>
                                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Linked Repository</div>
                                                            <a href={`https://github.com/${linkedRepo}`} target="_blank" rel="noreferrer" style={{ color: '#fff', fontWeight: 600, textDecoration: 'none', fontSize: '1.1rem' }}>{linkedRepo}</a>
                                                        </div>
                                                    </div>
                                                    <button onClick={async () => {
                                                        const res = await fetch(`${API_URL}/projects/${selectedProject.id}/github`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ repoUrl: '' }) });
                                                        if (res.ok) { setLinkedRepo(''); setGithubCommits([]); }
                                                    }} style={{ background: 'transparent', border: '1px solid #ed4245', color: '#ed4245', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>Unlink</button>
                                                </div>

                                                <h4 style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recent Commits</h4>

                                                {isGithubLoading && githubCommits.length === 0 ? (
                                                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading commits...</div>
                                                ) : githubCommits.length === 0 ? (
                                                    <div style={{ textAlign: 'center', padding: '40px', background: 'var(--input-bg)', borderRadius: '12px', color: 'var(--text-muted)' }}>No recent commits found or repository is empty/private.</div>
                                                ) : (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                        {githubCommits.map((commit, i) => (
                                                            <div key={i} style={{ display: 'flex', gap: '16px', background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '16px', borderRadius: '12px', alignItems: 'center' }}>
                                                                <div style={{ background: '#2b2d31', padding: '6px 10px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '0.85rem', color: '#a5b4fc', border: '1px solid rgba(88,101,242,0.3)' }}>
                                                                    {commit.sha}
                                                                </div>
                                                                <div style={{ flex: 1, overflow: 'hidden' }}>
                                                                    <div style={{ margin: '0 0 4px 0', color: '#fff', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{commit.message}</div>
                                                                    <div style={{ display: 'flex', gap: '12px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                                        <span>👤 {commit.author}</span>
                                                                        <span>📅 {new Date(commit.date).toLocaleDateString()}</span>
                                                                    </div>
                                                                </div>
                                                                <a href={commit.url} target="_blank" rel="noreferrer" style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', color: '#fff', textDecoration: 'none', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                                                                    View →
                                                                </a>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                            <h3 style={{ margin: 0 }}>Shared Resources & Links</h3>
                                            {['Admin', 'SuperAdmin'].includes(user?.role) && (
                                                <button className="cta-button" onClick={() => setIsAddingResource(!isAddingResource)} style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
                                                    {isAddingResource ? 'Cancel' : '+ Add Resource Link'}
                                                </button>
                                            )}
                                        </div>

                                        {isAddingResource && (
                                            <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                                                <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    <div style={{ display: 'flex', gap: '12px' }}>
                                                        <div style={{ flex: 1 }}>
                                                            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Title</label>
                                                            <input type="text" value={newResource.title} onChange={e => setNewResource({ ...newResource, title: e.target.value })} required placeholder="e.g. System Architecture Diagram" style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)' }} />
                                                        </div>
                                                        <div style={{ width: '150px' }}>
                                                            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Type</label>
                                                            <select value={newResource.type} onChange={e => setNewResource({ ...newResource, type: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}>
                                                                <option value="document">Document</option>
                                                                <option value="canvas">Canvas / Board</option>
                                                                <option value="dataset">Dataset</option>
                                                                <option value="other">Other Link</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>URL (OneDrive Link, Tool Link, etc.)</label>
                                                        <input type="url" value={newResource.url} onChange={e => setNewResource({ ...newResource, url: e.target.value })} required placeholder="https://..." style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-main)' }} />
                                                    </div>
                                                    <button type="submit" className="cta-button" style={{ alignSelf: 'flex-end', marginTop: '8px' }}>Save Resource</button>
                                                </form>
                                            </div>
                                        )}

                                        {resources.length === 0 && !isAddingResource ? (
                                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', border: '1px dashed var(--input-border)', borderRadius: '8px' }}>
                                                <div style={{ fontSize: '2rem', marginBottom: '10px' }}>🔗</div>
                                                <p>No resources added yet. Add OneDrive links for datasets, architecture diagrams, or docs.</p>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                                                {resources.map(res => (
                                                    <a key={res.id} href={res.url} target="_blank" rel="noreferrer" className="glass-card resource-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', textDecoration: 'none', transition: 'transform 0.2s', color: 'var(--text-main)' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            {res.type === 'document' ? '📝' : res.type === 'canvas' ? '🎨' : res.type === 'dataset' ? '📊' : '🔗'}
                                                            <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{res.type}</span>
                                                        </div>
                                                        <h4 style={{ margin: 0, fontSize: '1.05rem' }}>{res.title}</h4>
                                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{res.url}</span>
                                                    </a>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


export default ProjectSpace;

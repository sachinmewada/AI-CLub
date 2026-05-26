import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import './index.css';
import { useTheme } from './context/ThemeContext';

// Components (We will create these next)
import AuthModal from './components/AuthModal';
import ChatModal from './components/ChatModal';
import TeamModal from './components/TeamModal';
import LandingPage from './components/LandingPage';
import ProfileModal from './components/ProfileModal';
import MemberDirectoryModal from './components/MemberDirectoryModal';
import CalendarModal from './components/CalendarModal';
import WikiModal from './components/WikiModal';
import NewsModal from './components/NewsModal';
import ProjectSpace from './components/ProjectSpace';
import AIChatbot from './components/AIChatbot';
import ResumeAnalyzer from './components/ResumeAnalyzer';
import LeaderboardModal from './components/LeaderboardModal';
import MockInterviewModal from './components/MockInterviewModal';

function App() {
  const { theme } = useTheme();
  const [user, setUser] = useState(null);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'

  // Modal States
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isWikiOpen, setIsWikiOpen] = useState(false);
  const [isNewsOpen, setIsNewsOpen] = useState(false);
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const [isResumeAnalyzerOpen, setIsResumeAnalyzerOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isMockInterviewOpen, setIsMockInterviewOpen] = useState(false);

  // Team Modal State
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [activeTeamName, setActiveTeamName] = useState('');
  const [isTeamModalAddMode, setIsTeamModalAddMode] = useState(false);

  // Global socket & notifications
  const globalSocketRef = useRef(null);
  const [toasts, setToasts] = useState([]);

  // Auto-login setup
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Set up global socket specifically for notifications and presence
  useEffect(() => {
    if (!user) {
      if (globalSocketRef.current) {
        globalSocketRef.current.disconnect();
        globalSocketRef.current = null;
      }
      return;
    }

    const backendUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:5000' : window.location.origin;
    globalSocketRef.current = io(backendUrl);

    globalSocketRef.current.on('connect', () => {
      // Announce global presence
      globalSocketRef.current.emit('join_global', { user_email: user.email });
    });

    globalSocketRef.current.on('notification', (data) => {
      const newToast = { id: Date.now(), ...data };
      setToasts(prev => [...prev, newToast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== newToast.id));
      }, 5000);
    });

    // Fallback polling for notifications when socket is not active
    const pollInterval = setInterval(async () => {
      if (globalSocketRef.current && !globalSocketRef.current.connected) {
        try {
          const res = await fetch(`/api/notifications?email=${user.email}`);
          const data = await res.json();
          if (data.notifications && data.notifications.length > 0) {
            data.notifications.forEach(notif => {
              const newToast = { id: Date.now() + Math.random(), ...notif };
              setToasts(prev => [...prev, newToast]);
              setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== newToast.id));
              }, 5000);
            });
          }
        } catch (err) { /* silent fail */ }
      }
    }, 10000); // 10s poll for global notifications

    return () => {
      clearInterval(pollInterval);
      if (globalSocketRef.current) {
        globalSocketRef.current.disconnect();
        globalSocketRef.current = null;
      }
    };
  }, [user]);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleLoginSuccess = (userData, token) => {
    setUser(userData);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setIsAuthOpen(false);
    // Don't auto-open chat — user returns to landing page logged in
  };

  const openAuth = (tab = 'login') => {
    setAuthTab(tab);
    setIsAuthOpen(true);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    setIsChatOpen(false);
  };

  const openTeamDetails = (teamName, showAdd = false) => {
    if (!user) { openAuth('login'); return; }
    setActiveTeamName(teamName);
    setIsTeamModalAddMode(showAdd);
    setIsTeamModalOpen(true);
  };

  const openChat = () => {
    if (!user) { openAuth('login'); return; }
    setIsChatOpen(true);
  };

  return (
    <div className={`app-container ${theme === 'light' ? 'light-mode' : ''}`}>
      <LandingPage
        onOpenAuth={openAuth}
        onOpenProfile={() => setIsProfileOpen(true)}
        openTeamDetails={openTeamDetails}
        user={user}
        onLogout={handleLogout}
        onOpenChat={openChat}
      />

      {isAuthOpen && (
        <AuthModal
          onClose={() => setIsAuthOpen(false)}
          onSuccess={handleLoginSuccess}
          defaultTab={authTab}
        />
      )}

      {isChatOpen && user && (
        <ChatModal
          user={user}
          onClose={() => setIsChatOpen(false)}
          onLogout={handleLogout}
          openTeamDetails={openTeamDetails}
          activeTeamName={activeTeamName}
          onChannelChange={setActiveTeamName}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenDirectory={() => setIsDirectoryOpen(true)}
          onOpenCalendar={() => setIsCalendarOpen(true)}
          onOpenWiki={() => setIsWikiOpen(true)}
          onOpenNews={() => setIsNewsOpen(true)}
          onOpenProject={() => setIsProjectOpen(true)}
          onOpenResumeAnalyzer={() => setIsResumeAnalyzerOpen(true)}
          onOpenMockInterview={() => setIsMockInterviewOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        />
      )}

      {isTeamModalOpen && (
        <TeamModal
          user={user}
          teamName={activeTeamName}
          onClose={() => setIsTeamModalOpen(false)}
          defaultShowAddMember={isTeamModalAddMode}
        />
      )}

      {isProfileOpen && user && (
        <ProfileModal
          user={user}
          onClose={() => setIsProfileOpen(false)}
        />
      )}

      {isDirectoryOpen && user && (
        <MemberDirectoryModal
          user={user}
          onClose={() => setIsDirectoryOpen(false)}
        />
      )}

      {isCalendarOpen && user && (
        <CalendarModal
          user={user}
          onClose={() => setIsCalendarOpen(false)}
        />
      )}

      {isWikiOpen && user && (
        <WikiModal
          user={user}
          onClose={() => setIsWikiOpen(false)}
        />
      )}

      {isNewsOpen && user && (
        <NewsModal
          user={user}
          onClose={() => setIsNewsOpen(false)}
        />
      )}

      {isProjectOpen && user && (
        <ProjectSpace
          user={user}
          onClose={() => setIsProjectOpen(false)}
          teamName={activeTeamName || 'general'}
        />
      )}

      {isResumeAnalyzerOpen && user && (
        <ResumeAnalyzer
          onClose={() => setIsResumeAnalyzerOpen(false)}
        />
      )}

      {isLeaderboardOpen && (
        <LeaderboardModal
          onClose={() => setIsLeaderboardOpen(false)}
        />
      )}

      {isMockInterviewOpen && user && (
        <MockInterviewModal
          user={user}
          onClose={() => setIsMockInterviewOpen(false)}
        />
      )}

      <AIChatbot user={user} />

      {/* Global Toast Container */}
      <div style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}>
        {toasts.map(toast => (
          <div key={toast.id} style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderLeft: `4px solid ${toast.type === 'mention' ? '#5865F2' : '#3ba55c'}`,
            padding: '12px 16px',
            borderRadius: '6px',
            minWidth: '250px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            animation: 'slideInRight 0.3s ease forwards'
          }}>
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem', color: 'var(--text-main)' }}>{toast.title}</h4>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{toast.body}</p>
            </div>
            <button onClick={() => removeToast(toast.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem', padding: '0 4px' }}>&times;</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

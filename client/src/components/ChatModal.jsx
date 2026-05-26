import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import MemberPortfolioModal from './MemberPortfolioModal';

const API_URL = '/api';

const MarkdownText = ({ text }) => {
    if (!text) return null;

    let html = text
        // Bold
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Inline code
        .replace(/`(.*?)`/g, '<code style="background:rgba(0,0,0,0.3);padding:2px 4px;border-radius:3px;font-family:monospace;">$1</code>')
        // Blocks of code (simplified)
        .replace(/```([\s\S]*?)```/g, '<pre style="background:#1e1e1e;padding:10px;border-radius:5px;overflow-x:auto;margin:8px 0;"><code>$1</code></pre>');

    // Mentions (@user)
    html = html.replace(/@(\w+)/g, '<span style="color:#5865F2;background:rgba(88,101,242,0.1);padding:0 4px;border-radius:3px;font-weight:600;">@$1</span>');

    return <span dangerouslySetInnerHTML={{ __html: html }} />;
};

const PollComponent = ({ messageId, currentUser }) => {
    const [poll, setPoll] = useState(null);
    const [showVotes, setShowVotes] = useState(false);

    useEffect(() => {
        fetch(`${API_URL}/polls/${messageId}`)
            .then(res => res.json())
            .then(data => {
                if (data.poll) setPoll(data.poll);
            });
    }, [messageId]);

    const handleVote = async (optionId) => {
        if (!poll) return;
        try {
            await fetch(`${API_URL}/polls/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ poll_option_id: optionId, user_name: currentUser })
            });
            // Re-fetch
            const res = await fetch(`${API_URL}/polls/${messageId}`);
            const data = await res.json();
            if (data.poll) setPoll(data.poll);
        } catch (err) {
            console.error(err);
        }
    };

    if (!poll) return <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '8px' }}>Loading poll...</div>;

    const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

    return (
        <div style={{ background: 'var(--bg-alternate)', borderRadius: '8px', padding: '12px 16px', marginTop: '12px', width: '100%', maxWidth: '400px', border: '1px solid var(--card-border)' }}>
            <h4 style={{ margin: '0 0 16px 0', color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: '500' }}>📊 {poll.question}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {poll.options.map(opt => {
                    const percent = totalVotes === 0 ? 0 : Math.round((opt.votes / totalVotes) * 100);
                    const votedByMe = opt.voted_by && opt.voted_by.includes(currentUser);
                    const voters = opt.voted_by ? opt.voted_by.split(',') : [];

                    return (
                        <div key={opt.id} style={{ position: 'relative', cursor: 'pointer' }} onClick={() => handleVote(opt.id)}>
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                                {/* Checkbox / Radio */}
                                <div style={{
                                    width: '20px', height: '20px', borderRadius: poll.is_multiple_choice ? '3px' : '50%',
                                    border: votedByMe ? 'none' : '2px solid #8696a0',
                                    background: votedByMe ? '#00a884' : 'transparent',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginRight: '16px', flexShrink: 0
                                }}>
                                    {votedByMe && <span style={{ color: '#111b21', fontSize: '14px', fontWeight: 'bold' }}>✓</span>}
                                </div>
                                <span style={{ color: 'var(--text-main)', fontSize: '0.95rem', flex: 1 }}>{opt.option_text}</span>

                                {/* Voters avatars */}
                                {opt.votes > 0 && (
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        <div style={{ display: 'flex', marginRight: '8px' }}>
                                            {voters.slice(0, 3).map((voter, i) => (
                                                <div
                                                    key={i}
                                                    style={{
                                                        width: '20px', height: '20px', borderRadius: '50%',
                                                        background: `hsl(${voter.length * 20 % 360}, 70%, 50%)`,
                                                        border: '2px solid #202c33',
                                                        marginLeft: i > 0 ? '-8px' : '0',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '10px', color: 'white', fontWeight: 'bold'
                                                    }}
                                                    title={voter}
                                                >
                                                    {voter.substring(0, 1).toUpperCase()}
                                                </div>
                                            ))}
                                        </div>
                                        <span style={{ color: 'var(--text-main)', fontSize: '0.85rem' }}>{opt.votes}</span>
                                    </div>
                                )}
                            </div>
                            {/* Progress bar */}
                            <div style={{ marginLeft: '36px', height: '6px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${percent}%`, background: '#00a884', borderRadius: '3px', transition: 'width 0.3s ease' }}></div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div style={{ borderTop: '1px solid var(--card-border)', marginTop: '16px', paddingTop: '12px', textAlign: 'center' }}>
                <span onClick={() => setShowVotes(!showVotes)} style={{ color: '#00a884', fontSize: '0.9rem', cursor: 'pointer', fontWeight: '500' }}>
                    {showVotes ? 'Hide votes' : 'View votes'}
                </span>
            </div>
            {showVotes && (
                <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--card-border)' }}>
                    {poll.options.filter(opt => opt.votes > 0).map(opt => (
                        <div key={'votes-' + opt.id} style={{ marginBottom: '12px' }}>
                            <div style={{ color: 'var(--text-main)', fontSize: '0.9rem', fontWeight: '500', marginBottom: '6px' }}>{opt.option_text}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {opt.voted_by.split(',').map((voter, i) => (
                                    <span key={i} style={{ background: 'rgba(255,255,255,0.05)', color: '#949ba4', padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem' }}>
                                        {voter}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                    {totalVotes === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center' }}>No votes yet</div>}
                </div>
            )}
        </div>
    );
};

const ChatModal = ({
    user, onClose, onLogout, openTeamDetails,
    onOpenProfile, onOpenDirectory,
    onOpenCalendar, onOpenWiki, onOpenNews, onOpenProject, onOpenResumeAnalyzer, onOpenMockInterview, onOpenLeaderboard,
    activeTeamName, onChannelChange
}) => {
    const socketRef = useRef(null);
    const [channels, setChannels] = useState([]);
    const [currentChannel, setCurrentChannel] = useState(activeTeamName || 'general');
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [attachmentUrl, setAttachmentUrl] = useState('');
    const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
    const [attachmentType, setAttachmentType] = useState(null); // 'poll'
    const [selectedFile, setSelectedFile] = useState(null); // Store the actual File object

    // Poll State
    const [pollQuestion, setPollQuestion] = useState('');
    const [pollOptions, setPollOptions] = useState(['', '']);
    const [pollMultiple, setPollMultiple] = useState(false);

    // Channel Membership State
    const [isCurrentChannelMember, setIsCurrentChannelMember] = useState(true);

    // Refs for hidden file inputs
    const documentInputRef = useRef(null);
    const galleryInputRef = useRef(null);
    const cameraInputRef = useRef(null);

    // Autocomplete Add Member State
    const [isAddMemberMode, setIsAddMemberMode] = useState(false);
    const [employees, setEmployees] = useState([]);
    const [filteredEmployees, setFilteredEmployees] = useState([]);
    const messagesEndRef = useRef(null);

    // Reaction Popover State
    const [hoveredMessageId, setHoveredMessageId] = useState(null);
    const [activeReactionMessageId, setActiveReactionMessageId] = useState(null);

    // Real-time State
    const [typingUsers, setTypingUsers] = useState(new Set());
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const typingTimeoutRef = useRef(null);

    // Thread State
    const [activeThreadMsg, setActiveThreadMsg] = useState(null);
    const [threadReplies, setThreadReplies] = useState([]);
    const [threadInput, setThreadInput] = useState('');
    const [threadAttachmentUrl, setThreadAttachmentUrl] = useState('');
    const [showThreadAttachmentInput, setShowThreadAttachmentInput] = useState(false);
    const threadEndRef = useRef(null);

    // Create Team State
    const [isCreateTeamOpen, setIsCreateTeamOpen] = useState(false);
    const [newTeamName, setNewTeamName] = useState('');
    const [newTeamDesc, setNewTeamDesc] = useState('');

    // Menu Ref for clicking outside
    const attachmentMenuRef = useRef(null);

    // Pin Messages State
    const [isPinnedPanelOpen, setIsPinnedPanelOpen] = useState(false);
    const [pinnedMessages, setPinnedMessages] = useState([]);

    // Chat Summarizer State
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    const [summaryResult, setSummaryResult] = useState(null);
    const [isSummaryOpen, setIsSummaryOpen] = useState(false);

    // Member Portfolio State
    const [selectedPortfolioUserId, setSelectedPortfolioUserId] = useState(null);

    const [isSocketConnected, setIsSocketConnected] = useState(false);

    // Initial Fetch: Channels & Employees Master List & Socket Connection
    useEffect(() => {
        // Init socket connection
        const backendUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:5000' : window.location.origin;
        socketRef.current = io(backendUrl);

        socketRef.current.on('connect', () => {
            console.log('Connected to chat server:', socketRef.current.id);
            setIsSocketConnected(true);
        });

        socketRef.current.on('disconnect', () => {
            setIsSocketConnected(false);
        });

        fetchChannels();
        fetch(`${API_URL}/employees`)
            .then(res => res.json())
            .then(data => setEmployees(data.employees))
            .catch(err => console.error(err));

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, []);

    const fetchChannels = () => {
        fetch(`${API_URL}/teams`)
            .then(res => res.json())
            .then(data => setChannels(data.teams.filter(t => t.type === 'channel')))
            .catch(err => console.error(err));
    };

    const fetchPinnedMessages = (channel) => {
        fetch(`${API_URL}/chat/${channel}/pinned`)
            .then(res => res.json())
            .then(data => setPinnedMessages(data.pinned || []))
            .catch(err => console.error(err));
    };

    const handlePinMessage = async (msgId) => {
        const token = localStorage.getItem('auth_token');
        try {
            const res = await fetch(`${API_URL}/chat/${currentChannel}/messages/${msgId}/pin`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                // Refresh messages and pinned list
                const chatRes = await fetch(`${API_URL}/chat/${currentChannel}`);
                const chatData = await chatRes.json();
                setMessages(chatData.messages || []);
                fetchPinnedMessages(currentChannel);
            }
        } catch (err) {
            console.error('Pin failed:', err);
        }
    };

    const handleSummarize = async () => {
        if (messages.length === 0) return;
        setIsSummaryLoading(true);
        setSummaryResult(null);
        setIsSummaryOpen(true);
        try {
            const res = await fetch(`${API_URL}/ai/summarize-chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages, channel_name: currentChannel })
            });
            const data = await res.json();
            if (data.summary) {
                setSummaryResult(data.summary);
            } else {
                setSummaryResult({ error: data.error || 'Could not generate summary.' });
            }
        } catch {
            setSummaryResult({ error: 'Network error. Please try again.' });
        } finally {
            setIsSummaryLoading(false);
        }
    };

    // Fetch messages & membership on channel change
    useEffect(() => {
        if (!currentChannel) return;

        setActiveThreadMsg(null);

        // Check Membership
        if (!user || user.role === 'SuperAdmin' || user.role === 'Admin' || currentChannel === 'general') {
            setIsCurrentChannelMember(true);
        } else {
            fetch(`${API_URL}/teams/${currentChannel}/members`)
                .then(res => res.json())
                .then(data => {
                    if (data.members) {
                        const member = data.members.find(m => m.email === user.email);
                        setIsCurrentChannelMember(!!member);
                    } else {
                        setIsCurrentChannelMember(false);
                    }
                })
                .catch(() => setIsCurrentChannelMember(false));
        }

        fetch(`${API_URL}/chat/${currentChannel}`)
            .then(res => res.json())
            .then(data => {
                setMessages(data.messages || []);
                scrollToBottom();
            })
            .catch(err => {
                console.error(err);
                setMessages([]);
            });

        fetchPinnedMessages(currentChannel);

        // Join socket room
        if (socketRef.current) {
            socketRef.current.emit('join_channel', {
                channel: currentChannel,
                user_email: user?.email,
                user_name: user?.name || user?.email?.split('@')[0] || 'User'
            });
        }

        // Reset local typing state when switching channels
        setTypingUsers(new Set());

        // Notify parent of channel change
        if (onChannelChange) {
            onChannelChange(currentChannel);
        }
    }, [currentChannel, user, onChannelChange]);

    // Setup real-time event listeners
    useEffect(() => {
        if (!socketRef.current) return;

        const handleNewMessage = (msg) => {
            // Only add if it's not a thread reply (parent_id is null)
            if (!msg.parent_id) {
                // Prevent duplicate additions since we do optimistic UI updates
                setMessages(prev => {
                    const exists = prev.find(m => m.id === msg.id);
                    if (exists) return prev;
                    // For optimistic UI we might not have ID locally until reload,
                    // but since the backend emits, real-time sync will happen for *other* clients
                    const isFromMe = msg.user_email === user?.email || msg.user_name === (user?.name || user?.email?.split('@')[0]);

                    if (!isFromMe) {
                        return [...prev, { ...msg, reactions: [] }];
                    }
                    return prev;
                });
                setTimeout(scrollToBottom, 50);
            }
        };

        const handleNewPoll = (pollData) => {
            // Treat it like a new message
            setMessages(prev => {
                const exists = prev.find(m => m.id === pollData.id);
                if (exists) return prev;
                const isFromMe = pollData.user_name === (user?.name || user?.email?.split('@')[0]);
                if (!isFromMe) {
                    return [...prev, { ...pollData, reactions: [] }];
                }
                return prev;
            });
            setTimeout(scrollToBottom, 50);
        };

        const handleReactionUpdate = (data) => {
            const { message_id, reaction, action, user_email } = data;

            setMessages(prev => prev.map(msg => {
                if (msg.id !== message_id) return msg;

                const currentReactions = msg.reactions || [];
                let newReactions = [...currentReactions];

                if (action === 'added') {
                    // Avoid duplicates
                    if (!newReactions.find(r => r.reaction === reaction && r.user_email === user_email)) {
                        newReactions.push({ reaction, user_email });
                    }
                } else if (action === 'removed') {
                    newReactions = newReactions.filter(r => !(r.reaction === reaction && r.user_email === user_email));
                }

                return { ...msg, reactions: newReactions };
            }));
        };

        const handleTypingStart = ({ user_name }) => {
            setTypingUsers(prev => {
                const newSet = new Set(prev);
                newSet.add(user_name);
                return newSet;
            });
        };

        const handleTypingEnd = ({ user_name }) => {
            setTypingUsers(prev => {
                const newSet = new Set(prev);
                newSet.delete(user_name);
                return newSet;
            });
        };

        const handleUserPresence = ({ user_email, status }) => {
            setOnlineUsers(prev => {
                const newSet = new Set(prev);
                if (status === 'online') newSet.add(user_email);
                else newSet.delete(user_email);
                return newSet;
            });
        };

        // Turn them on
        socketRef.current.on('new_message', handleNewMessage);
        socketRef.current.on('new_poll', handleNewPoll);
        socketRef.current.on('reaction_update', handleReactionUpdate);
        socketRef.current.on('user_typing_start', handleTypingStart);
        socketRef.current.on('user_typing_end', handleTypingEnd);
        socketRef.current.on('user_presence', handleUserPresence);

        // Turn them off
        return () => {
            socketRef.current.off('new_message', handleNewMessage);
            socketRef.current.off('new_poll', handleNewPoll);
            socketRef.current.off('reaction_update', handleReactionUpdate);
            socketRef.current.off('user_typing_start', handleTypingStart);
            socketRef.current.off('user_typing_end', handleTypingEnd);
            socketRef.current.off('user_presence', handleUserPresence);
        };
    }, [currentChannel, user]);

    // Smart Polling Fallback for Serverless (Vercel)
    useEffect(() => {
        let pollInterval;
        
        const pollMessages = async () => {
            // Only poll if socket is not connected
            if (!isSocketConnected) {
                try {
                    const res = await fetch(`${API_URL}/chat/${currentChannel}`);
                    const data = await res.json();
                    if (data.messages) {
                        // Only update if message count changed or reactions changed
                        setMessages(prev => {
                            const newMsgs = data.messages;
                            if (prev.length !== newMsgs.length) return newMsgs;
                            // Check if reactions count differs in any message
                            for (let i = 0; i < prev.length; i++) {
                                if ((prev[i].reactions?.length || 0) !== (newMsgs[i].reactions?.length || 0)) return newMsgs;
                            }
                            return prev;
                        });
                    }
                } catch (err) {
                    console.error('Polling failed:', err);
                }
            }
        };

        // Poll every 5 seconds
        pollInterval = setInterval(pollMessages, 5000);

        return () => clearInterval(pollInterval);
    }, [currentChannel, isSocketConnected]);

    // Handle clicking outside the attachment menu to close it
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target)) {
                setIsAttachmentMenuOpen(false);
            }
        };

        if (isAttachmentMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isAttachmentMenuOpen]);

    // Fetch thread replies when thread opens
    useEffect(() => {
        if (activeThreadMsg) {
            fetch(`${API_URL}/chat/${currentChannel}/thread/${activeThreadMsg.id}`)
                .then(res => res.json())
                .then(data => {
                    setThreadReplies(data.replies);
                    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                })
                .catch(err => console.error(err));
        }
    }, [activeThreadMsg, currentChannel]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleCreateTeam = async (e) => {
        e.preventDefault();
        if (!newTeamName.trim()) return;

        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/teams`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newTeamName.trim(), description: newTeamDesc, type: 'channel' })
            });

            if (res.ok) {
                setIsCreateTeamOpen(false);
                setNewTeamName('');
                setNewTeamDesc('');
                fetchChannels();
                const data = await res.json();
                setCurrentChannel(data.name);
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to create team');
            }
        } catch (err) {
            console.error(err);
            alert('Failed to connect to server');
        }
    };

    const fileToBase64 = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    const handleSendMessage = async (e) => {
        e.preventDefault();

        // Allow sending if there's text OR a file attached OR a poll
        if (!inputText.trim() && !selectedFile && !attachmentUrl.trim() && attachmentType !== 'poll') return;

        // Handle Add Member
        if (inputText.trim() === '/add_member') {
            setIsAddMemberMode(true);
            setInputText('');
            return;
        }

        // Handle Poll Creation via UI
        if (attachmentType === 'poll') {
            const validOptions = pollOptions.filter(o => o.trim() !== '');
            if (!pollQuestion.trim() || validOptions.length < 2) {
                alert('Please enter a question and at least two options.');
                return;
            }
            try {
                await fetch(`${API_URL}/polls`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        team_name: currentChannel,
                        user_name: user?.name || user?.email.split('@')[0] || 'User',
                        question: pollQuestion.trim(),
                        options: validOptions,
                        is_multiple_choice: pollMultiple
                    })
                });

                // Reload chat to get precise message IDs
                const res = await fetch(`${API_URL}/chat/${currentChannel}`);
                const data = await res.json();
                setMessages(data.messages);
                scrollToBottom();
            } catch (err) {
                console.error("Poll creation failed", err);
            }
            // Cleanup
            setAttachmentType(null);
            setPollQuestion('');
            setPollOptions(['', '']);
            setPollMultiple(false);
            return;
        }

        if (isAddMemberMode) {
            // Check if user selected via autocomplete (or typed matching name/email)
            const emp = employees.find(e => e.name.toLowerCase() === inputText.toLowerCase() || e.email.toLowerCase() === inputText.toLowerCase());
            if (emp) {
                // Post to backend
                try {
                    await fetch(`${API_URL}/teams/${currentChannel}/members`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ employee_id: emp.emp_id })
                    });
                    // Send system msg simulating addition
                    await addMessage(`✅ Added ${emp.name} to #${currentChannel}`);
                } catch (err) {
                    console.error(err);
                }
            } else {
                alert("Employee not found in master list.");
            }
            setIsAddMemberMode(false);
            setInputText('');
            setFilteredEmployees([]);
            return;
        }

        let finalAttachmentUrl = attachmentUrl.trim() || null;
        if (selectedFile) {
            try {
                finalAttachmentUrl = await fileToBase64(selectedFile);
            } catch (err) {
                console.error("Failed to convert file", err);
                alert("Failed to process file attachment.");
                return;
            }
        }

        await addMessage(inputText, finalAttachmentUrl);
        setInputText('');
        setAttachmentUrl('');
        setSelectedFile(null);
        setAttachmentType(null);
        if (documentInputRef.current) documentInputRef.current.value = '';
        if (galleryInputRef.current) galleryInputRef.current.value = '';
        if (cameraInputRef.current) cameraInputRef.current.value = '';
    };

    const addMessage = async (content, attachmentsUrl = null) => {
        const newMessage = {
            content,
            user_name: user?.name || user?.email.split('@')[0] || 'User',
            attachments: attachmentsUrl,
            user_email: user?.email
        };

        // Optimistic UI update
        setMessages(prev => [...prev, newMessage]);
        scrollToBottom();

        try {
            await fetch(`${API_URL}/chat/${currentChannel}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newMessage)
            });
            // Refetch messages natively to load their true IDs, otherwise reactions break.
            const res = await fetch(`${API_URL}/chat/${currentChannel}`);
            const data = await res.json();
            setMessages(data.messages || []);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSendReply = async (e) => {
        e.preventDefault();
        if (!threadInput.trim() || !activeThreadMsg) return;

        const newReply = {
            content: threadInput,
            user_name: user?.name || user?.email.split('@')[0] || 'User',
            parent_id: activeThreadMsg.id,
            attachments: threadAttachmentUrl.trim() || null,
            type: 'text'
        };

        // Optimistic UI update
        setThreadReplies(prev => [...prev, newReply]);
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });

        try {
            await fetch(`${API_URL}/chat/${currentChannel}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newReply)
            });
        } catch (err) {
            console.error(err);
        }
        setThreadInput('');
        setThreadAttachmentUrl('');
        setShowThreadAttachmentInput(false);
    };

    const handleReaction = async (messageId, reactionEmoji) => {
        try {
            const token = localStorage.getItem('auth_token');
            const res = await fetch(`${API_URL}/chat/${currentChannel}/react`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ message_id: messageId, reaction: reactionEmoji, user_email: user?.email })
            });
            if (res.ok) {
                // Optimistically reload chat
                const chatRes = await fetch(`${API_URL}/chat/${currentChannel}`);
                const data = await chatRes.json();
                setMessages(data.messages);
            } else {
                const errorText = await res.text();
                // Try to parse if it's JSON, otherwise just use the raw text (like "Unauthorized")
                let errMsg = errorText;
                try { errMsg = JSON.parse(errorText).error || errorText; } catch (e) { }
                alert(`Reaction failed (${res.status}): ${errMsg}`);
            }
        } catch (err) {
            console.error('Failed to react', err);
            alert(`Network error: ${err.message}`);
        }
    };

    const handleInputChange = (e) => {
        const text = e.target.value;
        setInputText(text);

        // Emit typing event
        if (socketRef.current) {
            socketRef.current.emit('typing_start', {
                channel: currentChannel,
                user_name: user?.name || user?.email?.split('@')[0] || 'User'
            });

            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => {
                if (socketRef.current) {
                    socketRef.current.emit('typing_end', {
                        channel: currentChannel,
                        user_name: user?.name || user?.email?.split('@')[0] || 'User'
                    });
                }
            }, 2000);
        }

        // Check for mentions or /add_member
        const words = text.split(/\s+/);
        const lastWord = words[words.length - 1];

        if (isAddMemberMode && text.startsWith('/add_member ')) {
            const search = text.substring('/add_member '.length).toLowerCase();
            const filtered = employees.filter(emp =>
                emp.name.toLowerCase().includes(search) ||
                emp.email.toLowerCase().includes(search)
            );
            setFilteredEmployees(filtered);
        } else if (lastWord.startsWith('@') && lastWord.length > 1) {
            setIsAddMemberMode(false); // We repurpose the dropdown but call it mention mode
            const search = lastWord.substring(1).toLowerCase();
            const filtered = employees.filter(emp =>
                emp.name.toLowerCase().includes(search) ||
                emp.email.toLowerCase().includes(search)
            );
            setFilteredEmployees(filtered);
        } else {
            setFilteredEmployees([]);
        }
    };

    const handleSelectAutocomplete = (emp) => {
        if (isAddMemberMode) {
            setInputText(emp.name);
        } else {
            // Replace the last word (the @mention) with the actual name
            const words = inputText.split(/\s+/);
            words.pop();
            const mentionName = emp.name.replace(/[^a-zA-Z0-9]/g, '');
            const newText = words.join(' ') + (words.length > 0 ? ' ' : '') + `@${mentionName} `;
            setInputText(newText);
        }
        setFilteredEmployees([]);
    };

    return (
        <div className="chat-modal">
            <div className="chat-backdrop" onClick={onClose}></div>
            <div className="chat-window">
                {/* SIDEBAR */}
                <div className="chat-sidebar">
                    <div className="chat-server-header">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            Enterprise AI Hub
                            <div 
                                title={isSocketConnected ? "Live Connection Active" : "Synced via Polling"}
                                style={{ width: '8px', height: '8px', borderRadius: '50%', background: isSocketConnected ? '#23a55a' : '#f0b132', boxShadow: isSocketConnected ? '0 0 8px #23a55a' : 'none' }}
                            ></div>
                        </h3>
                    </div>
                    <div className="chat-channels">
                        {channels.map(ch => (
                            <div
                                key={ch.id}
                                className={`channel ${currentChannel === ch.name ? 'active' : ''}`}
                                onClick={() => setCurrentChannel(ch.name)}
                            >
                                <span className="channel-hash">#</span> {ch.name}
                            </div>
                        ))}
                    </div>
                    <div style={{ padding: '0 8px 8px 8px' }}>
                        <button className="channel" onClick={onOpenDirectory} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '8px' }}>
                            <span className="channel-hash">👥</span> AI Directory
                        </button>
                        <button className="channel" onClick={onOpenCalendar} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">📅</span> Calendar & Events
                        </button>
                        <button className="channel" onClick={onOpenWiki} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">📚</span> Knowledge Wiki
                        </button>
                        <button className="channel" onClick={onOpenNews} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">📰</span> AI News Feed
                        </button>
                        <button className="channel" onClick={onOpenResumeAnalyzer} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">📄</span> AI Resume Analyzer
                        </button>
                        <button className="channel" onClick={onOpenMockInterview} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">🎙️</span> AI Mock Interview
                        </button>
                        <button className="channel" onClick={onOpenLeaderboard} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', marginTop: '2px' }}>
                            <span className="channel-hash">🏆</span> Leaderboard
                        </button>
                        <hr style={{ borderColor: 'rgba(255,255,255,0.05)', margin: '8px 0' }} />
                        <button className="channel" onClick={onOpenProject} style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left' }}>
                            <span className="channel-hash">📋</span> Project Workspace
                        </button>
                        {user?.role === 'SuperAdmin' && (
                            <button className="channel" onClick={onOpenDirectory} style={{ width: '100%', background: 'rgba(88, 101, 242, 0.1)', textAlign: 'left', marginTop: '8px', color: 'var(--primary-blue)', fontWeight: 'bold', border: '1px dashed var(--primary-blue)', borderRadius: '4px' }}>
                                <span className="channel-hash">👑</span> Admin Management
                            </button>
                        )}
                        {['Admin', 'SuperAdmin'].includes(user?.role) && (
                            <button className="sidebar-action-btn" onClick={() => setIsCreateTeamOpen(true)} style={{ width: '100%', marginTop: '8px' }}>+ Create Team</button>
                        )}
                    </div>
                    <div className="chat-user-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--card-border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={onOpenProfile} title="Edit Profile">
                            <div className="user-avatar">{user?.email?.[0].toUpperCase() || 'U'}</div>
                            <div className="user-details" style={{ overflow: 'hidden', flex: 1 }}>
                                <div className="username" style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {(user?.name || user?.email.split('@')[0] || '').replace(/\s*\((Current )?((Super)?Admin)\)\s*/i, '')}
                                    </span>
                                    <span style={{
                                        fontSize: '0.65rem',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        background: user?.role === 'SuperAdmin' ? '#ffaa00' : user?.role === 'Admin' ? 'var(--primary-blue)' : 'var(--card-border)',
                                        color: 'white',
                                        textTransform: 'uppercase',
                                        fontWeight: 'bold',
                                        letterSpacing: '0.5px',
                                        flexShrink: 0
                                    }}>
                                        {user?.role || 'Member'}
                                    </span>
                                </div>
                                <div className="userstatus" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    <span style={{ width: '8px', height: '8px', background: '#3ba55c', borderRadius: '50%', display: 'inline-block' }}></span>
                                    Online
                                </div>
                            </div>
                        </div>
                        <button onClick={onLogout} style={{ background: 'none', border: 'none', color: '#f23f42', cursor: 'pointer' }} title="Logout">
                            &times;
                        </button>
                    </div>
                </div>

                {/* MAIN CHAT */}
                <div className="chat-main">
                    <div className="chat-header">
                        <div className="chat-header-title">
                            <span className="channel-hash">#</span> <span>{currentChannel}</span>
                        </div>

                        {/* Chat Header Actions */}
                        <div className="chat-header-actions">
                            {/* Summarize Button */}
                            <button
                                className="header-action-btn"
                                onClick={handleSummarize}
                                title="AI Meeting Summary"
                                style={{ fontSize: '1.1rem' }}
                            >📝</button>
                            {/* Pinned messages toggle */}
                            <button
                                className="header-action-btn"
                                onClick={() => {
                                    setIsPinnedPanelOpen(p => !p);
                                    if (!isPinnedPanelOpen) fetchPinnedMessages(currentChannel);
                                }}
                                title="Pinned Messages"
                                style={{ fontSize: '1.1rem', color: isPinnedPanelOpen ? '#f0b132' : undefined }}
                            >📌</button>
                            <button className="header-action-btn" onClick={() => openTeamDetails(currentChannel)} title="View Members">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                    <circle cx="9" cy="7" r="4"></circle>
                                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                                </svg>
                            </button>
                            {['Admin', 'SuperAdmin'].includes(user?.role) && (
                                <button className="header-action-btn" onClick={() => openTeamDetails(currentChannel, true)} title="Add Member">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                        <circle cx="8.5" cy="7" r="4"></circle>
                                        <line x1="20" y1="8" x2="20" y2="14"></line>
                                        <line x1="23" y1="11" x2="17" y2="11"></line>
                                    </svg>
                                </button>
                            )}
                            <button className="close-chat-btn" onClick={onClose}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div className="chat-messages" style={{ display: 'flex', flexDirection: 'column', padding: '20px', overflowY: 'auto' }}>
                        <div className="chat-welcome" style={{ marginBottom: '30px' }}>
                            <div className="welcome-icon">👋</div>
                            <h2 style={{ color: 'var(--text-main)' }}>Welcome to #{currentChannel}!</h2>
                            <p style={{ color: 'var(--text-muted)' }}>This is the start of the #{currentChannel} channel.</p>
                        </div>

                        {messages.map((msg, i) => {
                            // Calculate grouped reactions to show badges
                            const groupedReactions = (msg.reactions || []).reduce((acc, r) => {
                                if (!acc[r.reaction]) acc[r.reaction] = { count: 0, me: false };
                                acc[r.reaction].count++;
                                if (r.user_email === user?.email) acc[r.reaction].me = true;
                                return acc;
                            }, {});

                            return (
                                <div
                                    key={i}
                                    style={{ display: 'flex', gap: '16px', marginBottom: '16px', position: 'relative' }}
                                    onMouseEnter={() => setHoveredMessageId(msg.id)}
                                    onMouseLeave={() => setHoveredMessageId(null)}
                                    onClick={() => setActiveReactionMessageId(null)}
                                >
                                    <div style={{ position: 'relative' }}>
                                        <div
                                            style={{ width: '40px', height: '40px', background: 'var(--discord-blurple)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold', flexShrink: 0, cursor: 'pointer' }}
                                            onClick={() => setSelectedPortfolioUserId(msg.user_email || msg.user_name)}
                                            title="View Portfolio"
                                        >
                                            {(msg.user_name?.[0] || 'U').toUpperCase()}
                                        </div>
                                        {msg.user_email && onlineUsers.has(msg.user_email) && (
                                            <div style={{ position: 'absolute', bottom: '0', right: '0', width: '12px', height: '12px', background: '#3ba55c', border: '2px solid var(--bg-main)', borderRadius: '50%' }}></div>
                                        )}
                                    </div>
                                    <div style={{ flex: 1, position: 'relative' }}>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                            <h4
                                                style={{ margin: 0, color: 'var(--text-main)', fontSize: '1rem', cursor: 'pointer' }}
                                                onClick={() => setSelectedPortfolioUserId(msg.user_email || msg.user_name)}
                                                onMouseEnter={e => e.target.style.textDecoration = 'underline'}
                                                onMouseLeave={e => e.target.style.textDecoration = 'none'}
                                                title="View Portfolio"
                                            >
                                                {msg.user_name}
                                            </h4>
                                            {msg.timestamp && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(msg.timestamp).toLocaleString()}</span>}
                                        </div>
                                        <p style={{ margin: '4px 0 0 0', color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: '1.4' }}>
                                            <MarkdownText text={msg.content} />
                                            {msg.attachments && (
                                                msg.attachments.startsWith('data:image/') ? (
                                                    <div style={{ marginTop: '8px', maxWidth: '300px' }}>
                                                        <img src={msg.attachments} alt="attachment" style={{ width: '100%', borderRadius: '8px' }} />
                                                    </div>
                                                ) : msg.attachments.startsWith('data:video/') ? (
                                                    <div style={{ marginTop: '8px', maxWidth: '300px' }}>
                                                        <video src={msg.attachments} controls style={{ width: '100%', borderRadius: '8px' }} />
                                                    </div>
                                                ) : (
                                                    <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px', borderLeft: '3px solid var(--primary-blue)', display: 'inline-block' }}>
                                                        <a href={msg.attachments} download="attachment" target="_blank" rel="noreferrer" style={{ color: '#00a8fc', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem' }}>
                                                            📎 View/Download File
                                                        </a>
                                                    </div>
                                                )
                                            )}
                                            {msg.type === 'poll' && msg.id && <PollComponent messageId={msg.id} currentUser={user?.name || user?.email?.split('@')[0]} />}
                                        </p>

                                        {/* Reaction Badges */}
                                        {Object.keys(groupedReactions).length > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                                                {Object.entries(groupedReactions).map(([emoji, data]) => (
                                                    <button
                                                        key={emoji}
                                                        onClick={(e) => { e.stopPropagation(); handleReaction(msg.id, emoji); }}
                                                        style={{
                                                            display: 'flex', alignItems: 'center', gap: '4px',
                                                            padding: '2px 6px', fontSize: '0.85rem',
                                                            background: data.me ? 'rgba(88, 101, 242, 0.2)' : 'var(--input-bg)',
                                                            border: data.me ? '1px solid #5865F2' : '1px solid var(--card-border)',
                                                            borderRadius: '12px', cursor: 'pointer', color: data.me ? '#5865F2' : 'var(--text-muted)'
                                                        }}
                                                    >
                                                        <span style={{ fontSize: '1rem' }}>{emoji}</span>
                                                        <span style={{ fontWeight: '500' }}>{data.count}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Floating Actions (Hover) */}
                                    {(hoveredMessageId === msg.id || activeReactionMessageId === msg.id) && (
                                        <div style={{ position: 'absolute', right: '10px', top: '-10px', display: 'flex', gap: '4px', background: 'var(--bg-alternate)', padding: '2px 4px', borderRadius: '4px', border: '1px solid var(--card-border)', zIndex: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setActiveReactionMessageId(activeReactionMessageId === msg.id ? null : msg.id); }}
                                                style={{ background: 'none', border: 'none', color: '#b5bac1', cursor: 'pointer', fontSize: '1.2rem', padding: '4px', borderRadius: '4px' }}
                                                title="Add Reaction"
                                                onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.05)'}
                                                onMouseLeave={e => e.target.style.background = 'none'}
                                            >😊</button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setActiveThreadMsg(msg); }}
                                                style={{ background: 'none', border: 'none', color: '#b5bac1', cursor: 'pointer', fontSize: '1.2rem', padding: '4px', borderRadius: '4px' }}
                                                title="Reply in Thread"
                                                onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.05)'}
                                                onMouseLeave={e => e.target.style.background = 'none'}
                                            >↩️</button>
                                            {['Admin', 'SuperAdmin'].includes(user?.role) && msg.id && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handlePinMessage(msg.id); }}
                                                    style={{ background: 'none', border: 'none', color: msg.is_pinned ? '#f0b132' : '#b5bac1', cursor: 'pointer', fontSize: '1.1rem', padding: '4px', borderRadius: '4px' }}
                                                    title={msg.is_pinned ? 'Unpin Message' : 'Pin Message'}
                                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                                >📌</button>
                                            )}
                                        </div>
                                    )}

                                    {/* Reaction Popover */}
                                    {activeReactionMessageId === msg.id && (
                                        <div style={{ position: 'absolute', right: '50px', top: '25px', background: 'var(--bg-alternate)', border: '1px solid var(--card-border)', borderRadius: '24px', padding: '6px 12px', display: 'flex', gap: '6px', zIndex: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}>
                                            {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                                                <button
                                                    key={emoji}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleReaction(msg.id, emoji);
                                                        setActiveReactionMessageId(null);
                                                    }}
                                                    style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', padding: '4px', transition: 'transform 0.2s' }}
                                                    onMouseEnter={e => e.target.style.transform = 'scale(1.2) translateY(-2px)'}
                                                    onMouseLeave={e => e.target.style.transform = 'scale(1) translateY(0)'}
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="chat-input-area" style={{ position: 'relative' }}>
                        {!isCurrentChannelMember ? (
                            <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: '#949ba4', margin: '0 20px 20px 20px' }}>
                                You do not have permission to send messages in <strong style={{ color: '#fff' }}>#{currentChannel}</strong>. You must be added by an admin.
                            </div>
                        ) : (
                            <>
                                {/* Autocomplete Dropdown */}
                                {filteredEmployees.length > 0 && (
                                    <div className="autocomplete-dropdown" style={{ position: 'absolute', bottom: '100%', left: '20px', right: '20px', background: 'var(--bg-alternate)', zIndex: 10, borderRadius: '8px', overflow: 'hidden', boxShadow: '0 -4px 10px rgba(0,0,0,0.2)' }}>
                                        {filteredEmployees.map(emp => (
                                            <div
                                                key={emp.emp_id}
                                                className="autocomplete-item"
                                                style={{ padding: '10px 15px', display: 'flex', cursor: 'pointer', borderBottom: '1px solid var(--card-border)' }}
                                                onClick={() => handleSelectAutocomplete(emp)}
                                            >
                                                <div style={{ width: '30px', height: '30px', background: '#5865F2', borderRadius: '50%', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '10px' }}>
                                                    {emp.name[0]}
                                                </div>
                                                <div>
                                                    <div style={{ color: 'var(--text-main)', fontSize: '0.9rem', fontWeight: '500' }}>{emp.name} <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({emp.emp_id})</span></div>
                                                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{emp.email}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Typing Indicator */}
                                {typingUsers.size > 0 && (
                                    <div style={{ position: 'absolute', bottom: '80px', left: '20px', fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                                        <span style={{ display: 'inline-block', width: '8px', height: '8px', background: '#5865F2', borderRadius: '50%', marginRight: '6px', animation: 'pulse 1.5s infinite' }}></span>
                                        {Array.from(typingUsers).join(', ')} {typingUsers.size > 1 ? 'are' : 'is'} typing...
                                    </div>
                                )}

                                <form className="chat-input-wrapper" onSubmit={handleSendMessage} style={{ flexDirection: 'column', padding: '8px 16px' }}>
                                    {/* Hidden Native File Inputs */}
                                    <input type="file" ref={documentInputRef} style={{ display: 'none' }} accept=".pdf,.doc,.docx,.txt,.xls,.xlsx,.csv" onChange={(e) => { if (e.target.files && e.target.files[0]) { setSelectedFile(e.target.files[0]); setAttachmentType('document'); } }} />
                                    <input type="file" ref={galleryInputRef} style={{ display: 'none' }} accept="image/*,video/*" onChange={(e) => { if (e.target.files && e.target.files[0]) { setSelectedFile(e.target.files[0]); setAttachmentType('gallery'); } }} />
                                    <input type="file" ref={cameraInputRef} style={{ display: 'none' }} accept="image/*,video/*" capture="environment" onChange={(e) => { if (e.target.files && e.target.files[0]) { setSelectedFile(e.target.files[0]); setAttachmentType('camera'); } }} />

                                    {/* Attachment Preview */}
                                    {selectedFile && attachmentType !== 'poll' && (
                                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', background: 'var(--card-bg)', padding: '8px 12px', borderRadius: '4px', border: '1px solid #5865F2' }}>
                                            <span style={{ color: 'var(--text-muted)', marginRight: '8px', fontSize: '1.2rem' }}>
                                                {attachmentType === 'document' ? '📄' : attachmentType === 'gallery' ? '🖼️' : '📷'}
                                            </span>
                                            <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-main)', fontSize: '0.95rem' }}>
                                                {selectedFile.name}
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '8px' }}>
                                                    ({Math.round(selectedFile.size / 1024)} KB)
                                                </span>
                                            </div>
                                            <button type="button" onClick={() => { setSelectedFile(null); setAttachmentType(null); if (documentInputRef.current) documentInputRef.current.value = ''; if (galleryInputRef.current) galleryInputRef.current.value = ''; if (cameraInputRef.current) cameraInputRef.current.value = ''; }} style={{ background: 'none', border: 'none', color: '#ed4245', cursor: 'pointer', marginLeft: '8px', padding: '4px' }} title="Remove attachment">&times;</button>
                                        </div>
                                    )}

                                    {/* Poll Input Area */}
                                    {attachmentType === 'poll' && (
                                        <div style={{ marginBottom: '12px', background: 'var(--card-bg)', padding: '16px', borderRadius: '8px', border: '1px solid var(--card-border)', width: '100%', maxWidth: '450px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                                <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '1.4rem' }}>📊</span> Create poll
                                                </h3>
                                                <button type="button" onClick={() => setAttachmentType(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>&times;</button>
                                            </div>
                                            <div style={{ marginBottom: '16px' }}>
                                                <label style={{ display: 'block', color: 'var(--text-main)', fontWeight: 600, marginBottom: '8px' }}>Question</label>
                                                <input type="text" placeholder="Ask question" value={pollQuestion} onChange={e => setPollQuestion(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'transparent', border: 'none', borderBottom: '2px solid #3ba55c', color: 'var(--text-main)', fontSize: '1rem', outline: 'none' }} />
                                            </div>
                                            <div style={{ marginBottom: '16px' }}>
                                                <label style={{ display: 'block', color: '#f2f3f5', fontWeight: 600, marginBottom: '8px' }}>Options</label>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                    {pollOptions.map((opt, idx) => (
                                                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <input type="text" placeholder="Add text" value={opt} onChange={e => { const newOpts = [...pollOptions]; newOpts[idx] = e.target.value; if (idx === newOpts.length - 1 && e.target.value && newOpts.length < 10) newOpts.push(''); setPollOptions(newOpts); }} style={{ flex: 1, padding: '10px 12px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--card-border)', color: 'var(--text-main)', fontSize: '0.95rem', outline: 'none' }} />
                                                            {pollOptions.length > 2 && idx < pollOptions.length - (pollOptions[pollOptions.length - 1] === '' ? 2 : 1) && (
                                                                <button type="button" onClick={() => { const newOpts = [...pollOptions]; newOpts.splice(idx, 1); setPollOptions(newOpts); }} style={{ background: 'none', border: 'none', color: '#ed4245', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid var(--card-border)' }}>
                                                <span style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>Allow multiple answers</span>
                                                <label style={{ position: 'relative', display: 'inline-block', width: '40px', height: '20px' }}>
                                                    <input type="checkbox" checked={pollMultiple} onChange={e => setPollMultiple(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                                                    <span style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: pollMultiple ? '#3ba55c' : '#4f545c', borderRadius: '20px', transition: '.4s' }}>
                                                        <span style={{ position: 'absolute', height: '16px', width: '16px', left: pollMultiple ? '22px' : '2px', bottom: '2px', backgroundColor: 'white', borderRadius: '50%', transition: '.4s' }} />
                                                    </span>
                                                </label>
                                            </div>
                                        </div>
                                    )}

                                    {/* Input row: attachment + text + send */}
                                    <div style={{ display: 'flex', width: '100%', alignItems: 'center', position: 'relative' }}>
                                        <div style={{ position: 'relative' }} ref={attachmentMenuRef}>
                                            <button type="button" className="chat-attach-btn" onClick={() => setIsAttachmentMenuOpen(!isAttachmentMenuOpen)} title="Add Attachment" style={{ background: isAttachmentMenuOpen ? '#4752c4' : 'none', color: isAttachmentMenuOpen ? '#fff' : '#b5bac1', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '12px' }}>
                                                +
                                            </button>
                                            {isAttachmentMenuOpen && (
                                                <div className="attachment-menu" style={{ position: 'absolute', bottom: '100%', left: '0', marginBottom: '10px', background: 'var(--bg-alternate)', borderRadius: '8px', boxShadow: '0 8px 16px rgba(0,0,0,0.24)', border: '1px solid var(--card-border)', padding: '8px', minWidth: '200px', zIndex: 20 }}>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                        <button type="button" className="menu-item" onClick={() => { documentInputRef.current?.click(); setIsAttachmentMenuOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '4px', color: 'var(--text-main)' }}>
                                                            <span style={{ fontSize: '1.2rem' }}>📄</span>
                                                            <div style={{ textAlign: 'left' }}>
                                                                <div style={{ color: 'var(--text-main)', fontWeight: 500, fontSize: '0.9rem' }}>Upload a File</div>
                                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Documents, spreadsheets, etc.</div>
                                                            </div>
                                                        </button>
                                                        <button type="button" className="menu-item" onClick={() => { galleryInputRef.current?.click(); setIsAttachmentMenuOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '4px', color: 'var(--text-main)' }}>
                                                            <span style={{ fontSize: '1.2rem' }}>🖼️</span>
                                                            <div style={{ textAlign: 'left' }}>
                                                                <div style={{ color: 'var(--text-main)', fontWeight: 500, fontSize: '0.9rem' }}>Gallery</div>
                                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Photos and videos from device</div>
                                                            </div>
                                                        </button>
                                                        <button type="button" className="menu-item" onClick={() => { cameraInputRef.current?.click(); setIsAttachmentMenuOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '4px', color: 'var(--text-main)' }}>
                                                            <span style={{ fontSize: '1.2rem' }}>📷</span>
                                                            <div style={{ textAlign: 'left' }}>
                                                                <div style={{ color: 'var(--text-main)', fontWeight: 500, fontSize: '0.9rem' }}>Camera</div>
                                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Take a picture now</div>
                                                            </div>
                                                        </button>
                                                        <div style={{ height: '1px', background: 'var(--card-border)', margin: '4px 0' }}></div>
                                                        <button type="button" className="menu-item" onClick={() => { setAttachmentType('poll'); setIsAttachmentMenuOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '4px', color: 'var(--text-main)' }}>
                                                            <span style={{ fontSize: '1.2rem' }}>📊</span>
                                                            <div style={{ textAlign: 'left' }}>
                                                                <div style={{ color: 'var(--text-main)', fontWeight: 500, fontSize: '0.9rem' }}>Create Poll</div>
                                                                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Ask the team a question</div>
                                                            </div>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            value={inputText}
                                            onChange={handleInputChange}
                                            placeholder={`Message #${currentChannel}`}
                                            autoComplete="off"
                                            style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-main)', outline: 'none' }}
                                        />
                                        <button
                                            type="submit"
                                            className="chat-emoji-btn"
                                            style={{ background: '#5865F2', color: 'white', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '8px', opacity: (inputText.trim() || selectedFile || attachmentUrl.trim() || attachmentType === 'poll') ? 1 : 0.5, cursor: (inputText.trim() || selectedFile || attachmentUrl.trim() || attachmentType === 'poll') ? 'pointer' : 'not-allowed' }}
                                            title="Send Message"
                                            disabled={!(inputText.trim() || selectedFile || attachmentUrl.trim() || attachmentType === 'poll')}
                                        >
                                            <span style={{ fontSize: '1.2rem', color: 'white' }}>➤</span>
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </div>
                {/* END CHAT MAIN */}

                {/* PINNED MESSAGES PANEL */}
                {isPinnedPanelOpen && (
                    <div style={{ width: '320px', background: 'var(--bg-alternate)', borderLeft: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.2s ease' }}>
                        <div style={{ padding: '16px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>📌 Pinned Messages</h3>
                            <button onClick={() => setIsPinnedPanelOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
                        </div>
                        <div style={{ overflowY: 'auto', flex: 1, padding: '12px' }}>
                            {pinnedMessages.length === 0 ? (
                                <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px', fontSize: '0.9rem' }}>
                                    <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📌</div>
                                    No pinned messages yet.
                                </div>
                            ) : pinnedMessages.map((msg) => (
                                <div key={msg.id} style={{ padding: '12px', marginBottom: '8px', background: 'rgba(240,177,50,0.07)', border: '1px solid rgba(240,177,50,0.2)', borderRadius: '8px', borderLeft: '3px solid #f0b132' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.85rem' }}>{msg.user_name}</span>
                                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{new Date(msg.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    <p style={{ margin: 0, color: 'var(--text-main)', fontSize: '0.85rem', lineHeight: '1.4', wordBreak: 'break-word' }}>
                                        <MarkdownText text={msg.content} />
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* AI MEETING SUMMARY OVERLAY */}
                {isSummaryOpen && (
                    <div style={{ position: 'absolute', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
                        <div style={{ background: 'var(--bg-main)', border: '1px solid var(--card-border)', borderRadius: '16px', padding: '24px', maxWidth: '600px', width: '100%', maxHeight: '80vh', overflowY: 'auto', position: 'relative' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    📝 AI Meeting Minutes
                                    <span style={{ fontSize: '0.75rem', color: '#a5b4fc', fontWeight: 400, background: 'rgba(88,101,242,0.12)', padding: '2px 8px', borderRadius: '12px' }}>#{currentChannel}</span>
                                </h2>
                                <button onClick={() => setIsSummaryOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.4rem' }}>&times;</button>
                            </div>
                            {isSummaryLoading ? (
                                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                    <div style={{ fontSize: '3rem', animation: 'spin 1s linear infinite', marginBottom: '12px' }}>⚙️</div>
                                    <p>Gemini is generating meeting minutes...</p>
                                </div>
                            ) : summaryResult?.error ? (
                                <div style={{ color: '#ed4245', padding: '16px', background: 'rgba(237,66,69,0.1)', borderRadius: '8px' }}>
                                    ⚠️ {summaryResult.error}
                                </div>
                            ) : summaryResult ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {/* Summary */}
                                    <div style={{ background: 'rgba(88,101,242,0.07)', border: '1px solid rgba(88,101,242,0.2)', borderRadius: '10px', padding: '16px' }}>
                                        <h4 style={{ margin: '0 0 8px 0', color: '#a5b4fc', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📋 Overview</h4>
                                        <p style={{ margin: 0, color: 'var(--text-main)', fontSize: '0.9rem', lineHeight: '1.5' }}>{summaryResult.summary}</p>
                                    </div>
                                    {/* Participants */}
                                    {summaryResult.participants?.length > 0 && (
                                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--card-border)', borderRadius: '10px', padding: '16px' }}>
                                            <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>👥 Participants</h4>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                                {summaryResult.participants.map((p, i) => (
                                                    <span key={i} style={{ padding: '3px 10px', background: 'rgba(255,255,255,0.08)', borderRadius: '20px', color: 'var(--text-main)', fontSize: '0.82rem' }}>{p}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {/* Topics */}
                                    {summaryResult.topics_discussed?.length > 0 && (
                                        <div style={{ background: 'rgba(35,165,90,0.07)', border: '1px solid rgba(35,165,90,0.2)', borderRadius: '10px', padding: '16px' }}>
                                            <h4 style={{ margin: '0 0 10px 0', color: '#23a55a', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>💬 Topics Discussed</h4>
                                            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-main)', fontSize: '0.88rem', lineHeight: '1.8' }}>
                                                {summaryResult.topics_discussed.map((t, i) => <li key={i}>{t}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {/* Decisions */}
                                    {summaryResult.key_decisions?.length > 0 && (
                                        <div style={{ background: 'rgba(240,177,50,0.07)', border: '1px solid rgba(240,177,50,0.2)', borderRadius: '10px', padding: '16px' }}>
                                            <h4 style={{ margin: '0 0 10px 0', color: '#f0b132', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>✅ Key Decisions</h4>
                                            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-main)', fontSize: '0.88rem', lineHeight: '1.8' }}>
                                                {summaryResult.key_decisions.map((d, i) => <li key={i}>{d}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {/* Action Items */}
                                    {summaryResult.action_items?.length > 0 && (
                                        <div style={{ background: 'rgba(237,66,69,0.07)', border: '1px solid rgba(237,66,69,0.2)', borderRadius: '10px', padding: '16px' }}>
                                            <h4 style={{ margin: '0 0 10px 0', color: '#ed4245', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🎯 Action Items</h4>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {summaryResult.action_items.map((item, i) => (
                                                    <div key={i} style={{ padding: '8px 12px', background: 'rgba(237,66,69,0.08)', borderRadius: '6px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                                                        <span style={{ color: '#ed4245', flexShrink: 0 }}>→</span>
                                                        <span style={{ color: 'var(--text-main)', fontSize: '0.88rem' }}>
                                                            <strong>{item.task}</strong>
                                                            {item.owner && <span style={{ color: '#a5b4fc', marginLeft: '8px' }}>({item.owner})</span>}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>
                )}

                {/* THREAD PANEL */}
                {activeThreadMsg && (
                    <div style={{ width: '350px', background: 'var(--bg-alternate)', borderLeft: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '16px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.1rem' }}>Thread</h3>
                            <button onClick={() => setActiveThreadMsg(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>&times;</button>
                        </div>

                        <div style={{ overflowY: 'auto', flex: 1, padding: '16px' }}>
                            {/* Original Message */}
                            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
                                <div style={{ width: '30px', height: '30px', background: 'var(--discord-blurple)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                    {activeThreadMsg.user_name?.[0].toUpperCase() || 'U'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                        <h4 style={{ margin: 0, color: 'var(--text-main)', fontSize: '0.9rem' }}>{activeThreadMsg.user_name}</h4>
                                    </div>
                                    <p style={{ margin: '4px 0 0 0', color: 'var(--text-main)', fontSize: '0.9rem', lineHeight: '1.4' }}>
                                        <MarkdownText text={activeThreadMsg.content} />
                                        {activeThreadMsg.attachments && (
                                            <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px', borderLeft: '3px solid var(--primary-blue)', display: 'inline-block' }}>
                                                <a href={activeThreadMsg.attachments} target="_blank" rel="noreferrer" style={{ color: '#00a8fc', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                                                    📎 View Attachment
                                                </a>
                                            </div>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Replies */}
                            {threadReplies.map((reply, i) => (
                                <div key={i} style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                                    <div style={{ width: '30px', height: '30px', background: '#3ba55c', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                        {reply.user_name?.[0].toUpperCase() || 'U'}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                            <h4 style={{ margin: 0, color: '#f2f3f5', fontSize: '0.9rem' }}>{reply.user_name}</h4>
                                        </div>
                                        <p style={{ margin: '4px 0 0 0', color: '#dcddde', fontSize: '0.9rem', lineHeight: '1.4' }}>
                                            <MarkdownText text={reply.content} />
                                            {reply.attachments && (
                                                <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px', borderLeft: '3px solid var(--primary-blue)', display: 'inline-block' }}>
                                                    <a href={reply.attachments} target="_blank" rel="noreferrer" style={{ color: '#00a8fc', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                                                        📎 View Attachment
                                                    </a>
                                                </div>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            <div ref={threadEndRef} />
                        </div>

                        <div style={{ padding: '16px', background: 'var(--bg-alternate)' }}>
                            <form onSubmit={handleSendReply} style={{ display: 'flex', flexDirection: 'column', background: 'var(--input-bg)', borderRadius: '8px', padding: '8px 12px' }}>
                                {showThreadAttachmentInput && (
                                    <input
                                        type="url"
                                        value={threadAttachmentUrl}
                                        onChange={e => setThreadAttachmentUrl(e.target.value)}
                                        placeholder="Paste OneDrive link here..."
                                        style={{ width: '100%', padding: '6px', marginBottom: '8px', background: 'var(--card-bg)', border: '1px solid #5865F2', color: 'var(--text-main)', borderRadius: '4px' }}
                                    />
                                )}
                                <div style={{ display: 'flex', width: '100%', alignItems: 'center' }}>
                                    <button type="button" onClick={() => setShowThreadAttachmentInput(!showThreadAttachmentInput)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginRight: '8px', fontSize: '1.2rem' }} title="Add Attachment Link">+</button>
                                    <input
                                        type="text"
                                        value={threadInput}
                                        onChange={(e) => setThreadInput(e.target.value)}
                                        placeholder="Reply..."
                                        style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-main)', outline: 'none' }}
                                    />
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* CREATE TEAM MODAL */}
                {isCreateTeamOpen && (
                    <div className="action-modal" style={{ zIndex: 1005 }}>
                        <div className="action-backdrop" onClick={() => setIsCreateTeamOpen(false)}></div>
                        <div className="action-card">
                            <h3>Create New Team / Channel</h3>
                            <form onSubmit={handleCreateTeam}>
                                <div className="input-group" style={{ marginBottom: '16px' }}>
                                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Team Name (e.g. general, support)</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. analytics-team"
                                        value={newTeamName}
                                        onChange={e => setNewTeamName(e.target.value)}
                                        style={{ width: '100%', backgroundColor: 'var(--input-bg)', border: '1px solid var(--card-border)', color: 'var(--text-main)', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                    />
                                </div>
                                <div className="input-group" style={{ marginBottom: '24px' }}>
                                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Description</label>
                                    <input
                                        type="text"
                                        placeholder="What is this team or channel about?"
                                        value={newTeamDesc}
                                        onChange={e => setNewTeamDesc(e.target.value)}
                                        style={{ width: '100%', backgroundColor: 'var(--input-bg)', border: '1px solid var(--card-border)', color: 'var(--text-main)', padding: '10px 12px', borderRadius: '4px', fontSize: '1rem' }}
                                    />
                                </div>
                                <div className="action-buttons">
                                    <button type="button" className="cancel-btn" onClick={() => setIsCreateTeamOpen(false)}>Cancel</button>
                                    <button type="submit" className="cta-button">Create Channel</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MEMBER PORTFOLIO MODAL */}
                {selectedPortfolioUserId && (
                    <MemberPortfolioModal
                        email={selectedPortfolioUserId}
                        onClose={() => setSelectedPortfolioUserId(null)}
                    />
                )}
            </div>
        </div>
    );
};

// Inline styling for the dropdown menu items
const menuItemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'none',
    border: 'none',
    width: '100%',
    padding: '8px 12px',
    cursor: 'pointer',
    borderRadius: '4px',
    transition: 'background 0.2s'
};

export default ChatModal;

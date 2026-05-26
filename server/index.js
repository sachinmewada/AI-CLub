const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createDb } = require('./db');
const http = require('http');
const { Server } = require('socket.io');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const mammoth = require('mammoth');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "http://localhost:5176", "http://localhost:3000"], // Support multiple ports
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'super-secret-key-for-proto'; // Fixed for prototype

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Store active users for presence tracking
const activeUsers = new Map(); // socket.id -> { user_email, name, current_channel }

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // User joins a specific team/channel room
    socket.on('join_channel', (data) => {
        const { channel, user_email, user_name } = data;
        socket.join(channel);
        activeUsers.set(socket.id, { user_email, name: user_name, current_channel: channel });

        console.log(`${user_name} (${user_email}) joined channel: ${channel}`);
        // Optional: emit presence event that they are online
        io.to(channel).emit('user_presence', { user_email, status: 'online' });
    });

    // Global room for cross-channel notifications (e.g. mentions)
    socket.on('join_global', (data) => {
        const { user_email } = data;
        socket.join(`global_${user_email}`);
        console.log(`Global presence for: ${user_email}`);
    });

    socket.on('typing_start', (data) => {
        const { channel, user_name } = data;
        socket.to(channel).emit('user_typing_start', { user_name });
    });

    socket.on('typing_end', (data) => {
        const { channel, user_name } = data;
        socket.to(channel).emit('user_typing_end', { user_name });
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        const user = activeUsers.get(socket.id);
        if (user) {
            io.to(user.current_channel).emit('user_presence', { user_email: user.user_email, status: 'offline' });
            activeUsers.delete(socket.id);
        }
    });
});

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Initialize Database (Turso in production, local SQLite in dev)
const db = createDb();
db.init()
    .then(() => {
        console.log('Database initialized successfully');
        // Idempotent schema migrations
        db.run(`ALTER TABLE chat_messages ADD COLUMN is_pinned INTEGER DEFAULT 0`, [], (err) => {
            if (err && !err.message.includes('duplicate column')) {
                console.error('Migration error (is_pinned):', err.message);
            }
        });
        return seedSuperAdmin();
    })
    .catch(err => console.error('Database initialization failed:', err.message));

// DIAGNOSTIC ROUTE - To be removed after fix
app.get('/api/debug/users', (req, res) => {
    db.all('SELECT email, role FROM users', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ users: rows });
    });
});



async function seedSuperAdmin() {
    const email = 'superadmin@aiclub.com';
    const password = 'Sachu@9131';
    const name = 'SuperAdmin';
    const empId = 'EMP-SUPER';

    try {
        const hash = await bcrypt.hash(password, 10);
        // Using replace to ensure this email is always there with correct role
        db.run(`INSERT OR REPLACE INTO users (email, password_hash, role) VALUES (?, ?, 'SuperAdmin')`, [email, hash], (err) => {
            if (err) console.error('Seed Users Error:', err.message);
            else console.log('SuperAdmin user seeded/updated');
        });

        db.run(`INSERT OR IGNORE INTO employees (emp_id, name, email, phone) VALUES (?, ?, ?, ?)`,
            [empId, name, email, 'Not Provided'], (err) => {
                if (err) console.error('Seed Employees Error:', err.message);
            });
    } catch (err) {
        console.error('Bcrypt Error:', err.message);
    }
}

// Middleware for auth
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.status(401).json({ error: 'Unauthorized: No token provided' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
        req.user = user;
        next();
    });
};

// Middleware for Role-Based Access Control
const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Forbidden: Insufficient role permissions' });
        }
        next();
    };
};

// =======================
// AUTH ROUTES
// =======================
app.post('/api/auth/register', (req, res) => {
    const { email, password, name, empId } = req.body;
    if (!email || !password || !name || !empId) return res.status(400).json({ error: 'Name, Emp ID, email and password required' });

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ error: err.message });

        db.serialize(() => {
            db.run(`INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'Member')`, [email.toLowerCase(), hash], function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already registered' });
                    return res.status(500).json({ error: err.message });
                }
                const userId = this.lastID;

                db.run(`INSERT INTO employees (emp_id, name, email, phone) VALUES (?, ?, ?, ?)`,
                    [empId, name, email.toLowerCase(), 'Not Provided'], function (err) {
                        if (err) {
                            if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Employee ID already registered' });
                            return res.status(500).json({ error: err.message });
                        }

                        const token = jwt.sign({ id: userId, email: email.toLowerCase(), role: 'Member', empId }, JWT_SECRET, { expiresIn: '24h' });
                        res.json({ token, user: { id: userId, email: email.toLowerCase(), name, role: 'Member', empId } });
                    });
            });
        });
    });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    db.get(`SELECT * FROM users WHERE email = ?`, [email.toLowerCase()], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ error: 'User not found' });

        bcrypt.compare(password, user.password_hash, (err, result) => {
            if (err || !result) return res.status(400).json({ error: 'Incorrect password' });

            db.get(`SELECT * FROM employees WHERE email = ?`, [email.toLowerCase()], (err, emp) => {
                const empName = emp ? emp.name : 'Unknown';
                const empId = emp ? emp.emp_id : null;
                const empDesignation = emp ? emp.designation : 'Employee';
                const token = jwt.sign({ id: user.id, email: user.email, role: user.role, empId }, JWT_SECRET, { expiresIn: '24h' });
                res.json({ token, user: { id: user.id, email: user.email, name: empName, role: user.role, empId, designation: empDesignation } });
            });
        });
    });
});

// =======================
// MEMBER DIRECTORY ROUTES
// =======================
app.get('/api/employees', (req, res) => {
    // Get master list for autocomplete (only registered users)
    const sql = `
        SELECT e.*, u.role, u.status 
        FROM employees e
        INNER JOIN users u ON e.email = u.email
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ employees: rows });
    });
});

app.get('/api/members/search', (req, res) => {
    // Basic search filtering for MVP (only registered users)
    const { query, skills } = req.query;
    let sql = "SELECT e.*, u.role, u.status FROM employees e INNER JOIN users u ON e.email = u.email WHERE 1=1";
    const params = [];

    if (query) {
        sql += " AND (e.name LIKE ? OR e.bio LIKE ?)";
        params.push(`%${query}%`, `%${query}%`);
    }

    // Simplistic text search acting as "AI matching" for prototype
    if (skills) {
        sql += " AND e.skills_tags LIKE ?";
        params.push(`%${skills}%`);
    }

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ members: rows });
    });
});

app.put('/api/members/profile', authenticateToken, (req, res) => {
    const { bio, skills_tags, experience_level, github_link, linkedin_link, avatar_url } = req.body;

    // Only allow updating own profile using token email
    const query = `
        UPDATE employees 
        SET bio = ?, skills_tags = ?, experience_level = ?, github_link = ?, linkedin_link = ?, avatar_url = ? 
        WHERE email = ?
    `;

    db.run(query, [
        bio, JSON.stringify(skills_tags), experience_level, github_link, linkedin_link, avatar_url, req.user.email
    ], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, updated: this.changes });
    });
});

app.get('/api/teams', (req, res) => {
    db.all("SELECT * FROM teams", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ teams: rows });
    });
});

app.post('/api/teams', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { name, description, type } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and type are required' });

    // Convert to lowercase and replace spaces with hyphens for channel names
    const teamName = type === 'channel' ? name.toLowerCase().replace(/\s+/g, '-') : name;

    db.run(
        `INSERT INTO teams (name, description, type) VALUES (?, ?, ?)`,
        [teamName, description || '', type],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Team name already exists' });
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, name: teamName, description, type });
        }
    );
});

// =======================
// TEAM MEMBERSHIP ROUTES
// =======================
app.get('/api/teams/:teamName/members', (req, res) => {
    const teamName = req.params.teamName;
    const query = `
        SELECT e.* FROM employees e
        JOIN team_members tm ON e.id = tm.employee_id
        JOIN teams t ON t.id = tm.team_id
        WHERE t.name = ?
    `;
    db.all(query, [teamName], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ members: rows });
    });
});

app.post('/api/teams/:teamName/members', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const routeTeamName = req.params.teamName;
    const { employee_id, name, designation, team, email, phone } = req.body;
    const targetTeamName = team || routeTeamName;

    db.get(`SELECT id FROM teams WHERE name = ?`, [targetTeamName], (err, teamRow) => {
        if (err || !teamRow) return res.status(404).json({ error: 'Team not found' });

        // Enforce registration check
        db.get(`SELECT id FROM users WHERE email = ?`, [email], (err, userRow) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!userRow) {
                return res.status(400).json({ error: 'user not register' });
            }

            db.get(`SELECT id FROM employees WHERE emp_id = ? OR email = ?`, [employee_id, email], (err, emp) => {
                if (err) return res.status(500).json({ error: err.message });

                if (emp) {
                    // Update existing employee
                    db.run(`UPDATE employees SET name = COALESCE(?, name), email = COALESCE(?, email), designation = COALESCE(?, designation), phone = COALESCE(?, phone) WHERE id = ?`,
                        [name, email, designation, phone, emp.id], function (err) {
                            if (err) return res.status(500).json({ error: err.message });
                            db.run(`INSERT OR IGNORE INTO team_members (team_id, employee_id) VALUES (?, ?)`, [teamRow.id, emp.id], function (err) {
                                if (err) return res.status(500).json({ error: err.message });
                                res.json({ success: true });
                            });
                        });
                } else {
                    // Insert new employee
                    db.run(`INSERT INTO employees (emp_id, name, email, phone, designation) VALUES (?, ?, ?, ?, ?)`,
                        [employee_id, name || 'Unknown', email || 'unknown@example.com', phone || 'Not Provided', designation || ''], function (err) {
                            if (err) return res.status(500).json({ error: err.message });
                            const newEmpId = this.lastID;
                            db.run(`INSERT OR IGNORE INTO team_members (team_id, employee_id) VALUES (?, ?)`, [teamRow.id, newEmpId], function (err) {
                                if (err) return res.status(500).json({ error: err.message });
                                res.json({ success: true });
                            });
                        });
                }
            });
        });
    });
});

// Bulk import members from CSV
app.post('/api/teams/:teamName/members/bulk', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { teamName } = req.params;
    const { members } = req.body; // array of { emp_id, name, email, phone, designation }

    if (!Array.isArray(members) || members.length === 0) {
        return res.status(400).json({ error: 'No members provided' });
    }

    db.get(`SELECT id FROM teams WHERE name = ?`, [teamName], (err, teamRow) => {
        if (err) return res.status(500).json({ error: err.message });

        const proceed = (tRow) => {
            const results = { added: 0, skipped: [], errors: [] };

            const processNext = (index) => {
                if (index >= members.length) {
                    return res.json({ success: true, results });
                }

                const m = members[index];
                const email = (m.email || '').toLowerCase().trim();
                const emp_id = (m.emp_id || m.empId || '').trim();
                const name = (m.name || '').trim();
                const phone = (m.phone || 'Not Provided').trim();
                const designation = (m.designation || '').trim();

                if (!email || !emp_id) {
                    results.skipped.push({ row: index + 1, reason: 'Missing emp_id or email' });
                    return processNext(index + 1);
                }

                // Enforce registration check for CSV import
                db.get(`SELECT id FROM users WHERE email = ?`, [email], (err, userRow) => {
                    if (err) {
                        results.errors.push({ row: index + 1, email, reason: err.message });
                        return processNext(index + 1);
                    }

                    if (!userRow) {
                        results.skipped.push({ row: index + 1, email, reason: 'user not register' });
                        return processNext(index + 1);
                    }

                    db.get(`SELECT id FROM employees WHERE emp_id = ? OR email = ?`, [emp_id, email], (err, emp) => {
                        if (err) {
                            results.errors.push({ row: index + 1, email, reason: err.message });
                            return processNext(index + 1);
                        }

                        const linkToTeam = (empDbId) => {
                            db.run(`INSERT OR IGNORE INTO team_members (team_id, employee_id) VALUES (?, ?)`, [tRow.id, empDbId], (err) => {
                                if (!err) results.added++;
                                processNext(index + 1);
                            });
                        };

                        if (emp) {
                            db.run(`UPDATE employees SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), designation = COALESCE(?, designation) WHERE id = ?`,
                                [name || null, email || null, phone || null, designation || null, emp.id], () => linkToTeam(emp.id));
                        } else {
                            db.run(`INSERT INTO employees (emp_id, name, email, phone, designation) VALUES (?, ?, ?, ?, ?)`,
                                [emp_id, name || 'Unknown', email, phone, designation], function (err) {
                                    if (err) {
                                        results.errors.push({ row: index + 1, email, reason: err.message });
                                        return processNext(index + 1);
                                    }
                                    linkToTeam(this.lastID);
                                });
                        }
                    });
                });
            };

            processNext(0);
        };

        if (teamRow) {
            proceed(teamRow);
        } else {
            // Auto-create the team as a 'card' type for org display
            db.run(`INSERT INTO teams (name, description, type) VALUES (?, ?, 'card')`,
                [teamName, ''], function (err) {
                    if (err) return res.status(500).json({ error: 'Failed to create team: ' + err.message });
                    proceed({ id: this.lastID });
                });
        }
    });
});

app.put('/api/teams/:teamName/members/:id', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { name, email, designation, phone } = req.body;
    const employeeId = req.params.id;

    db.run(
        `UPDATE employees SET name = ?, email = ?, designation = ?, phone = ? WHERE id = ?`,
        [name, email, designation, phone, employeeId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        }
    );
});

app.delete('/api/teams/:teamName/members/:id', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const teamName = req.params.teamName;
    const employeeId = req.params.id;

    db.get(`SELECT id FROM teams WHERE name = ?`, [teamName], (err, teamRow) => {
        if (err || !teamRow) return res.status(404).json({ error: 'Team not found' });

        db.run(
            `DELETE FROM team_members WHERE team_id = ? AND employee_id = ?`,
            [teamRow.id, employeeId],
            function (err) {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ success: true });
            }
        );
    });
});

// =======================
// CHAT & POLL ROUTES
// =======================
app.get('/api/chat/:team_name', (req, res) => {
    const teamName = req.params.team_name;
    // Get main messages (not replies) and include poll data if it's a poll, plus reactions
    const query = `
        SELECT c.*,
               (SELECT json_group_array(json_object('reaction', reaction, 'user_email', user_email)) 
                FROM message_reactions WHERE message_id = c.id) as reactions
        FROM chat_messages c
        JOIN teams t ON c.team_id = t.id
        WHERE t.name = ? AND c.parent_id IS NULL
        ORDER BY c.timestamp ASC
    `;
    db.all(query, [teamName], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        const messages = rows.map(r => ({
            ...r,
            reactions: r.reactions ? JSON.parse(r.reactions) : []
        }));
        res.json({ messages });
    });
});

app.post('/api/chat/:team_name/react', (req, res) => {
    const { message_id, reaction, user_email } = req.body;

    // Fallback if not provided
    const emailToUse = user_email || 'test@example.com';

    db.get('SELECT id FROM message_reactions WHERE message_id = ? AND user_email = ? AND reaction = ?',
        [message_id, emailToUse, reaction], (err, row) => {
            if (err) return res.status(500).json({ error: err.message });

            if (row) {
                // Toggle off
                db.run('DELETE FROM message_reactions WHERE id = ?', [row.id], function (err) {
                    if (err) return res.status(500).json({ error: err.message });
                    io.to(req.params.team_name).emit('reaction_update', { message_id, reaction, action: 'removed', user_email: emailToUse });
                    res.json({ success: true, action: 'removed' });
                });
            } else {
                // Toggle on
                db.run('INSERT INTO message_reactions (message_id, user_email, reaction) VALUES (?, ?, ?)',
                    [message_id, emailToUse, reaction], function (err) {
                        if (err) return res.status(500).json({ error: err.message });
                        io.to(req.params.team_name).emit('reaction_update', { message_id, reaction, action: 'added', user_email: emailToUse });
                        res.json({ success: true, action: 'added' });
                    });
            }
        });
});

// =======================
// PROJECT RESOURCES API
// =======================
app.get('/api/projects/:id/resources', (req, res) => {
    db.all("SELECT * FROM project_resources WHERE project_id = ?", [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ resources: rows });
    });
});

app.post('/api/projects/:id/resources', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { title, url, type } = req.body;
    db.run(
        `INSERT INTO project_resources (project_id, title, url, type) VALUES (?, ?, ?, ?)`,
        [req.params.id, title, url, type || 'document'],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, title, url, type });
        }
    );
});

// =======================
// PROJECT MILESTONES API
// =======================
app.get('/api/projects/:id/milestones', (req, res) => {
    db.all("SELECT * FROM project_milestones WHERE project_id = ?", [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ milestones: rows });
    });
});

app.post('/api/projects/:id/milestones', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { title, due_date } = req.body;
    db.run(
        `INSERT INTO project_milestones (project_id, title, due_date) VALUES (?, ?, ?)`,
        [req.params.id, title, due_date],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, title, due_date, status: 'pending' });
        }
    );
});

app.put('/api/milestones/:id', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { status } = req.body;
    db.run(`UPDATE project_milestones SET status = ? WHERE id = ?`, [status, req.params.id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.post('/api/chat/:team_name', (req, res) => {
    const teamName = req.params.team_name;
    const { content, user_name, parent_id, attachments, mentions, type, user_email } = req.body;

    const uEmail = user_email || 'test@example.com';

    db.get(`SELECT id FROM teams WHERE name = ?`, [teamName], (err, team) => {
        if (err || !team) return res.status(404).json({ error: 'Team not found' });

        const checkMembership = `
            SELECT 1 FROM team_members tm 
            JOIN employees e ON tm.employee_id = e.id 
            WHERE tm.team_id = ? AND e.email = ?
        `;

        db.get(checkMembership, [team.id, uEmail], (err, row) => {
            if (teamName !== 'general' && !row) {
                db.get(`SELECT role FROM users WHERE email = ?`, [uEmail], (err, uRow) => {
                    if (!uRow || (uRow.role !== 'SuperAdmin' && uRow.role !== 'Admin')) {
                        return res.status(403).json({ error: 'Not a member of this channel' });
                    }
                    insertMessage();
                });
            } else {
                insertMessage();
            }

            function insertMessage() {
                const timestamp = new Date().toISOString();
                db.run(`INSERT INTO chat_messages (team_id, user_name, content, parent_id, attachments, mentions, type, timestamp) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        team.id,
                        user_name || 'Guest User',
                        content,
                        parent_id || null,
                        attachments || null,
                        mentions ? JSON.stringify(mentions) : null,
                        type || 'text',
                        timestamp
                    ], function (err) {
                        if (err) return res.status(500).json({ error: err.message });
                        const msgObj = { id: this.lastID, team_id: team.id, user_name, content, parent_id, type, attachments, timestamp };

                        // Emit the new message via Socket.IO
                        io.to(teamName).emit('new_message', msgObj);

                        // Broadcast mention notifications
                        if (mentions && Array.isArray(mentions)) {
                            mentions.forEach(mentionObj => {
                                // mentionObj usually has an id (email) and display (name) from react-mentions
                                const targetEmail = mentionObj.id;
                                if (targetEmail && targetEmail !== uEmail) {
                                    io.to(`global_${targetEmail}`).emit('notification', {
                                        title: 'New Mention',
                                        body: `${user_name || 'Someone'} mentioned you in #${teamName}`,
                                        type: 'mention'
                                    });
                                }
                            });
                        }

                        res.json(msgObj);
                    });
            }
        });
    });
});

// Thread Endpoints
app.get('/api/chat/:team_name/thread/:msg_id', (req, res) => {
    const parentId = req.params.msg_id;
    const query = `
        SELECT * FROM chat_messages 
        WHERE parent_id = ? 
        ORDER BY timestamp ASC
    `;
    db.all(query, [parentId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ replies: rows });
    });
});

// Poll Endpoints
app.post('/api/polls', (req, res) => {
    // To create a poll, we first create a chat message of type 'poll', then insert into polls and poll_options
    const { team_name, user_name, question, options, is_multiple_choice } = req.body;

    db.get(`SELECT id FROM teams WHERE name = ?`, [team_name], (err, team) => {
        if (err || !team) return res.status(404).json({ error: 'Team not found' });

        db.serialize(() => {
            db.run(`INSERT INTO chat_messages (team_id, user_name, content, type) VALUES (?, ?, ?, 'poll')`,
                [team.id, user_name, question], function (err) {
                    if (err) return res.status(500).json({ error: err.message });
                    const msgId = this.lastID;

                    db.run(`INSERT INTO polls (message_id, question, is_multiple_choice) VALUES (?, ?, ?)`,
                        [msgId, question, is_multiple_choice ? 1 : 0], function (err) {
                            if (err) return res.status(500).json({ error: err.message });
                            const pollId = this.lastID;

                            const stmt = db.prepare(`INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)`);
                            options.forEach(opt => stmt.run([pollId, opt]));
                            stmt.finalize();

                            const pollData = { id: pollId, question, is_multiple_choice: is_multiple_choice ? 1 : 0, options: options.map(o => ({ option_text: o, vote_count: 0 })), total_votes: 0 };
                            io.to(team_name).emit('new_poll', { id: msgId, team_id: team.id, user_name, content: question, type: 'poll', poll: pollData, timestamp: new Date().toISOString() });

                            res.json({ success: true, message_id: msgId, poll_id: pollId });
                        });
                });
        });
    });
});

// Fetch Poll details for a message
app.get('/api/polls/:message_id', (req, res) => {
    const msgId = req.params.message_id;
    db.get(`SELECT * FROM polls WHERE message_id = ?`, [msgId], (err, poll) => {
        if (err || !poll) return res.json({ poll: null });

        db.all(`
            SELECT po.id, po.option_text, COUNT(pv.id) as votes, GROUP_CONCAT(pv.user_name) as voted_by
            FROM poll_options po
            LEFT JOIN poll_votes pv ON po.id = pv.poll_option_id
            WHERE po.poll_id = ?
            GROUP BY po.id
        `, [poll.id], (err, options) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ poll: { ...poll, options } });
        });
    });
});

app.post('/api/polls/vote', (req, res) => {
    const { poll_option_id, user_name } = req.body;

    db.get(`
        SELECT p.id as poll_id, p.is_multiple_choice 
        FROM poll_options po
        JOIN polls p ON po.poll_id = p.id
        WHERE po.id = ?
    `, [poll_option_id], (err, pollInfo) => {
        if (err || !pollInfo) return res.status(500).json({ error: 'Poll not found' });

        // Check if user already voted for THIS exact option
        db.get(`SELECT id FROM poll_votes WHERE poll_option_id = ? AND user_name = ?`, [poll_option_id, user_name], (err, existingVote) => {
            if (existingVote) {
                // Toggle off: remove vote
                db.run(`DELETE FROM poll_votes WHERE id = ?`, [existingVote.id], function (err) {
                    if (err) return res.status(500).json({ error: err.message });
                    return res.json({ success: true, action: 'removed' });
                });
            } else {
                // If not multiple choice, clear any other votes the user cast on this poll
                const insertNewVote = () => {
                    db.run(`INSERT INTO poll_votes (poll_option_id, user_name) VALUES (?, ?)`,
                        [poll_option_id, user_name], function (err) {
                            if (err) return res.status(500).json({ error: err.message });
                            res.json({ success: true, action: 'added' });
                        });
                };

                if (!pollInfo.is_multiple_choice) {
                    db.run(`
                        DELETE FROM poll_votes 
                        WHERE user_name = ? 
                        AND poll_option_id IN (SELECT id FROM poll_options WHERE poll_id = ?)
                    `, [user_name, pollInfo.poll_id], function (err) {
                        insertNewVote();
                    });
                } else {
                    insertNewVote();
                }
            }
        });
    });
});

// =======================
// EVENTS API
// =======================
app.get('/api/events', (req, res) => {
    db.all("SELECT * FROM events ORDER BY date ASC, time ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ events: rows });
    });
});

app.post('/api/events', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { title, description, date, time, location, created_by } = req.body;
    db.run(
        `INSERT INTO events (title, description, date, time, location, created_by) VALUES (?, ?, ?, ?, ?, ?)`,
        [title, description, date, time, location, created_by],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, title, description, date, time, location, created_by });
        }
    );
});

// =======================
// WIKI API
// =======================
app.get('/api/wiki', (req, res) => {
    db.all("SELECT * FROM wiki_articles ORDER BY updated_at DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ articles: rows });
    });
});

app.post('/api/wiki', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { title, content, category, author } = req.body;
    db.run(
        `INSERT INTO wiki_articles (title, content, category, author) VALUES (?, ?, ?, ?)`,
        [title, content, category || 'General', author],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, title, content, category: category || 'General', author });
        }
    );
});

// =======================
// NEWS API
// =======================
app.get('/api/news', (req, res) => {
    db.all("SELECT * FROM news_feed ORDER BY published_at DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });

        // If empty, return some mock static data for the prototype
        if (rows.length === 0) {
            return res.json({
                news: [
                    { id: 1, title: 'AI Automation in Enterprise Services', summary: 'A new framework has been deployed...', source: 'Internal', url: '#', category: 'Announcement' },
                    { id: 2, title: 'Upcoming Hackathon 2026', summary: 'Join us next month for the annual coding challenge...', source: 'Events', url: '#', category: 'Events' },
                    { id: 3, title: 'Statewide E-Governance Update', summary: 'New AI matching reduces application response time by 40%.', source: 'State News', url: '#', category: 'News' }
                ]
            });
        }
        res.json({ news: rows });
    });
});

app.post('/api/news', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const { title, summary, source, url, category } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    db.run(
        `INSERT INTO news_feed (title, summary, source, url, category) VALUES (?, ?, ?, ?, ?)`,
        [title, summary || '', source || '', url || '', category || 'News'],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id: this.lastID });
        }
    );
});

// =======================
// PROJECTS & KANBAN API
// =======================
app.get('/api/teams/:team_name/projects', (req, res) => {
    const teamName = req.params.team_name.replace(/^#/, '');
    db.get(`SELECT id FROM teams WHERE name = ?`, [teamName], (err, team) => {
        if (err || !team) return res.status(404).json({ error: 'Team not found' });

        db.all("SELECT * FROM projects WHERE team_id = ? ORDER BY created_at DESC", [team.id], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ projects: rows });
        });
    });
});

app.post('/api/teams/:team_name/projects', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const teamName = req.params.team_name.replace(/^#/, '');
    const { name, description } = req.body;
    db.get(`SELECT id FROM teams WHERE name = ?`, [teamName], (err, team) => {
        if (err || !team) return res.status(404).json({ error: 'Team not found' });

        db.run(
            `INSERT INTO projects (team_id, name, description) VALUES (?, ?, ?)`,
            [team.id, name, description],
            function (err) {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ id: this.lastID, team_id: team.id, name, description });
            }
        );
    });
});

// Kanban Tasks API
app.get('/api/projects/:project_id/tasks', (req, res) => {
    const projectId = req.params.project_id;
    db.all("SELECT * FROM project_tasks WHERE project_id = ? ORDER BY created_at ASC", [projectId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ tasks: rows });
    });
});

app.post('/api/projects/:project_id/tasks', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const projectId = req.params.project_id;
    const { title, description, status, assignee } = req.body;
    db.run(
        `INSERT INTO project_tasks (project_id, title, description, status, assignee) VALUES (?, ?, ?, ?, ?)`,
        [projectId, title, description, status || 'todo', assignee],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, project_id: projectId, title, description, status: status || 'todo', assignee });
        }
    );
});

app.put('/api/tasks/:task_id', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const taskId = req.params.task_id;
    const { status } = req.body; // Usually you just update status via drag & drop
    db.run(
        `UPDATE project_tasks SET status = ? WHERE id = ?`,
        [status, taskId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id: taskId, status });
        }
    );
});

app.delete('/api/tasks/:task_id', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const taskId = req.params.task_id;
    db.run(
        `DELETE FROM project_tasks WHERE id = ?`,
        [taskId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id: taskId, changes: this.changes });
        }
    );
});


// =======================
// ADMIN MANAGEMENT (SUPERADMIN ONLY)
// =======================
app.post('/api/admin/promote', authenticateToken, authorizeRole(['SuperAdmin']), (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    db.run(`UPDATE users SET role = 'Admin' WHERE email = ?`, [email.toLowerCase()], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ success: true, message: `User ${email} promoted to Admin` });
    });
});

app.post('/api/admin/demote', authenticateToken, authorizeRole(['SuperAdmin']), (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    db.run(`UPDATE users SET role = 'Member' WHERE email = ?`, [email.toLowerCase()], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ success: true, message: `User ${email} demoted to Member` });
    });
});




// =======================
// PIN MESSAGE ROUTES
// =======================
app.put('/api/chat/:team_name/messages/:id/pin', authenticateToken, authorizeRole(['Admin', 'SuperAdmin']), (req, res) => {
    const msgId = req.params.id;
    db.get('SELECT is_pinned FROM chat_messages WHERE id = ?', [msgId], (err, row) => {
        if (err || !row) return res.status(404).json({ error: 'Message not found' });
        const newState = row.is_pinned ? 0 : 1;
        db.run('UPDATE chat_messages SET is_pinned = ? WHERE id = ?', [newState, msgId], function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, is_pinned: newState });
        });
    });
});

app.get('/api/chat/:team_name/pinned', (req, res) => {
    const teamName = req.params.team_name;
    const query = `
        SELECT c.* FROM chat_messages c
        JOIN teams t ON c.team_id = t.id
        WHERE t.name = ? AND c.is_pinned = 1
        ORDER BY c.timestamp DESC
    `;
    db.all(query, [teamName], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ pinned: rows });
    });
});

// =======================
// LEADERBOARD ROUTE
// =======================
app.get('/api/leaderboard', (req, res) => {
    const messageQuery = `
        SELECT user_name, COUNT(*) as message_count
        FROM chat_messages
        WHERE parent_id IS NULL AND type = 'text'
        GROUP BY user_name
        ORDER BY message_count DESC
        LIMIT 20
    `;
    const wikiQuery = `
        SELECT author as user_name, COUNT(*) as wiki_count
        FROM wiki_articles
        GROUP BY author
        ORDER BY wiki_count DESC
        LIMIT 20
    `;
    const projectQuery = `
        SELECT assignee as user_name, COUNT(*) as task_count
        FROM project_tasks
        WHERE assignee IS NOT NULL AND assignee != ''
        GROUP BY assignee
        ORDER BY task_count DESC
        LIMIT 20
    `;

    const result = {};
    db.all(messageQuery, [], (err, msgRows) => {
        result.messages = err ? [] : msgRows;
        db.all(wikiQuery, [], (err, wikiRows) => {
            result.wiki = err ? [] : wikiRows;
            db.all(projectQuery, [], (err, projRows) => {
                result.projects = err ? [] : projRows;
                res.json(result);
            });
        });
    });
});

// =======================
// AI FEATURES (GEMINI)
// =======================
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const geminiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// AI Chat — conversational assistant
app.post('/api/ai/chat', async (req, res) => {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    try {
        const systemContext = `You are an AI assistant for the Enterprise AI Club — an internal platform for AI engineers and data scientists.
Help with: machine learning, Python, deep learning, data analysis, project planning, code review, debugging, README generation, and general AI/tech questions.
Keep responses concise, practical, and use markdown formatting for code blocks.`;

        const chatHistory = history.map(h => ({
            role: h.role,
            parts: [{ text: h.content }]
        }));

        // Gemini requires history to start with a 'user' role
        if (chatHistory.length > 0 && chatHistory[0].role === 'model') {
            chatHistory.shift();
        }

        const chat = geminiModel.startChat({
            history: chatHistory.length > 0 ? chatHistory : [],
            generationConfig: { maxOutputTokens: 2048 }
        });

        const result = await chat.sendMessage(`${systemContext}\n\nUser: ${message}`);
        const reply = result.response.text();
        res.json({ reply });
    } catch (err) {
        console.error('AI chat error:', err);
        res.status(500).json({ error: 'AI service unavailable. Please try again.' });
    }
});

// AI Resume Analyzer — extract skills and suggest improvements
app.post('/api/ai/analyze-resume', async (req, res) => {
    const { resume_text, file_data } = req.body;
    if (!resume_text && !file_data) return res.status(400).json({ error: 'Resume content or file required' });

    try {
        const systemPrompt = `You are an expert technical recruiter and AI/ML skills analyzer.
Analyze the provided resume (text or image/PDF) and return a structured JSON response.

Respond ONLY in this JSON format, no markdown:
{
  "name": "Extracted name or 'Not found'",
  "skills_found": ["skill1", "skill2", "..."],
  "experience_level": "Junior/Mid/Senior",
  "skill_gaps": ["missing_skill1", "missing_skill2", "..."],
  "suggestions": [
    { "title": "Learn X", "description": "Because..." },
    ...
  ],
  "overall_score": 75,
  "summary": "2-3 sentence overall assessment"
}

Focus on: Python, ML frameworks (TensorFlow, PyTorch, scikit-learn), data skills (SQL, pandas, numpy), cloud (AWS, GCP, Azure), and software engineering practices.`;

        let parts = [{ text: systemPrompt }];

        if (file_data && file_data.data && file_data.mimeType) {
            const base64Data = file_data.data.split(',')[1] || file_data.data;
            if (file_data.mimeType === 'application/msword' || file_data.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
                // Word document: parse with mammoth
                const buffer = Buffer.from(base64Data, 'base64');
                const result = await mammoth.extractRawText({ buffer });
                parts.push({ text: `Resume Content:\n---\n${result.value.substring(0, 10000)}\n---` });
                if (resume_text) parts.push({ text: `Additional context from text extraction: ${resume_text}` });
            } else {
                // Multimodal input: image or PDF
                parts.push({
                    inlineData: {
                        data: base64Data,
                        mimeType: file_data.mimeType
                    }
                });
                if (resume_text) parts.push({ text: `Additional context from text extraction: ${resume_text}` });
            }
        } else {
            // Text only input
            parts.push({ text: `Resume Content:\n---\n${resume_text.substring(0, 10000)}\n---` });
        }

        const result = await geminiModel.generateContent(parts);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const analysis = JSON.parse(jsonText);
        res.json({ analysis });
    } catch (err) {
        console.error('AI resume error:', err);
        res.status(500).json({ error: 'Could not analyze resume. ' + (err.message || '') });
    }
});
// AI Project Recommendations
app.post('/api/ai/recommendations', async (req, res) => {
    const { user_skills, user_name, projects } = req.body;

    if (!projects || projects.length === 0) {
        return res.status(400).json({ error: 'No projects provided for recommendation.' });
    }

    try {
        const systemPrompt = `You are an AI assistant matching team members to technical projects.
You must return a raw JSON object with NO markdown formatting, ONLY the JSON string.
The output must match this exact schema:
{
  "recommendations": [
    {
      "match_score": 95,
      "project_name": "Project Name",
      "project_id": 123,
      "reason": "1-2 sentence reason why this is a good fit purely based on their skills."
    }
  ]
}

Only include top 3 projects. Rank them by match_score descending.

User Name: ${user_name}
User Skills/Department: ${user_skills}

Available Projects:
${projects.map(p => `- ID: ${p.id}, Name: ${p.name}`).join('\n')}
`;

        const result = await geminiModel.generateContent(systemPrompt);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const parsed = JSON.parse(jsonText);

        res.json({ recommendations: parsed.recommendations || [] });
    } catch (err) {
        console.error('AI recommendations error:', err);
        res.status(500).json({ error: 'Could not fetch recommendations at this time.' });
    }
});

// AI Mock Interview API
app.post('/api/ai/interview', async (req, res) => {
    const { topic, difficulty, history } = req.body;

    if (!topic || !history || !Array.isArray(history)) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const systemInstruction = `You are an expert technical interviewer for a ${difficulty} level role in ${topic}.
You are conducting a strict, realistic professional mock interview.
Always stay in character. Ask ONE clear question at a time.
Wait for the candidate's response. Evaluate their answer briefly, then ask the next question.
If the candidate says "end interview" or requests to stop, give them a final score out of 10 and a brief summary of their strengths and weaknesses.
Do NOT output any json arrays. Reply using just plain text and simple markdown formatting for bold/lists.`;

        // Convert the simple { role, content } history to GenAI SDK format
        const contents = history.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

        const result = await geminiModel.generateContent({
            systemInstruction,
            contents
        });

        const reply = result.response.text();
        res.json({ reply });
    } catch (err) {
        console.error('AI mock interview error:', err);
        res.status(500).json({ error: 'Failed to generate interviewer response' });
    }
});

// AI Project Kickstart — generate description and initial tasks
app.post('/api/ai/kickstart-project', async (req, res) => {
    const { project_name } = req.body;
    if (!project_name) return res.status(400).json({ error: 'Project name required' });

    try {
        const prompt = `You are a project manager for the Enterprise AI Club.
Generate a structured JSON response for a new technical project named "${project_name}".
        
Respond ONLY in this JSON format:
{
  "description": "3-4 sentence professional project overview",
  "initial_tasks": [
    { "title": "Task Title 1", "description": "Short description" },
    { "title": "Task Title 2", "description": "Short description" }
  ]
}
Include exactly 5-7 starter tasks. Focus on AI/ML development life cycle.`;

        const result = await geminiModel.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const kickstart = JSON.parse(jsonText);
        res.json(kickstart);
    } catch (err) {
        console.error('AI Kickstart error:', err);
        res.status(500).json({ error: 'Could not kickstart project. ' + (err.message || '') });
    }
});

// AI Task Breakdown — generate a checklist for a specific task
app.post('/api/ai/breakdown-task', async (req, res) => {
    const { task_title, task_description } = req.body;
    if (!task_title) return res.status(400).json({ error: 'Task title required' });

    try {
        const prompt = `Break down this technical task into a detailed checklist of 4-6 actionable sub-tasks.
Task: ${task_title}
Description: ${task_description || 'No description provided'}

Respond ONLY with a JSON array of strings: ["Step 1", "Step 2", ...]`;

        const result = await geminiModel.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const checklist = JSON.parse(jsonText);
        res.json({ checklist });
    } catch (err) {
        console.error('AI Breakdown error:', err);
        res.status(500).json({ error: 'Could not breakdown task' });
    }
});

// AI Interview Prep — generate tailored questions based on resume analysis
app.post('/api/ai/generate-interview-prep', async (req, res) => {
    const { resume_text, analysis } = req.body;
    if (!resume_text && !analysis) return res.status(400).json({ error: 'Resume context required' });

    try {
        const context = analysis ? JSON.stringify(analysis) : resume_text;
        const prompt = `Based on this candidate's profile: ${context}
        
Generate 5 technical interview questions (focused on their specific tech stack and experience)
and 5 behavioral questions (focused on their leadership or situational examples).

Respond ONLY in this JSON format:
{
  "technical": [
    { "question": "...", "hidden_guidance": "What the interviewer is looking for" },
    ...
  ],
  "behavioral": [
    { "question": "...", "hidden_guidance": "How to structure the STAR response" },
    ...
  ]
}`;

        const result = await geminiModel.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const prep = JSON.parse(jsonText);
        res.json(prep);
    } catch (err) {
        console.error('AI Interview Prep error:', err);
        res.status(500).json({ error: 'Could not generate interview prep' });
    }
});

// AI Chat Summarizer — convert recent messages to meeting minutes
app.post('/api/ai/summarize-chat', async (req, res) => {
    const { messages, channel_name } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array required' });
    }

    try {
        const transcript = messages
            .slice(-50) // last 50 messages
            .filter(m => m.type !== 'poll' && m.content)
            .map(m => `${m.user_name}: ${m.content}`)
            .join('\n');

        const prompt = `You are a meeting notes assistant for the Enterprise AI Club.
Below is a chat transcript from the #${channel_name || 'general'} channel.

Transcript:
---
${transcript}
---

Summarize this conversation into structured meeting minutes. Respond ONLY in this JSON format, no markdown:
{
  "summary": "1-2 sentence overview",
  "topics_discussed": ["topic1", "topic2"],
  "key_decisions": ["decision1", "decision2"],
  "action_items": [
    { "task": "Do X", "owner": "Person or Team" }
  ],
  "participants": ["name1", "name2"]
}`;

        const result = await geminiModel.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonText = text.replace(/```json\n?|\n?```/g, '').trim();
        const summary = JSON.parse(jsonText);
        res.json({ summary });
    } catch (err) {
        console.error('AI summarize error:', err);
        res.status(500).json({ error: 'Could not generate summary. ' + (err.message || '') });
    }
});

// AI Mock Interviewer
app.post('/api/ai/interview', async (req, res) => {
    const { topic, difficulty, history } = req.body;

    if (!topic || !history || !Array.isArray(history)) {
        return res.status(400).json({ error: 'Topic and history array required.' });
    }

    try {
        const systemPrompt = `You are an expert technical interviewer for Enterprise AI Club.
Topic: ${topic}
Difficulty: ${difficulty || 'Intermediate'}

Your role is to conduct a mock interview.
Rules:
1. Ask exactly ONE question at a time.
2. If the user answers, evaluate their answer briefly, then ask the NEXT question.
3. Keep your responses concise and professional.
4. If the user asks for a hint, provide a small one.
5. If the user says "end interview", provide a final summary of their performance.`;

        let chatHistory = history.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

        // If this is the very first request (history only has the initial prompt/empty), 
        // we formulate the first question.
        if (chatHistory.length === 0) {
            chatHistory = [{
                role: 'user',
                parts: [{ text: `Hello! I am ready for my ${difficulty} interview on ${topic}. Please ask the first question.` }]
            }];
        }

        const chat = geminiModel.startChat({
            history: chatHistory.slice(0, -1), // Everything except the very last user message
            systemInstruction: systemPrompt
        });

        const lastMessage = chatHistory[chatHistory.length - 1].parts[0].text;
        const result = await chat.sendMessage(lastMessage);

        res.json({ reply: result.response.text() });
    } catch (err) {
        console.error('AI Interview error:', err);
        res.status(500).json({ error: 'Could not process interview response.' });
    }
});

// Get User Portfolio
app.get('/api/users/:id/portfolio', (req, res) => {
    const { id } = req.params;

    // 1. Get employee details (by email or name)
    db.get(`SELECT id, name, email, bio, skills_tags, experience_level, github_link, linkedin_link, designation FROM employees WHERE email = ? OR name = ?`, [id, id], (err, emp) => {
        if (err) return res.status(500).json({ error: 'DB Error' });
        if (!emp) return res.status(404).json({ error: 'Employee not found' });

        // 2. Get message count
        db.get(`SELECT COUNT(*) as count FROM chat_messages WHERE user_name = ?`, [emp.name], (err, msgRes) => {
            const messageCount = msgRes ? msgRes.count : 0;

            // 3. Get wiki count
            db.get(`SELECT COUNT(*) as count FROM wiki_articles WHERE author = ?`, [emp.name], (err, wikiRes) => {
                const wikiCount = wikiRes ? wikiRes.count : 0;

                // 4. Get active task count
                db.get(`SELECT COUNT(*) as count FROM project_tasks WHERE assignee = ?`, [emp.name], (err, taskRes) => {
                    const taskCount = taskRes ? taskRes.count : 0;

                    // 5. Get teams/projects they belong to
                    db.all(`
                        SELECT t.id, t.name, t.type 
                        FROM teams t
                        JOIN team_members tm ON t.id = tm.team_id
                        WHERE tm.employee_id = ?
                    `, [emp.id], (err, teams) => {
                        res.json({
                            profile: emp,
                            stats: {
                                messages: messageCount,
                                wiki: wikiCount,
                                tasks: taskCount
                            },
                            teams: teams || []
                        });
                    });
                });
            });
        });
    });
});

// GitHub Integration - Link Repo to Project
app.put('/api/projects/:id/github', (req, res) => {
    const { id } = req.params;
    const { repoUrl } = req.body;

    // Accept user/repo format or full URL, sanitize to user/repo
    let cleanRepo = repoUrl;
    if (repoUrl && repoUrl.includes('github.com/')) {
        cleanRepo = repoUrl.split('github.com/')[1].replace(/\/$/, "");
    }

    db.run(`UPDATE projects SET github_repo = ? WHERE id = ?`, [cleanRepo, id], function (err) {
        if (err) return res.status(500).json({ error: 'DB Error' });
        res.json({ success: true, repo: cleanRepo });
    });
});

// Notifications Polling Endpoint (Fallback for WebSockets)
app.get('/api/notifications', (req, res) => {
    const { email } = req.query;
    if (!email) return res.json({ notifications: [] });

    // For now, return a generic welcome notification or check for recent mentions
    // Real implementation would look at a notifications table or chat_messages for mentions
    db.all(`
        SELECT content, user_name, timestamp 
        FROM chat_messages 
        WHERE content LIKE ? 
        ORDER BY timestamp DESC LIMIT 5
    `, [`%@${email.split('@')[0]}%`], (err, mentions) => {
        if (err) return res.json({ notifications: [] });
        
        const notifications = mentions.map(m => ({
            title: `Mentioned by ${m.user_name}`,
            body: m.content.substring(0, 50) + '...',
            type: 'mention'
        }));

        res.json({ notifications });
    });
});

// GitHub Integration - Get Commits
app.get('/api/projects/:id/github', async (req, res) => {
    const { id } = req.params;
    db.get(`SELECT github_repo FROM projects WHERE id = ?`, [id], async (err, proj) => {
        if (err) return res.status(500).json({ error: 'DB Error' });
        if (!proj || !proj.github_repo) return res.json({ commits: [] });

        try {
            const githubRes = await fetch(`https://api.github.com/repos/${proj.github_repo}/commits?per_page=5`);
            if (!githubRes.ok) throw new Error('Failed to fetch from GitHub');
            const commits = await githubRes.json();

            const formatted = commits.map(c => ({
                sha: c.sha.substring(0, 7),
                message: c.commit.message,
                author: c.commit.author.name,
                date: c.commit.author.date,
                url: c.html_url
            }));

            res.json({ commits: formatted, repo: proj.github_repo });
        } catch (fetchErr) {
            console.error('GitHub fetch error:', fetchErr);
            res.status(500).json({ error: 'Could not fetch commits' });
        }
    });
});

if (!process.env.NETLIFY && !process.env.VERCEL) {
    server.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;

'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Use HTTP client (pure JS, no WASM) for Netlify/serverless compatibility.
// Falls back to local file SQLite for development when no TURSO_DATABASE_URL is set.
const isRemote = !!process.env.TURSO_DATABASE_URL;
const { createClient } = isRemote
    ? require('@libsql/client/http')
    : require('@libsql/client');

function createDb() {
    const url = process.env.TURSO_DATABASE_URL
        || ('file:' + path.resolve(__dirname, 'database.sqlite'));
    const authToken = process.env.TURSO_AUTH_TOKEN;

    const client = createClient({ url, authToken });

    const db = {
        _client: client,

        async init() {
            // Inline schema — no DROP TABLE so Turso data is always preserved.
            // fs.readFileSync doesn't work in Netlify's function bundler (file not included).
            const statements = [
                `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT DEFAULT 'Member', status TEXT DEFAULT 'Active', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
                `CREATE TABLE IF NOT EXISTS employees (id INTEGER PRIMARY KEY AUTOINCREMENT, emp_id TEXT UNIQUE NOT NULL, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT NOT NULL, bio TEXT, skills_tags TEXT, experience_level TEXT DEFAULT 'Beginner', projects_worked TEXT, github_link TEXT, linkedin_link TEXT, avatar_url TEXT, designation TEXT)`,
                `CREATE TABLE IF NOT EXISTS teams (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, description TEXT, type TEXT NOT NULL CHECK(type IN ('channel', 'card')), created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
                `CREATE TABLE IF NOT EXISTS team_members (team_id INTEGER NOT NULL, employee_id INTEGER NOT NULL, joined_at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (team_id, employee_id), FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE, FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, team_id INTEGER NOT NULL, user_name TEXT NOT NULL, content TEXT NOT NULL, parent_id INTEGER DEFAULT NULL, attachments TEXT, mentions TEXT, type TEXT DEFAULT 'text', timestamp DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS message_reactions (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id INTEGER NOT NULL, user_email TEXT NOT NULL, reaction TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, UNIQUE(message_id, user_email, reaction), FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS polls (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id INTEGER NOT NULL, question TEXT NOT NULL, is_multiple_choice BOOLEAN DEFAULT 0, FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS poll_options (id INTEGER PRIMARY KEY AUTOINCREMENT, poll_id INTEGER NOT NULL, option_text TEXT NOT NULL, FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS poll_votes (id INTEGER PRIMARY KEY AUTOINCREMENT, poll_option_id INTEGER NOT NULL, user_name TEXT NOT NULL, FOREIGN KEY (poll_option_id) REFERENCES poll_options(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT, date TEXT NOT NULL, time TEXT NOT NULL, location TEXT, created_by TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
                `CREATE TABLE IF NOT EXISTS wiki_articles (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, content TEXT NOT NULL, category TEXT DEFAULT 'General', author TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
                `CREATE TABLE IF NOT EXISTS news_feed (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, summary TEXT, source TEXT, url TEXT, category TEXT DEFAULT 'AI', published_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
                `CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, team_id INTEGER NOT NULL, name TEXT NOT NULL, description TEXT, github_repo TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS project_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, title TEXT NOT NULL, description TEXT, status TEXT DEFAULT 'todo', assignee TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS project_milestones (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, title TEXT NOT NULL, due_date DATETIME, status TEXT DEFAULT 'pending', FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE)`,
                `CREATE TABLE IF NOT EXISTS project_resources (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL, type TEXT DEFAULT 'document', FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE)`,
                `INSERT OR IGNORE INTO employees (emp_id, name, email, phone) VALUES ('EMP-1001','Aarav Sharma','aarav.sharma@company.com','+91 9876543210'),('EMP-1002','Vihaan Verma','vihaan.v@company.com','+91 9876512345'),('EMP-1003','Sneha Patel','sneha.patel@company.com','+91 9123456780'),('EMP-1004','Rahul Desai','rahul.desai@company.com','+91 9832145670'),('EMP-1005','Priya Singh','priya.singh@company.com','+91 9988776655'),('EMP-1006','Amit Kumar','amit.k@company.com','+91 9812345670'),('EMP-1007','Rohan Yadav','rohan.yadav@company.com','+91 9898989898'),('EMP-1008','Diya Rao','diya.rao@company.com','+91 9123123123'),('EMP-1009','Ananya Desai','ananya.d@company.com','+91 9876987654'),('EMP-1010','Vivaan Patel','vivaan.p@company.com','+91 9988112233'),('EMP-1011','Neha Sharma','neha.s@company.com','+91 9876543123'),('EMP-1012','Vikram Singh','vikram.singh@company.com','+91 9123456781'),('EMP-1013','Kavita Verma','kavita.v@company.com','+91 9988776650'),('EMP-1014','Arjun Rao','arjun.rao@company.com','+91 9832145671'),('EMP-1015','Pooja Yadav','pooja.yadav@company.com','+91 9123123124')`,
                // Seed teams
                `INSERT OR IGNORE INTO teams (name, description, type) VALUES ('general','General discussion channel','channel'),('customer-engagement','Customer engagement services team','channel'),('vibe-coding','Casual coding discussions','channel'),('enterprise-support','Internal enterprise support channel','channel'),('coe','Center of Excellence team','channel'),('Direct-to-Consumer','Direct-to-Consumer solutions','card'),('Business-Solutions','Business-to-Business products','card'),('End-User-Services','End-User services team','card'),('COE Products','Center of Excellence products team','card'),('IT Services','Internal IT Services team','card'),('HR Management','Human Resources team','card'),('Consulting','Internal consulting group','card'),('Helpdesk','Technical helpdesk team','card')`,
                // Seed SuperAdmin
                `INSERT OR IGNORE INTO users (email, password_hash, role) VALUES ('superadmin@aiclub.com', '$2b$10$a6LmTwT01V6Epm6BZhXbDOYU5ikO0RzyWaXfKnI039Ozwr6Y6lpjy', 'Admin')`,
                // Seed Initial Project for 'general' team (ID 1)
                `INSERT OR IGNORE INTO projects (id, team_id, name, description) VALUES (1, 1, 'Enterprise AI Platform v1.0', 'The main club project for building a generic AI workspace.')`,
                // Seed Initial Tasks for Project 1
                `INSERT OR IGNORE INTO project_tasks (project_id, title, status, assignee) VALUES 
                    (1, 'Implement Voice Assistant', 'done', 'Aarav Sharma'),
                    (1, 'White-labeling Generic Assets', 'done', 'Vihaan Verma'),
                    (1, 'Setup Turso Database', 'in_progress', 'Sneha Patel'),
                    (1, 'Add AI Project Kickstart', 'todo', 'Rahul Desai')`
            ];

            for (const stmt of statements) {
                try {
                    await client.execute(stmt);
                } catch (err) {
                    const msg = (err.message || '').toLowerCase();
                    if (!msg.includes('already exists') && !msg.includes('unique constraint')) {
                        console.error('DB init error:', (err.message || '').substring(0, 120));
                    }
                }
            }
            console.log(`Connected to ${isRemote ? 'Turso (remote)' : 'SQLite (local)'} database.`);
        },

        // db.get(sql, [params], callback(err, row))
        get(sql, params, callback) {
            if (typeof params === 'function') { callback = params; params = []; }
            client.execute({ sql, args: params || [] })
                .then(result => {
                    const row = result.rows[0];
                    callback(null, row ? Object.fromEntries(Object.entries(row)) : null);
                })
                .catch(err => callback(err));
        },

        // db.all(sql, [params], callback(err, rows))
        all(sql, params, callback) {
            if (typeof params === 'function') { callback = params; params = []; }
            client.execute({ sql, args: params || [] })
                .then(result => {
                    callback(null, result.rows.map(r => Object.fromEntries(Object.entries(r))));
                })
                .catch(err => callback(err));
        },

        // db.run(sql, [params], callback(err)) — callback's `this` has lastID & changes
        run(sql, params, callback) {
            if (typeof params === 'function') { callback = params; params = []; }
            client.execute({ sql, args: params || [] })
                .then(result => {
                    if (callback) {
                        callback.call({
                            lastID: Number(result.lastInsertRowid),
                            changes: result.rowsAffected
                        }, null);
                    }
                })
                .catch(err => { if (callback) callback.call({}, err); });
        },

        // db.exec(sql, callback(err))
        exec(sql, callback) {
            const stmts = sql
                .split(/;\s*[\r\n]+/)
                .map(s => s.trim())
                .filter(s => s.length > 0)
                .map(s => ({ sql: s }));
            if (stmts.length === 0) { if (callback) callback(null); return; }
            client.batch(stmts, 'write')
                .then(() => { if (callback) callback(null); })
                .catch(err => { if (callback) callback(err); });
        },

        // db.serialize(fn) — sqlite3 queues serial execution; here just call fn
        serialize(fn) { if (fn) fn(); },

        // db.prepare(sql) — batches run() calls, flushed on finalize()
        prepare(sql) {
            const pending = [];
            return {
                run(...args) {
                    const params = Array.isArray(args[0]) ? args[0] : args;
                    pending.push({ sql, args: params });
                },
                finalize() {
                    if (pending.length > 0) {
                        client.batch(pending, 'write').catch(console.error);
                    }
                }
            };
        }
    };

    return db;
}

module.exports = { createDb };

-- DROP existing tables for dev reset
DROP TABLE IF EXISTS project_tasks;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS news_feed;
DROP TABLE IF EXISTS wiki_articles;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS poll_votes;
DROP TABLE IF EXISTS poll_options;
DROP TABLE IF EXISTS polls;
DROP TABLE IF EXISTS message_reactions;
DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS team_members;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS users;

-- users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'Member', -- 'Admin', 'Moderator', 'Member'
    status TEXT DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- master employees table
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    emp_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    bio TEXT,
    skills_tags TEXT, -- JSON Array: '["React", "Python", "NLP"]'
    experience_level TEXT DEFAULT 'Beginner', -- Beginner, Intermediate, Advanced
    projects_worked TEXT,
    github_link TEXT,
    linkedin_link TEXT,
    avatar_url TEXT,
    designation TEXT
);

-- teams table (both channels and cards)
CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    type TEXT NOT NULL CHECK(type IN ('channel', 'card')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- team members mapping table
CREATE TABLE IF NOT EXISTS team_members (
    team_id INTEGER NOT NULL,
    employee_id INTEGER NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, employee_id),
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL,
    user_name TEXT NOT NULL, -- Simplified for prototype to avoid complex auth bindings
    content TEXT NOT NULL,
    parent_id INTEGER DEFAULT NULL,
    attachments TEXT, -- JSON arrays
    mentions TEXT, -- JSON arrays
    type TEXT DEFAULT 'text', -- 'text', 'poll', 'announcement'
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES chat_messages(id) ON DELETE CASCADE
);

-- message reactions table
CREATE TABLE IF NOT EXISTS message_reactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL,
    user_email TEXT NOT NULL,
    reaction TEXT NOT NULL, -- e.g., 'thumbs_up', 'rocket'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(message_id, user_email, reaction),
    FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE
);

-- polls tables
CREATE TABLE IF NOT EXISTS polls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id INTEGER NOT NULL,
    question TEXT NOT NULL,
    is_multiple_choice BOOLEAN DEFAULT 0,
    FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS poll_options (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id INTEGER NOT NULL,
    option_text TEXT NOT NULL,
    FOREIGN KEY (poll_id) REFERENCES polls(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS poll_votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_option_id INTEGER NOT NULL,
    user_name TEXT NOT NULL,
    FOREIGN KEY (poll_option_id) REFERENCES poll_options(id) ON DELETE CASCADE
);

-- events table
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    location TEXT,
    created_by TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- wiki articles table
CREATE TABLE IF NOT EXISTS wiki_articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    author TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- news feed table
CREATE TABLE IF NOT EXISTS news_feed (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    summary TEXT,
    source TEXT,
    url TEXT,
    category TEXT DEFAULT 'AI',
    published_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- projects table
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- project tasks (kanban)
CREATE TABLE IF NOT EXISTS project_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo', -- 'todo', 'in_progress', 'review', 'done'
    assignee TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- project milestones
CREATE TABLE IF NOT EXISTS project_milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    due_date DATETIME,
    status TEXT DEFAULT 'pending', -- 'pending', 'completed'
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- project resources (OneDrive links, canvases, docs)
CREATE TABLE IF NOT EXISTS project_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    type TEXT DEFAULT 'document', -- 'document', 'dataset', 'canvas', 'other'
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- ==========================================
-- Insert Initial Master Employees Seed Data
-- ==========================================
INSERT OR IGNORE INTO employees (emp_id, name, email, phone) VALUES 
('EMP-1001', 'Aarav Sharma', 'aarav.sharma@company.com', '+91 9876543210'),
('EMP-1002', 'Vihaan Verma', 'vihaan.v@company.com', '+91 9876512345'),
('EMP-1003', 'Sneha Patel', 'sneha.patel@company.com', '+91 9123456780'),
('EMP-1004', 'Rahul Desai', 'rahul.desai@company.com', '+91 9832145670'),
('EMP-1005', 'Priya Singh', 'priya.singh@company.com', '+91 9988776655'),
('EMP-1006', 'Amit Kumar', 'amit.k@company.com', '+91 9812345670'),
('EMP-1007', 'Rohan Yadav', 'rohan.yadav@company.com', '+91 9898989898'),
('EMP-1008', 'Diya Rao', 'diya.rao@company.com', '+91 9123123123'),
('EMP-1009', 'Ananya Desai', 'ananya.d@company.com', '+91 9876987654'),
('EMP-1010', 'Vivaan Patel', 'vivaan.p@company.com', '+91 9988112233'),
('EMP-1011', 'Neha Sharma', 'neha.s@company.com', '+91 9876543123'),
('EMP-1012', 'Vikram Singh', 'vikram.singh@company.com', '+91 9123456781'),
('EMP-1013', 'Kavita Verma', 'kavita.v@company.com', '+91 9988776650'),
('EMP-1014', 'Arjun Rao', 'arjun.rao@company.com', '+91 9832145671'),
('EMP-1015', 'Pooja Yadav', 'pooja.yadav@company.com', '+91 9123123124');

-- ==========================================
-- Insert Initial Teams Seed Data
-- ==========================================
INSERT OR IGNORE INTO teams (name, description, type) VALUES 
('general', 'General discussion channel', 'channel'),
('customer-engagement', 'Customer engagement services team', 'channel'),
('vibe-coding', 'Casual coding discussions', 'channel'),
('enterprise-support', 'Internal enterprise support channel', 'channel'),
('coe', 'Center of Excellence team', 'channel'),
('Direct-to-Consumer', 'Direct-to-Consumer solutions', 'card'),
('Business-Solutions', 'Business-to-Business products', 'card'),
('End-User-Services', 'End-User services team', 'card'),
('COE Products', 'Center of Excellence products team', 'card'),
('IT Services', 'Internal IT Services team', 'card'),
('HR Management', 'Human Resources team', 'card'),
('Consulting', 'Internal consulting group', 'card'),
('Helpdesk', 'Technical helpdesk team', 'card');

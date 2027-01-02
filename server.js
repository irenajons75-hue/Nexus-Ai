const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'snapwave_jwt_secret';

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Initialize SQLite DB
const db = new sqlite3.Database('./snapwave.db', (err) => {
    if (err) console.error('DB Error:', err.message);
    else console.log('Connected to SQLite database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        isAdmin INTEGER DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER,
        content TEXT,
        mediaUrl TEXT,
        audience TEXT DEFAULT 'Public',
        location TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(userId) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS likes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER,
        postId INTEGER,
        UNIQUE(userId, postId)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER,
        postId INTEGER,
        content TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(userId) REFERENCES users(id),
        FOREIGN KEY(postId) REFERENCES posts(id)
    )`);

    // Seed admin user if not exists
    db.get(`SELECT * FROM users WHERE email = ?`, ['admin@snapwave.app'], async (err, row) => {
        if (!row) {
            const hashed = await bcrypt.hash('admin123', 10);
            db.run(`INSERT INTO users (name, username, email, password, isAdmin) VALUES (?, ?, ?, ?, ?)`,
                ['SnapWave Admin', 'admin', 'admin@snapwave.app', hashed, 1]);
        }
    });
});

// Middleware auth
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access token required' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token' });
        req.user = user;
        next();
    });
}

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (name, username, email, password) VALUES (?, ?, ?, ?)`,
            [name, username, email, hashedPassword], function(err) {
                if (err) return res.status(400).json({ error: 'Username or email already exists' });
                const userId = this.lastID;
                const token = jwt.sign({ id: userId, email, name, username, isAdmin: 0 }, JWT_SECRET);
                res.json({ token, user: { id: userId, name, username, email, isAdmin: 0 } });
            });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err || !user) return res.status(400).json({ error: 'Invalid email or password' });

        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ error: 'Invalid email or password' });

        const token = jwt.sign({ id: user.id, email: user.email, name: user.name, username: user.username, isAdmin: user.isAdmin }, JWT_SECRET);
        res.json({ token, user: { id: user.id, name: user.name, username: user.username, email: user.email, isAdmin: user.isAdmin } });
    });
});

// Posts API
app.get('/api/posts', authenticateToken, (req, res) => {
    const query = `
        SELECT p.*, u.name as authorName, u.username as authorUsername,
        (SELECT COUNT(*) FROM likes l WHERE l.postId = p.id) as likesCount,
        (SELECT COUNT(*) FROM comments c WHERE c.postId = p.id) as commentsCount,
        (SELECT COUNT(*) FROM likes l WHERE l.postId = p.id AND l.userId = ?) as isLiked
        FROM posts p
        JOIN users u ON p.userId = u.id
        ORDER BY p.createdAt DESC
    `;
    db.all(query, [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/posts', authenticateToken, (req, res) => {
    const { content, mediaUrl, audience, location } = req.body;
    db.run(`INSERT INTO posts (userId, content, mediaUrl, audience, location) VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, content, mediaUrl, audience || 'Public', location], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            const postId = this.lastID;
            db.get(`SELECT p.*, u.name as authorName, u.username as authorUsername FROM posts p JOIN users u ON p.userId = u.id WHERE p.id = ?`,
                [postId], (err, row) => {
                    if (err) return res.status(500).json({ error: err.message });
                    res.json({ ...row, likesCount: 0, commentsCount: 0, isLiked: 0 });
                });
        });
});

app.post('/api/posts/:id/like', authenticateToken, (req, res) => {
    const postId = req.params.id;
    const userId = req.user.id;

    db.get(`SELECT * FROM likes WHERE userId = ? AND postId = ?`, [userId, postId], (err, row) => {
        if (row) {
            db.run(`DELETE FROM likes WHERE userId = ? AND postId = ?`, [userId, postId], () => {
                db.get(`SELECT COUNT(*) as count FROM likes WHERE postId = ?`, [postId], (err, countRow) => {
                    res.json({ isLiked: 0, likesCount: countRow.count });
                });
            });
        } else {
            db.run(`INSERT INTO likes (userId, postId) VALUES (?, ?)`, [userId, postId], () => {
                db.get(`SELECT COUNT(*) as count FROM likes WHERE postId = ?`, [postId], (err, countRow) => {
                    res.json({ isLiked: 1, likesCount: countRow.count });
                });
            });
        }
    });
});

app.get('/api/posts/:id/comments', authenticateToken, (req, res) => {
    const postId = req.params.id;
    db.all(`SELECT c.*, u.name as authorName, u.username as authorUsername FROM comments c JOIN users u ON c.userId = u.id WHERE c.postId = ? ORDER BY c.createdAt ASC`,
        [postId], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        });
});

app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
    const postId = req.params.id;
    const { content } = req.body;
    db.run(`INSERT INTO comments (userId, postId, content) VALUES (?, ?, ?)`,
        [req.user.id, postId, content], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, commentId: this.lastID });
        });
});

app.get('/api/users/suggested', authenticateToken, (req, res) => {
    db.all(`SELECT id, name, username FROM users WHERE id != ? LIMIT 5`, [req.user.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/api/admin/stats', authenticateToken, (req, res) => {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Access denied' });
    db.get(`SELECT COUNT(*) as totalUsers FROM users`, (err, userRow) => {
        db.get(`SELECT COUNT(*) as totalPosts FROM posts`, (err2, postRow) => {
            res.json({ totalUsers: userRow.totalUsers, totalPosts: postRow.totalPosts });
        });
    });
});

app.listen(PORT, () => {
    console.log(`SnapWave server running on port ${PORT}`);
});
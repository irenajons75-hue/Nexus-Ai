const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'snapwave_secret_key';

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Initialize SQLite Database
const db = new sqlite3.Database('./snapwave.db', (err) => {
    if (err) console.error('Database connection error:', err.message);
    else console.log('Connected to SQLite database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        avatar TEXT,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        content TEXT,
        media_url TEXT,
        audience TEXT DEFAULT 'public',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS likes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        post_id INTEGER,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(post_id) REFERENCES posts(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        post_id INTEGER,
        comment TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(post_id) REFERENCES posts(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS follows (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        follower_id INTEGER,
        following_id INTEGER,
        FOREIGN KEY(follower_id) REFERENCES users(id),
        FOREIGN KEY(following_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        actor_id INTEGER,
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(actor_id) REFERENCES users(id)
    )`);
});

// Middleware for JWT authentication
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

// AUTH ENDPOINTS
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, username, email, password } = req.body;
        if (!name || !username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const avatar = `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 100000)}?w=200`;

        db.run(`INSERT INTO users (name, username, email, password, avatar) VALUES (?, ?, ?, ?, ?)`,
            [name, username, email, hashedPassword, avatar],
            function(err) {
                if (err) return res.status(400).json({ error: 'Username or email already exists' });
                const userId = this.lastID;
                const user = { id: userId, name, username, email, avatar, role: 'user' };
                const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
                res.json({ token, user });
            }
        );
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err || !user) return res.status(400).json({ error: 'Invalid email or password' });
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ error: 'Invalid email or password' });

        const userData = { id: user.id, name: user.name, username: user.username, email: user.email, avatar: user.avatar, role: user.role };
        const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: userData });
    });
});

// POSTS ENDPOINTS
app.get('/api/posts', authenticateToken, (req, res) => {
    const query = `
        SELECT p.*, u.name, u.username, u.avatar,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likesCount,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as isLiked,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as commentsCount
        FROM posts p JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC
    `;
    db.all(query, [req.user.id], (err, posts) => {
        if (err) return res.status(500).json({ error: err.message });

        db.all(`SELECT id, name, username, avatar FROM users WHERE id != ? LIMIT 5`, [req.user.id], (err2, suggestedUsers) => {
            res.json({ posts, suggestedUsers: suggestedUsers || [] });
        });
    });
});

app.post('/api/posts', authenticateToken, (req, res) => {
    const { content, media_url, audience } = req.body;
    db.run(`INSERT INTO posts (user_id, content, media_url, audience) VALUES (?, ?, ?, ?)`,
        [req.user.id, content, media_url, audience || 'public'],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            const postId = this.lastID;
            db.get(`SELECT p.*, u.name, u.username, u.avatar FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?`,
                [postId], (err, post) => {
                    res.json({ post: { ...post, likesCount: 0, commentsCount: 0, isLiked: 0 } });
                }
            );
        }
    );
});

app.post('/api/posts/:id/like', authenticateToken, (req, res) => {
    const postId = req.params.id;
    db.get(`SELECT * FROM likes WHERE user_id = ? AND post_id = ?`, [req.user.id, postId], (err, row) => {
        if (row) {
            db.run(`DELETE FROM likes WHERE user_id = ? AND post_id = ?`, [req.user.id, postId], () => {
                db.get(`SELECT COUNT(*) as count FROM likes WHERE post_id = ?`, [postId], (err, result) => {
                    res.json({ liked: false, likesCount: result.count });
                });
            });
        } else {
            db.run(`INSERT INTO likes (user_id, post_id) VALUES (?, ?)`, [req.user.id, postId], () => {
                db.get(`SELECT COUNT(*) as count FROM likes WHERE post_id = ?`, [postId], (err, result) => {
                    res.json({ liked: true, likesCount: result.count });
                });
            });
        }
    });
});

app.post('/api/posts/:id/comment', authenticateToken, (req, res) => {
    const postId = req.params.id;
    const { comment } = req.body;
    db.run(`INSERT INTO comments (user_id, post_id, comment) VALUES (?, ?, ?)`, [req.user.id, postId, comment], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ comment: { id: this.lastID, username: req.user.username, comment } });
    });
});

// EXPLORE ENDPOINT
app.get('/api/explore', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM posts WHERE media_url IS NOT NULL ORDER BY created_at DESC LIMIT 30`, (err, posts) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ posts });
    });
});

// NOTIFICATIONS
app.get('/api/notifications', authenticateToken, (req, res) => {
    db.all(`SELECT n.*, u.username as actor_username FROM notifications n JOIN users u ON n.actor_id = u.id WHERE n.user_id = ? ORDER BY n.created_at DESC`,
        [req.user.id], (err, notifications) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ notifications: notifications || [] });
        }
    );
});

// FOLLOW ENDPOINT
app.post('/api/users/:id/follow', authenticateToken, (req, res) => {
    const followingId = req.params.id;
    db.run(`INSERT INTO follows (follower_id, following_id) VALUES (?, ?)`, [req.user.id, followingId], (err) => {
        if (err) return res.status(400).json({ error: 'Already following or invalid' });
        res.json({ success: true });
    });
});

// ADMIN STATS
app.get('/api/admin/stats', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    db.get(`SELECT COUNT(*) as count FROM users`, (err, usersResult) => {
        db.get(`SELECT COUNT(*) as count FROM posts`, (err2, postsResult) => {
            res.json({ totalUsers: usersResult.count, totalPosts: postsResult.count });
        });
    });
});

app.listen(PORT, () => {
    console.log(`SnapWave backend running on port ${PORT}`);
});
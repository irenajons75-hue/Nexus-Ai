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

// Create Tables
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        avatar TEXT DEFAULT 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        bio TEXT DEFAULT 'Riding the SnapWave 🌊',
        followers_count INTEGER DEFAULT 0,
        following_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        content TEXT,
        media TEXT,
        likes_count INTEGER DEFAULT 0,
        comments_count INTEGER DEFAULT 0,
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
        post_id INTEGER,
        user_id INTEGER,
        text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(post_id) REFERENCES posts(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_id INTEGER,
        receiver_id INTEGER,
        text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(sender_id) REFERENCES users(id),
        FOREIGN KEY(receiver_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS reels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        caption TEXT,
        video_url TEXT,
        likes_count INTEGER DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        actor_id INTEGER,
        type TEXT,
        message TEXT,
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(actor_id) REFERENCES users(id)
    )`);

    // Seed initial demo data if empty
    db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (row.count === 0) {
            const hash = bcrypt.hashSync('password123', 8);
            db.run(`INSERT INTO users (name, username, email, password, avatar, bio) VALUES (?, ?, ?, ?, ?, ?)`,
                ['Amina Bello', 'amina_dev', 'amina@snapwave.com', hash, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Full-stack developer & tech enthusiast 🚀']);
            db.run(`INSERT INTO users (name, username, email, password, avatar, bio) VALUES (?, ?, ?, ?, ?, ?)`,
                ['Chidi Okafor', 'chidi_designs', 'chidi@snapwave.com', hash, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'UI/UX Designer in Lagos 🎨']);
            
            db.run(`INSERT INTO posts (user_id, content, media, likes_count, comments_count) VALUES (?, ?, ?, ?, ?)`,
                [1, 'Just deployed my first full-stack application on SnapWave! The vibes here are immaculate 🚀🌊', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600', 14, 2]);
            db.run(`INSERT INTO posts (user_id, content, media, likes_count, comments_count) VALUES (?, ?, ?, ?, ?)`,
                [2, 'Catching the sunset at Tarkwa Bay. Lagos never stops inspiring! 🌅✨', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600', 38, 5]);

            db.run(`INSERT INTO reels (user_id, caption, video_url, likes_count) VALUES (?, ?, ?, ?)`,
                [2, 'Lagos weekend energy is unmatched! 🇳🇬🔥 #SnapWave', 'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-sign-lights-41695-large.mp4', 120]);
            
            console.log('✨ Seeded initial real data into database.');
        }
    });
});

// Auth Middleware
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Failed to authenticate token' });
        req.userId = decoded.id;
        next();
    });
}

// --- AUTH ROUTES ---
app.post('/api/auth/register', (req, res) => {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password) {
        return res.status(400).json({ error: 'Please fill all required fields' });
    }
    const hashedPassword = bcrypt.hashSync(password, 8);
    db.run(`INSERT INTO users (name, username, email, password) VALUES (?, ?, ?, ?)`,
        [name, username, email, hashedPassword], function(err) {
            if (err) return res.status(400).json({ error: 'Username or email already exists' });
            const token = jwt.sign({ id: this.lastID }, JWT_SECRET, { expiresIn: '7d' });
            db.get(`SELECT id, name, username, email, avatar, bio, followers_count, following_count FROM users WHERE id = ?`, [this.lastID], (err, user) => {
                res.json({ token, user });
            });
        });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
        if (err || !user) return res.status(400).json({ error: 'Invalid email or password' });
        const isValid = bcrypt.compareSync(password, user.password);
        if (!isValid) return res.status(400).json({ error: 'Invalid email or password' });
        
        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
        const { password: _, ...userData } = user;
        res.json({ token, user: userData });
    });
});

// --- POSTS ROUTES ---
app.get('/api/posts', verifyToken, (req, res) => {
    const query = `
        SELECT posts.*, users.name, users.username, users.avatar,
        (SELECT COUNT(*) FROM likes WHERE likes.post_id = posts.id AND likes.user_id = ?) as isLiked
        FROM posts
        JOIN users ON posts.user_id = users.id
        ORDER BY posts.created_at DESC
    `;
    db.all(query, [req.userId], (err, posts) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(posts);
    });
});

app.post('/api/posts', verifyToken, (req, res) => {
    const { content, media } = req.body;
    if (!content && !media) return res.status(400).json({ error: 'Post cannot be empty' });
    
    db.run(`INSERT INTO posts (user_id, content, media) VALUES (?, ?, ?)`, [req.userId, content, media], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        const postId = this.lastID;
        db.get(`
            SELECT posts.*, users.name, users.username, users.avatar, 0 as isLiked
            FROM posts JOIN users ON posts.user_id = users.id WHERE posts.id = ?
        `, [postId], (err, post) => {
            res.json(post);
        });
    });
});

app.post('/api/posts/:id/like', verifyToken, (req, res) => {
    const postId = req.params.id;
    db.get(`SELECT * FROM likes WHERE user_id = ? AND post_id = ?`, [req.userId, postId], (err, row) => {
        if (row) {
            db.run(`DELETE FROM likes WHERE user_id = ? AND post_id = ?`, [req.userId, postId]);
            db.run(`UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?`, [postId], () => {
                res.json({ liked: false });
            });
        } else {
            db.run(`INSERT INTO likes (user_id, post_id) VALUES (?, ?)`, [req.userId, postId]);
            db.run(`UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?`, [postId], () => {
                res.json({ liked: true });
            });
        }
    });
});

// --- COMMENTS ---
app.get('/api/posts/:id/comments', verifyToken, (req, res) => {
    const postId = req.params.id;
    db.all(`
        SELECT comments.*, users.name, users.username, users.avatar
        FROM comments JOIN users ON comments.user_id = users.id
        WHERE comments.post_id = ? ORDER BY comments.created_at ASC
    `, [postId], (err, comments) => {
        res.json(comments);
    });
});

app.post('/api/posts/:id/comments', verifyToken, (req, res) => {
    const postId = req.params.id;
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Comment cannot be empty' });

    db.run(`INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)`, [postId, req.userId, text], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        const commentId = this.lastID;
        db.run(`UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?`, [postId]);
        db.get(`
            SELECT comments.*, users.name, users.username, users.avatar
            FROM comments JOIN users ON comments.user_id = users.id WHERE comments.id = ?
        `, [commentId], (err, comment) => {
            res.json(comment);
        });
    });
});

// --- REELS ---
app.get('/api/reels', verifyToken, (req, res) => {
    db.all(`
        SELECT reels.*, users.name, users.username, users.avatar
        FROM reels JOIN users ON reels.user_id = users.id
        ORDER BY reels.created_at DESC
    `, [], (err, reels) => {
        res.json(reels);
    });
});

// --- MESSAGES ---
app.get('/api/messages/users', verifyToken, (req, res) => {
    db.all(`SELECT id, name, username, avatar FROM users WHERE id != ?`, [req.userId], (err, users) => {
        res.json(users);
    });
});

app.get('/api/messages/:userId', verifyToken, (req, res) => {
    const otherId = req.params.userId;
    db.all(`
        SELECT * FROM messages 
        WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
        ORDER BY created_at ASC
    `, [req.userId, otherId, otherId, req.userId], (err, messages) => {
        res.json(messages);
    });
});

app.post('/api/messages', verifyToken, (req, res) => {
    const { receiver_id, text } = req.body;
    if (!text) return res.status(400).json({ error: 'Message cannot be empty' });
    db.run(`INSERT INTO messages (sender_id, receiver_id, text) VALUES (?, ?, ?)`, [req.userId, receiver_id, text], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        db.get(`SELECT * FROM messages WHERE id = ?`, [this.lastID], (err, msg) => {
            res.json(msg);
        });
    });
});

// --- SEARCH & SUGGESTIONS ---
app.get('/api/users/suggested', verifyToken, (req, res) => {
    db.all(`SELECT id, name, username, avatar, bio FROM users WHERE id != ? LIMIT 5`, [req.userId], (err, users) => {
        res.json(users);
    });
});

app.listen(PORT, () => {
    console.log(`🚀 SnapWave server running on http://localhost:${PORT}`);
});
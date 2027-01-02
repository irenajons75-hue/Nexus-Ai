const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'snapwave_dev_secret_key';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// SQLite Database Setup
const db = new sqlite3.Database(':memory:', (err) => {
    if (err) console.error('Database connection error:', err.message);
    else console.log('Connected to in-memory SQLite database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        avatar TEXT,
        bio TEXT,
        location TEXT,
        followers INTEGER DEFAULT 0,
        following INTEGER DEFAULT 0,
        isAdmin BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        caption TEXT,
        image TEXT,
        video TEXT,
        likes_count INTEGER DEFAULT 0,
        comments_count INTEGER DEFAULT 0,
        shares_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER,
        user_id INTEGER,
        text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(post_id) REFERENCES posts(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        actor_id INTEGER,
        type TEXT,
        message TEXT,
        is_read BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(actor_id) REFERENCES users(id)
    )`);

    // Seed Admin & Demo Data
    const hashedPassword = bcrypt.hashSync('password123', 8);
    db.run(`INSERT INTO users (name, username, email, password, avatar, bio, location, followers, following, isAdmin) 
        VALUES ('Nexus Admin', 'admin', 'admin@snapwave.io', ?, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Official SnapWave Administrator & Wave Rider.', 'Lagos, NG', 1250, 340, 1)`,
        [hashedPassword]
    );
    db.run(`INSERT INTO users (name, username, email, password, avatar, bio, location, followers, following) 
        VALUES ('Amaka Johnson', 'amaka_j', 'amaka@snapwave.io', ?, 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', 'Frontend dev & UI designer. Loving the tech wave 🌊', 'Abuja, NG', 430, 180)`,
        [hashedPassword]
    );
    db.run(`INSERT INTO users (name, username, email, password, avatar, bio, location, followers, following) 
        VALUES ('Tunde Bakare', 'tundeb', 'tunde@snapwave.io', ?, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 'Crypto, Tech & Afrobeats enthusiast.', 'Lagos, NG', 890, 410)`,
        [hashedPassword]
    );

    db.run(`INSERT INTO posts (user_id, caption, image, likes_count, comments_count) VALUES (2, 'Just caught the golden hour wave in Lekki! 🌅✨ #Lagos #Sunset', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600', 42, 5)`);
    db.run(`INSERT INTO posts (user_id, caption, image, likes_count, comments_count) VALUES (3, 'Building the future of social web applications. Clean code only. 💻🚀 #Coding #WebDev', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600', 128, 14)`);
});

// Auth Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access token required' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token' });
        req.user = user;
        next();
    });
};

// Routes
app.post('/api/auth/register', (req, res) => {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    const hashedPassword = bcrypt.hashSync(password, 8);
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;

    db.run(`INSERT INTO users (name, username, email, password, avatar, bio, location) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, username, email, hashedPassword, avatar, 'New SnapWave user exploring the digital ocean 🌊', 'Global'],
        function(err) {
            if (err) return res.status(400).json({ error: 'Username or Email already exists' });
            const token = jwt.sign({ id: this.lastID, username, isAdmin: 0 }, JWT_SECRET, { expiresIn: '7d' });
            res.json({ token, user: { id: this.lastID, name, username, email, avatar, bio: 'New SnapWave user exploring the digital ocean 🌊', location: 'Global', isAdmin: 0 } });
        }
    );
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
        if (err || !user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        const token = jwt.sign({ id: user.id, username: user.username, isAdmin: user.isAdmin }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, name: user.name, username: user.username, email: user.email, avatar: user.avatar, bio: user.bio, location: user.location, followers: user.followers, following: user.following, isAdmin: user.isAdmin } });
    });
});

app.get('/api/posts', authenticateToken, (req, res) => {
    const query = `
        SELECT posts.*, users.name, users.username, users.avatar 
        FROM posts 
        JOIN users ON posts.user_id = users.id 
        ORDER BY posts.created_at DESC
    `;
    db.all(query, [], (err, posts) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(posts);
    });
});

app.post('/api/posts', authenticateToken, (req, res) => {
    const { caption, image, video } = req.body;
    db.run(`INSERT INTO posts (user_id, caption, image, video) VALUES (?, ?, ?, ?)`,
        [req.user.id, caption, image || null, video || null],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            db.get(`SELECT posts.*, users.name, users.username, users.avatar FROM posts JOIN users ON posts.user_id = users.id WHERE posts.id = ?`,
                [this.lastID], (err, post) => {
                    res.json(post);
                }
            );
        }
    );
});

app.post('/api/posts/:id/like', authenticateToken, (req, res) => {
    const postId = req.params.id;
    db.run(`UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?`, [postId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        db.get(`SELECT likes_count FROM posts WHERE id = ?`, [postId], (err, row) => {
            res.json({ likes_count: row.likes_count });
        });
    });
});

app.get('/api/posts/:id/comments', authenticateToken, (req, res) => {
    const postId = req.params.id;
    const query = `
        SELECT comments.*, users.name, users.username, users.avatar 
        FROM comments 
        JOIN users ON comments.user_id = users.id 
        WHERE comments.post_id = ? 
        ORDER BY comments.created_at ASC
    `;
    db.all(query, [postId], (err, comments) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(comments);
    });
});

app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
    const postId = req.params.id;
    const { text } = req.body;
    db.run(`INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)`, [postId, req.user.id, text], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        db.run(`UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?`, [postId]);
        db.get(`SELECT comments.*, users.name, users.username, users.avatar FROM comments JOIN users ON comments.user_id = users.id WHERE comments.id = ?`,
            [this.lastID], (err, comment) => {
                res.json(comment);
            }
        );
    });
});

app.get('/api/users/suggested', authenticateToken, (req, res) => {
    db.all(`SELECT id, name, username, avatar, bio FROM users WHERE id != ? LIMIT 5`, [req.user.id], (err, users) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(users);
    });
});

app.get('/api/admin/stats', authenticateToken, (req, res) => {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin access required' });
    db.get(`SELECT (SELECT COUNT(*) FROM users) as users_count, (SELECT COUNT(*) FROM posts) as posts_count`, (err, stats) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(stats);
    });
});

app.listen(PORT, () => {
    console.log(`SnapWave server running on http://localhost:${PORT}`);
});
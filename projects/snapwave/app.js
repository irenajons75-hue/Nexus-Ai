const API_URL = '/api';

// State management
let state = {
    token: localStorage.getItem('snapwave_token') || null,
    user: JSON.parse(localStorage.getItem('snapwave_user') || 'null'),
    currentView: 'home',
    posts: [],
    suggestedUsers: []
};

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    if (!state.token || !state.user) {
        renderAuthView();
    } else {
        renderMainApp();
    }
}

// Render Authentication View
function renderAuthView(isRegister = false) {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="auth-container">
            <div class="logo-container" style="font-size: 32px; margin-bottom: 24px;">
                🌊 SnapWave
            </div>
            <div class="auth-card">
                <h2 style="margin-bottom: 8px; font-size: 22px;">${isRegister ? 'Create Account' : 'Welcome Back'}</h2>
                <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 24px;">Ride the wave. Share your moment.</p>
                
                <form id="auth-form" onsubmit="handleAuthSubmit(event, ${isRegister})">
                    ${isRegister ? `
                        <div style="margin-bottom: 16px;">
                            <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Full Name</label>
                            <input type="text" id="name" class="input-field" placeholder="John Doe" required />
                        </div>
                        <div style="margin-bottom: 16px;">
                            <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Username</label>
                            <input type="text" id="username" class="input-field" placeholder="johndoe" required />
                        </div>
                    ` : ''}
                    <div style="margin-bottom: 16px;">
                        <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Email Address</label>
                        <input type="email" id="email" class="input-field" placeholder="name@example.com" required />
                    </div>
                    <div style="margin-bottom: 24px;">
                        <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Password</label>
                        <input type="password" id="password" class="input-field" placeholder="••••••••" required />
                    </div>
                    <button type="submit" class="btn-primary" style="width: 100%; padding: 14px; margin-bottom: 16px;">
                        ${isRegister ? 'Sign Up' : 'Log In'}
                    </button>
                </form>

                <div style="text-align: center; font-size: 14px; color: var(--text-secondary);">
                    ${isRegister ? 'Already have an account?' : "Don't have an account?"}
                    <button onclick="renderAuthView(${!isRegister})" style="background: none; color: var(--accent-cyan); font-weight: 600; margin-left: 6px;">
                        ${isRegister ? 'Log In' : 'Sign Up'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

async function handleAuthSubmit(e, isRegister) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const name = isRegister ? document.getElementById('name').value : null;
    const username = isRegister ? document.getElementById('username').value : null;

    const endpoint = isRegister ? `${API_URL}/auth/register` : `${API_URL}/auth/login`;
    const payload = isRegister ? { name, username, email, password } : { email, password };

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Authentication failed');

        localStorage.setItem('snapwave_token', data.token);
        localStorage.setItem('snapwave_user', JSON.stringify(data.user));
        state.token = data.token;
        state.user = data.user;
        renderMainApp();
    } catch (err) {
        alert(err.message);
    }
}

// Render Main App Shell
function renderMainApp() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <!-- Desktop Sidebar -->
        <aside class="app-sidebar">
            <div class="logo-container">🌊 SnapWave</div>
            <nav class="nav-links">
                <a href="#" onclick="switchView('home')" class="nav-link ${state.currentView === 'home' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg> Home
                </a>
                <a href="#" onclick="switchView('explore')" class="nav-link ${state.currentView === 'explore' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg> Explore
                </a>
                <a href="#" onclick="switchView('reels')" class="nav-link ${state.currentView === 'reels' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg> Reels
                </a>
                <a href="#" onclick="switchView('messages')" class="nav-link ${state.currentView === 'messages' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg> Messages
                </a>
                <a href="#" onclick="switchView('notifications')" class="nav-link ${state.currentView === 'notifications' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/></svg> Notifications
                </a>
                <a href="#" onclick="switchView('profile')" class="nav-link ${state.currentView === 'profile' ? 'active' : ''}">
                    <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg> Profile
                </a>
                ${state.user.isAdmin ? `
                    <a href="#" onclick="switchView('admin')" class="nav-link ${state.currentView === 'admin' ? 'active' : ''}">
                        <svg viewBox="0 0 24 24"><path d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.03 2.18 13.84 2 13.6 2h-4c-.24 0-.43.18-.47.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.04.24.23.42.47.42h4c.24 0 .43-.18.47-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z"/></svg> Admin Dashboard
                    </a>
                ` : ''}
            </nav>
            <button onclick="logout()" style="background: var(--bg-card); color: var(--danger); padding: 12px; border-radius: var(--radius-md); font-weight: 600; width: 100%;">Log Out</button>
        </aside>

        <!-- Main Content Area -->
        <main class="app-main" id="main-content">
            <!-- Dynamic view injected here -->
        </main>

        <!-- Right Panel (Desktop) -->
        <aside class="app-right-panel">
            <div style="background: var(--bg-card); border-radius: var(--radius-md); padding: 16px; margin-bottom: 20px;">
                <h3 style="font-size: 16px; margin-bottom: 12px;">Suggested Waves</h3>
                <div id="suggested-users-list">Loading...</div>
            </div>
        </aside>

        <!-- Mobile Bottom Navigation -->
        <nav class="mobile-nav">
            <a href="#" onclick="switchView('home')" class="mobile-nav-item ${state.currentView === 'home' ? 'active' : ''}">
                <svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg> Home
            </a>
            <a href="#" onclick="switchView('explore')" class="mobile-nav-item ${state.currentView === 'explore' ? 'active' : ''}">
                <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg> Explore
            </a>
            <a href="#" onclick="switchView('reels')" class="mobile-nav-item ${state.currentView === 'reels' ? 'active' : ''}">
                <svg viewBox="0 0 24 24"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg> Reels
            </a>
            <a href="#" onclick="switchView('messages')" class="mobile-nav-item ${state.currentView === 'messages' ? 'active' : ''}">
                <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg> Messages
            </a>
            <a href="#" onclick="switchView('profile')" class="mobile-nav-item ${state.currentView === 'profile' ? 'active' : ''}">
                <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg> Profile
            </a>
        </nav>
    `;
    loadView(state.currentView);
    loadSuggestedUsers();
}

function switchView(view) {
    state.currentView = view;
    loadView(view);
    // Update active nav styles
    document.querySelectorAll('.nav-link, .mobile-nav-item').forEach(el => el.classList.remove('active'));
}

async function loadView(view) {
    const main = document.getElementById('main-content');
    if (view === 'home') {
        main.innerHTML = `
            <div class="top-header">
                <div style="font-weight: 800; font-size: 18px; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">🌊 SnapWave</div>
                <div class="flex gap-3">
                    <button onclick="switchView('notifications')" style="background: none; color: white;"><svg style="width:20px;height:20px;fill:currentColor;" viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/></svg></button>
                    <button onclick="switchView('messages')" style="background: none; color: white;"><svg style="width:20px;height:20px;fill:currentColor;" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg></button>
                </div>
            </div>

            <!-- Stories row -->
            <div class="stories-container">
                <div class="story-card">
                    <div class="story-ring" style="background: var(--border-color); display: flex; align-items: center; justify-content: center;">
                        <img src="${state.user.avatar}" class="story-img" />
                    </div>
                    <span class="story-name">Your Story</span>
                </div>
                <div class="story-card">
                    <div class="story-ring"><img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150" class="story-img" /></div>
                    <span class="story-name">Amaka J</span>
                </div>
                <div class="story-card">
                    <div class="story-ring"><img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150" class="story-img" /></div>
                    <span class="story-name">Tunde B</span>
                </div>
            </div>

            <!-- Create Post Box -->
            <div style="padding: 16px 20px; border-bottom: 1px solid var(--border-color);">
                <form onsubmit="handleCreatePost(event)">
                    <div class="flex gap-3 items-center" style="margin-bottom: 12px;">
                        <img src="${state.user.avatar}" class="avatar-md" />
                        <input type="text" id="post-caption" class="input-field" placeholder="What's on your wave today?" required />
                    </div>
                    <div class="flex justify-between items-center">
                        <input type="text" id="post-image" class="input-field" placeholder="Image URL (optional)" style="flex: 1; margin-right: 12px; padding: 8px 12px;" />
                        <button type="submit" class="btn-primary" style="padding: 8px 16px;">Wave It</button>
                    </div>
                </form>
            </div>

            <!-- Feed Posts -->
            <div id="feed-posts" style="padding: 12px 16px;">
                Loading feed...
            </div>
        `;
        loadPosts();
    } else if (view === 'explore') {
        main.innerHTML = `
            <div style="padding: 20px;">
                <h2 style="margin-bottom: 16px;">Explore Waves</h2>
                <input type="text" class="input-field" placeholder="Search hashtags, users, posts..." style="margin-bottom: 20px;" />
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
                    <img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400" style="width:100%; height:180px; object-fit:cover; border-radius:var(--radius-md);" />
                    <img src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400" style="width:100%; height:180px; object-fit:cover; border-radius:var(--radius-md);" />
                    <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400" style="width:100%; height:180px; object-fit:cover; border-radius:var(--radius-md);" />
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400" style="width:100%; height:180px; object-fit:cover; border-radius:var(--radius-md);" />
                </div>
            </div>
        `;
    } else if (view === 'reels') {
        main.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 85vh; padding: 20px; text-align: center;">
                <div style="background: var(--bg-card); padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 360px; border: 1px solid var(--border-color);">
                    <svg style="width:48px;height:48px;fill:var(--accent-cyan);margin-bottom:16px;" viewBox="0 0 24 24"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg>
                    <h3>SnapWave Reels</h3>
                    <p style="color: var(--text-secondary); font-size: 14px; margin-top: 8px;">Swipe vertical video stream coming right up!</p>
                </div>
            </div>
        `;
    } else if (view === 'messages') {
        main.innerHTML = `
            <div style="padding: 20px;">
                <h2 style="margin-bottom: 16px;">Messages</h2>
                <div class="flex gap-3 items-center" style="background: var(--bg-card); padding: 12px 16px; border-radius: var(--radius-md); margin-bottom: 12px;">
                    <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150" class="avatar-md" />
                    <div style="flex:1;">
                        <div class="flex justify-between"><h4>Amaka Johnson</h4><span style="font-size:11px;color:var(--text-secondary);">10:42 AM</span></div>
                        <p style="font-size:13px;color:var(--text-secondary);margin-top:2px;">Check out the latest pull request! 🚀</p>
                    </div>
                </div>
            </div>
        `;
    } else if (view === 'notifications') {
        main.innerHTML = `
            <div style="padding: 20px;">
                <h2 style="margin-bottom: 16px;">Notifications</h2>
                <div class="flex gap-3 items-center" style="background: var(--bg-card); padding: 12px 16px; border-radius: var(--radius-md); margin-bottom: 12px;">
                    <div style="width:10px;height:10px;background:var(--accent-cyan);border-radius:50%;"></div>
                    <p style="font-size:14px; flex:1;"><strong>Amaka Johnson</strong> liked your wave post.</p>
                    <span style="font-size:11px;color:var(--text-secondary);">2m ago</span>
                </div>
            </div>
        `;
    } else if (view === 'profile') {
        main.innerHTML = `
            <div style="position:relative;">
                <div style="height: 140px; background: var(--gradient-primary);"></div>
                <div style="padding: 0 20px; position: relative; margin-bottom: 20px;">
                    <img src="${state.user.avatar}" style="width: 84px; height: 84px; border-radius: 50%; border: 4px solid var(--bg-primary); position: absolute; top: -42px;" />
                    <div style="display: flex; justify-content: flex-end; padding-top: 12px;">
                        <button class="btn-primary" style="padding: 6px 16px; font-size: 13px;">Edit Profile</button>
                    </div>
                    <h2 style="margin-top: 8px;">${state.user.name}</h2>
                    <p style="color: var(--text-secondary); font-size: 13px;">@${state.user.username}</p>
                    <p style="margin-top: 12px; font-size: 14px;">${state.user.bio || 'Riding the SnapWave digital ocean 🌊'}</p>
                    <div class="flex gap-4" style="margin-top: 16px; font-size: 14px;">
                        <div><strong style="color:var(--text-main);">180</strong> <span style="color:var(--text-secondary);">Following</span></div>
                        <div><strong style="color:var(--text-main);">1,250</strong> <span style="color:var(--text-secondary);">Followers</span></div>
                    </div>
                </div>
            </div>
        `;
    } else if (view === 'admin') {
        main.innerHTML = `
            <div style="padding: 20px;">
                <h2 style="margin-bottom: 16px;">Admin Dashboard</h2>
                <div id="admin-stats">Loading stats...</div>
            </div>
        `;
        loadAdminStats();
    }
}

async function loadPosts() {
    try {
        const res = await fetch(`${API_URL}/posts`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        const posts = await res.json();
        const container = document.getElementById('feed-posts');
        if (!posts.length) {
            container.innerHTML = '<p style="color:var(--text-secondary); text-align:center; padding:20px;">No waves yet. Be the first to share!</p>';
            return;
        }
        container.innerHTML = posts.map(post => `
            <div class="post-card">
                <div class="post-header">
                    <div class="post-user">
                        <img src="${post.avatar}" class="avatar-md" />
                        <div class="post-user-info">
                            <h4>${post.name}</h4>
                            <span>@${post.username} • ${new Date(post.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                    </div>
                </div>
                <div class="post-caption">${escapeHtml(post.caption)}</div>
                ${post.image ? `<img src="${post.image}" class="post-media" />` : ''}
                <div class="post-actions">
                    <button class="post-action-btn" onclick="likePost(${post.id})">
                        <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                        <span>${post.likes_count}</span>
                    </button>
                    <button class="post-action-btn">
                        <svg viewBox="0 0 24 24"><path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/></svg>
                        <span>${post.comments_count}</span>
                    </button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function handleCreatePost(e) {
    e.preventDefault();
    const caption = document.getElementById('post-caption').value;
    const image = document.getElementById('post-image').value;

    try {
        const res = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({ caption, image })
        });
        if (!res.ok) throw new Error('Failed to create post');
        loadPosts();
        document.getElementById('post-caption').value = '';
        document.getElementById('post-image').value = '';
    } catch (err) {
        alert(err.message);
    }
}

async function likePost(postId) {
    try {
        await fetch(`${API_URL}/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        loadPosts();
    } catch (err) {
        console.error(err);
    }
}

async function loadSuggestedUsers() {
    try {
        const res = await fetch(`${API_URL}/users/suggested`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        const users = await res.json();
        const container = document.getElementById('suggested-users-list');
        if (!container) return;
        container.innerHTML = users.map(user => `
            <div class="flex items-center justify-between" style="margin-bottom: 12px;">
                <div class="flex items-center gap-2">
                    <img src="${user.avatar}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;" />
                    <div>
                        <h4 style="font-size:13px;">${user.name}</h4>
                        <span style="font-size:11px;color:var(--text-secondary);">@${user.username}</span>
                    </div>
                </div>
                <button class="btn-primary" style="padding: 4px 10px; font-size: 11px;">Follow</button>
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function loadAdminStats() {
    try {
        const res = await fetch(`${API_URL}/admin/stats`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        const stats = await res.json();
        const container = document.getElementById('admin-stats');
        container.innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap: 16px;">
                <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md);">
                    <h3 style="font-size:24px; color:var(--accent-cyan);">${stats.users_count}</h3>
                    <p style="color:var(--text-secondary); font-size:13px;">Total Users</p>
                </div>
                <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md);">
                    <h3 style="font-size:24px; color:var(--accent-purple);">${stats.posts_count}</h3>
                    <p style="color:var(--text-secondary); font-size:13px;">Total Posts</p>
                </div>
            </div>
        `;
    } catch (err) {
        console.error(err);
    }
}

function logout() {
    localStorage.removeItem('snapwave_token');
    localStorage.removeItem('snapwave_user');
    state.token = null;
    state.user = null;
    renderAuthView();
}

function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
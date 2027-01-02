const API_URL = '/api';

// State management
let state = {
    token: localStorage.getItem('snapwave_token') || null,
    user: JSON.parse(localStorage.getItem('snapwave_user') || 'null'),
    currentView: 'home',
    posts: [],
    suggestedUsers: [],
    explorePosts: [],
    reels: [],
    messages: [],
    activeChat: null,
    chatMessages: [],
    notifications: [],
    adminStats: null,
    searchQuery: '',
    selectedAudience: 'Public'
};

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    if (!state.token || !state.user) {
        renderAuthView();
    } else {
        renderMainApp();
        loadHomeData();
    }
}

// API Fetch Helper
async function api(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(state.token && { 'Authorization': `Bearer ${state.token}` }),
        ...options.headers
    };

    try {
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Something went wrong');
        return data;
    } catch (err) {
        console.error('API Error:', err);
        throw err;
    }
}

// Render Authentication View
function renderAuthView(isRegister = false) {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="auth-wrapper fade-in">
            <div style="font-size: 32px; font-weight: 800; margin-bottom: 24px; background: var(--primary-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; display: flex; align-items: center; gap: 8px;">
                🌊 SnapWave
            </div>
            <div class="auth-card">
                <h2 style="margin-bottom: 8px; font-size: 22px; font-weight: 700;">${isRegister ? 'Create Account' : 'Welcome Back'}</h2>
                <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 24px;">Ride the wave. Share your moment.</p>
                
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
                        <input type="email" id="email" class="input-field" placeholder="john@example.com" required />
                    </div>
                    <div style="margin-bottom: 24px;">
                        <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Password</label>
                        <input type="password" id="password" class="input-field" placeholder="••••••••" required />
                    </div>
                    
                    <button type="submit" class="btn-primary">${isRegister ? 'Sign Up' : 'Log In'}</button>
                </form>

                <div style="text-align: center; margin-top: 20px; font-size: 13px; color: var(--text-secondary);">
                    ${isRegister ? 'Already have an account?' : "Don't have an account?"}
                    <button onclick="renderAuthView(${!isRegister})" style="background: none; border: none; color: #06B6D4; font-weight: 600; cursor: pointer; margin-left: 4px;">
                        ${isRegister ? 'Log In' : 'Sign Up'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

async function handleAuthSubmit(e, isRegister) {
    e.preventDefault();
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const payload = {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value,
        ...(isRegister && {
            name: document.getElementById('name').value,
            username: document.getElementById('username').value
        })
    };

    try {
        const data = await api(endpoint, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        state.token = data.token;
        state.user = data.user;
        localStorage.setItem('snapwave_token', data.token);
        localStorage.setItem('snapwave_user', JSON.stringify(data.user));
        renderMainApp();
        loadHomeData();
    } catch (err) {
        alert(err.message);
    }
}

function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('snapwave_token');
    localStorage.removeItem('snapwave_user');
    renderAuthView();
}

// Render Main App Skeleton
function renderMainApp() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="app-container">
            <!-- Sidebar Desktop -->
            <aside class="sidebar">
                <div style="font-size: 24px; font-weight: 800; background: var(--primary-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 32px; display: flex; align-items: center; gap: 8px;">
                    🌊 SnapWave
                </div>
                <nav style="display: flex; flex-direction: column; gap: 4px; flex: 1;">
                    <button class="sidebar-link ${state.currentView === 'home' ? 'active' : ''}" onclick="switchView('home')">🏠 Home</button>
                    <button class="sidebar-link ${state.currentView === 'explore' ? 'active' : ''}" onclick="switchView('explore')">🔍 Explore</button>
                    <button class="sidebar-link ${state.currentView === 'create' ? 'active' : ''}" onclick="switchView('create')">➕ Create Post</button>
                    <button class="sidebar-link ${state.currentView === 'reels' ? 'active' : ''}" onclick="switchView('reels')">🎬 Reels</button>
                    <button class="sidebar-link ${state.currentView === 'messages' ? 'active' : ''}" onclick="switchView('messages')">💬 Messages</button>
                    <button class="sidebar-link ${state.currentView === 'notifications' ? 'active' : ''}" onclick="switchView('notifications')">🔔 Notifications</button>
                    <button class="sidebar-link ${state.currentView === 'profile' ? 'active' : ''}" onclick="switchView('profile')">👤 Profile</button>
                    <button class="sidebar-link ${state.currentView === 'settings' ? 'active' : ''}" onclick="switchView('settings')">⚙️ Settings</button>
                    ${state.user && state.user.isAdmin ? `<button class="sidebar-link ${state.currentView === 'admin' ? 'active' : ''}" onclick="switchView('admin')">🛡️ Admin Dashboard</button>` : ''}
                </nav>
                <div style="border-top: 1px solid var(--card-border); padding-top: 16px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div class="avatar" style="width: 36px; height: 36px; font-size: 14px;">${state.user?.name ? state.user.name.charAt(0).toUpperCase() : 'U'}</div>
                        <div style="overflow: hidden;">
                            <div style="font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 130px;">${state.user?.name || 'User'}</div>
                            <div style="font-size: 11px; color: var(--text-secondary);">@${state.user?.username || 'user'}</div>
                        </div>
                    </div>
                    <button onclick="logout()" title="Logout" style="background: none; border: none; color: var(--danger); cursor: pointer; font-size: 16px;">🚪</button>
                </div>
            </aside>

            <!-- Main Content Area -->
            <main class="main-content" id="main-content-area">
                <!-- Dynamic View Container -->
            </main>

            <!-- Bottom Navigation Mobile -->
            <nav class="bottom-nav">
                <button class="nav-item ${state.currentView === 'home' ? 'active' : ''}" onclick="switchView('home')">
                    <span style="font-size: 20px;">🏠</span>Home
                </button>
                <button class="nav-item ${state.currentView === 'explore' ? 'active' : ''}" onclick="switchView('explore')">
                    <span style="font-size: 20px;">🔍</span>Explore
                </button>
                <button class="nav-item ${state.currentView === 'create' ? 'active' : ''}" onclick="switchView('create')">
                    <span style="font-size: 20px;">➕</span>Create
                </button>
                <button class="nav-item ${state.currentView === 'reels' ? 'active' : ''}" onclick="switchView('reels')">
                    <span style="font-size: 20px;">🎬</span>Reels
                </button>
                <button class="nav-item ${state.currentView === 'messages' ? 'active' : ''}" onclick="switchView('messages')">
                    <span style="font-size: 20px;">💬</span>Chat
                </button>
            </nav>
        </div>
    `;
    renderCurrentView();
}

function switchView(view) {
    state.currentView = view;
    // Update active sidebar & nav links
    document.querySelectorAll('.sidebar-link, .nav-item').forEach(el => el.classList.remove('active'));
    renderCurrentView();
    window.scrollTo(0, 0);
}

function renderCurrentView() {
    const container = document.getElementById('main-content-area');
    if (!container) return;

    switch (state.currentView) {
        case 'home':
            renderHomeView(container);
            break;
        case 'explore':
            renderExploreView(container);
            break;
        case 'create':
            renderCreateView(container);
            break;
        case 'reels':
            renderReelsView(container);
            break;
        case 'messages':
            renderMessagesView(container);
            break;
        case 'notifications':
            renderNotificationsView(container);
            break;
        case 'profile':
            renderProfileView(container);
            break;
        case 'settings':
            renderSettingsView(container);
            break;
        case 'admin':
            renderAdminView(container);
            break;
        default:
            renderHomeView(container);
    }
}

// Data loaders
async function loadHomeData() {
    try {
        const [postsRes, usersRes] = await Promise.all([
            api('/posts'),
            api('/users/suggested')
        ]);
        state.posts = postsRes;
        state.suggestedUsers = usersRes;
        if (state.currentView === 'home') {
            renderCurrentView();
        }
    } catch (err) {
        console.error('Failed to load home data:', err);
    }
}

// HOME VIEW
function renderHomeView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="font-weight: 800; font-size: 20px; background: var(--primary-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">SnapWave</div>
            <div style="display: flex; gap: 16px; align-items: center;">
                <button onclick="switchView('explore')" style="background: none; border: none; font-size: 20px; cursor: pointer;">🔍</button>
                <button onclick="switchView('notifications')" style="background: none; border: none; font-size: 20px; cursor: pointer; position: relative;">
                    🔔
                </button>
                <button onclick="switchView('messages')" style="background: none; border: none; font-size: 20px; cursor: pointer;">💬</button>
            </div>
        </header>

        <div style="max-width: 640px; margin: 0 auto; padding: 20px;">
            <!-- Stories Row -->
            <div style="display: flex; gap: 12px; overflow-x: auto; padding-bottom: 12px; margin-bottom: 20px;" class="hide-scrollbar">
                <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; flex-shrink: 0;" onclick="switchView('create')">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: var(--card-bg); border: 2px dashed #2563EB; display: flex; align-items: center; justify-content: center; font-size: 24px;">+</div>
                    <span style="font-size: 12px; color: var(--text-secondary);">Your Story</span>
                </div>
                <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; flex-shrink: 0;">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: var(--primary-gradient); padding: 2px;">
                        <div style="width: 100%; height: 100%; border-radius: 50%; background: var(--card-bg); display: flex; align-items: center; justify-content: center; font-weight: 700;">JD</div>
                    </div>
                    <span style="font-size: 12px; color: var(--text-main);">johndoe</span>
                </div>
                <div style="display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; flex-shrink: 0;">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: var(--primary-gradient); padding: 2px;">
                        <div style="width: 100%; height: 100%; border-radius: 50%; background: var(--card-bg); display: flex; align-items: center; justify-content: center; font-weight: 700;">AS</div>
                    </div>
                    <span style="font-size: 12px; color: var(--text-main);">alexsmith</span>
                </div>
            </div>

            <!-- Create Post Box -->
            <div class="card" onclick="switchView('create')" style="cursor: pointer; display: flex; align-items: center; gap: 12px;">
                <div class="avatar">${state.user?.name ? state.user.name.charAt(0).toUpperCase() : 'U'}</div>
                <div style="flex: 1; background: #0B1120; border: 1px solid var(--card-border); border-radius: 24px; padding: 12px 18px; color: var(--text-secondary); font-size: 14px;">
                    What's on your wave today?
                </div>
                <span style="font-size: 20px;">📷</span>
            </div>

            <!-- Posts Feed -->
            <div id="posts-feed">
                ${state.posts.length === 0 ? '<div style="text-align: center; color: var(--text-secondary); padding: 40px;">No waves yet. Be the first to share your moment!</div>' : state.posts.map(post => renderPostCard(post)).join('')}
            </div>
        </div>
    `;
}

function renderPostCard(post) {
    return `
        <div class="card fade-in" id="post-${post.id}">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div class="avatar" style="width: 36px; height: 36px; font-size: 14px;">${post.authorName ? post.authorName.charAt(0).toUpperCase() : 'U'}</div>
                    <div>
                        <div style="font-size: 14px; font-weight: 600;">${post.authorName} <span style="font-size: 12px; color: var(--text-secondary); font-weight: 400;">@${post.authorUsername}</span></div>
                        <div style="font-size: 11px; color: var(--text-secondary);">${new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • ${post.audience || 'Public'}</div>
                    </div>
                </div>
                <button style="background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 18px;">⋮</button>
            </div>

            <div style="font-size: 14px; line-height: 1.5; margin-bottom: 12px;">
                ${formatPostText(post.content)}
            </div>

            ${post.mediaUrl ? `
                <div style="border-radius: 12px; overflow: hidden; margin-bottom: 12px; background: #000;" ondblclick="likePost(${post.id})">
                    <img src="${post.mediaUrl}" style="width: 100%; max-height: 500px; object-fit: cover; display: block;" alt="Post Media" />
                </div>
            ` : ''}

            <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--card-border); padding-top: 12px; color: var(--text-secondary); font-size: 13px;">
                <button onclick="likePost(${post.id})" style="background: none; border: none; color: ${post.isLiked ? '#EF4444' : 'var(--text-secondary)'}; display: flex; align-items: center; gap: 6px; cursor: pointer;">
                    <span>${post.isLiked ? '❤️' : '🤍'}</span> ${post.likesCount || 0}
                </button>
                <button onclick="toggleComments(${post.id})" style="background: none; border: none; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; cursor: pointer;">
                    <span>💬</span> ${post.commentsCount || 0}
                </button>
                <button onclick="sharePost(${post.id})" style="background: none; border: none; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; cursor: pointer;">
                    <span>↗️</span> Share
                </button>
                <button onclick="savePost(${post.id})" style="background: none; border: none; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; cursor: pointer;">
                    <span>🔖</span> Save
                </button>
            </div>

            <!-- Comments Section Container -->
            <div id="comments-section-${post.id}" style="display: none; margin-top: 12px; border-top: 1px solid var(--card-border); padding-top: 12px;">
                <div id="comments-list-${post.id}" style="margin-bottom: 10px; max-height: 200px; overflow-y: auto;">
                    <!-- Loaded via toggle -->
                </div>
                <div style="display: flex; gap: 8px;">
                    <input type="text" id="comment-input-${post.id}" class="input-field" placeholder="Write a comment..." style="padding: 8px 12px; font-size: 13px;" />
                    <button onclick="addComment(${post.id})" class="btn-primary" style="width: auto; padding: 8px 16px; font-size: 13px;">Post</button>
                </div>
            </div>
        </div>
    `;
}

function formatPostText(text) {
    if (!text) return '';
    return text.replace(/(#[a-zA-Z0-9_]+)/g, '<span style="color: #06B6D4; font-weight: 500;">$1</span>');
}

async function likePost(postId) {
    try {
        const res = await api(`/posts/${postId}/like`, { method: 'POST' });
        const post = state.posts.find(p => p.id === postId);
        if (post) {
            post.likesCount = res.likesCount;
            post.isLiked = res.isLiked;
            const card = document.getElementById(`post-${postId}`);
            if (card) card.outerHTML = renderPostCard(post);
        }
    } catch (err) {
        console.error('Like error:', err);
    }
}

async function toggleComments(postId) {
    const section = document.getElementById(`comments-section-${postId}`);
    if (!section) return;
    if (section.style.display === 'none') {
        section.style.display = 'block';
        try {
            const comments = await api(`/posts/${postId}/comments`);
            const listEl = document.getElementById(`comments-list-${postId}`);
            listEl.innerHTML = comments.length === 0 ? '<div style="font-size: 12px; color: var(--text-secondary);">No comments yet.</div>' : comments.map(c => `
                <div style="font-size: 12px; margin-bottom: 8px;">
                    <span style="font-weight: 600; color: var(--text-main);">${c.authorName}</span> <span style="color: var(--text-secondary);">@${c.authorUsername}</span>
                    <div style="margin-top: 2px;">${c.content}</div>
                </div>
            `).join('');
        } catch (err) {
            console.error('Load comments error:', err);
        }
    } else {
        section.style.display = 'none';
    }
}

async function addComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();
    if (!content) return;
    try {
        await api(`/posts/${postId}/comments`, {
            method: 'POST',
            body: JSON.stringify({ content })
        });
        input.value = '';
        toggleComments(postId);
        toggleComments(postId); // Refresh
    } catch (err) {
        alert(err.message);
    }
}

function sharePost(postId) {
    navigator.clipboard?.writeText(window.location.href);
    alert('Post link copied to clipboard!');
}

function savePost(postId) {
    alert('Post saved to your bookmarks!');
}

// CREATE VIEW
function renderCreateView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="font-weight: 700; font-size: 18px;">Create Wave Post</div>
            <button onclick="switchView('home')" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 16px;">✕</button>
        </header>

        <div style="max-width: 600px; margin: 20px auto; padding: 0 16px;">
            <div class="card">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
                    <div class="avatar">${state.user?.name ? state.user.name.charAt(0).toUpperCase() : 'U'}</div>
                    <div>
                        <div style="font-size: 14px; font-weight: 600;">${state.user?.name}</div>
                        <select id="post-audience" class="input-field" style="padding: 4px 8px; font-size: 11px; width: auto; margin-top: 2px;">
                            <option value="Public">🌐 Public</option>
                            <option value="Friends">👥 Friends</option>
                            <option value="Only Me">🔒 Only Me</option>
                        </select>
                    </div>
                </div>

                <textarea id="post-content" class="input-field" rows="4" placeholder="What's on your wave today? Use #hashtags..." style="border: none; background: transparent; resize: none; font-size: 15px; padding: 0; margin-bottom: 16px;"></textarea>

                <div style="margin-bottom: 16px;">
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Media URL (Photo/Video Link)</label>
                    <input type="text" id="post-media" class="input-field" placeholder="https://images.unsplash.com/..." />
                </div>

                <div style="display: flex; gap: 12px; margin-bottom: 20px;">
                    <input type="text" id="post-location" class="input-field" placeholder="📍 Add Location" style="font-size: 13px;" />
                </div>

                <button onclick="submitNewPost()" class="btn-primary">Share Wave 🌊</button>
            </div>
        </div>
    `;
}

async function submitNewPost() {
    const content = document.getElementById('post-content').value.trim();
    const mediaUrl = document.getElementById('post-media').value.trim();
    const audience = document.getElementById('post-audience').value;
    const location = document.getElementById('post-location').value.trim();

    if (!content && !mediaUrl) {
        alert('Please write something or add media to post.');
        return;
    }

    try {
        const newPost = await api('/posts', {
            method: 'POST',
            body: JSON.stringify({ content, mediaUrl, audience, location })
        });
        state.posts.unshift(newPost);
        switchView('home');
    } catch (err) {
        alert(err.message);
    }
}

// EXPLORE VIEW
function renderExploreView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="flex: 1; max-width: 500px; display: flex; align-items: center; background: #0B1120; border: 1px solid var(--card-border); border-radius: 20px; padding: 8px 16px; gap: 10px;">
                <span>🔍</span>
                <input type="text" id="explore-search" placeholder="Search users, posts, hashtags..." style="background: none; border: none; color: white; width: 100%; outline: none; font-size: 14px;" oninput="handleSearch(this.value)" />
            </div>
        </header>

        <div style="max-width: 800px; margin: 20px auto; padding: 0 16px;">
            <div style="display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto;" class="hide-scrollbar">
                <button class="btn-primary" style="width: auto; padding: 8px 16px; font-size: 13px;">For You</button>
                <button class="btn-primary" style="width: auto; padding: 8px 16px; font-size: 13px; background: var(--card-bg); border: 1px solid var(--card-border);">Trending #</button>
                <button class="btn-primary" style="width: auto; padding: 8px 16px; font-size: 13px; background: var(--card-bg); border: 1px solid var(--card-border);">People 👤</button>
                <button class="btn-primary" style="width: auto; padding: 8px 16px; font-size: 13px; background: var(--card-bg); border: 1px solid var(--card-border);">Videos 🎬</button>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;" id="explore-grid">
                <div style="aspect-ratio: 1/1; background: #1E293B; border-radius: 8px; overflow: hidden; position: relative;">
                    <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe" style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
                <div style="aspect-ratio: 1/1; background: #1E293B; border-radius: 8px; overflow: hidden; position: relative;">
                    <img src="https://images.unsplash.com/photo-1579546929518-9e396f3cc809" style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
                <div style="aspect-ratio: 1/1; background: #1E293B; border-radius: 8px; overflow: hidden; position: relative;">
                    <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe" style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
            </div>
        </div>
    `;
}

function handleSearch(query) {
    state.searchQuery = query;
}

// REELS VIEW
function renderReelsView(container) {
    container.innerHTML = `
        <div style="height: 100vh; display: flex; justify-content: center; align-items: center; background: #000; position: relative;">
            <div style="width: 100%; max-width: 420px; height: 100%; background: #121A2B; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 20px;">
                <div style="position: absolute; inset: 0; z-index: 1;">
                    <img src="https://images.unsplash.com/photo-1534447677768-be436bb09401" style="width: 100%; height: 100%; object-fit: cover;" />
                    <div style="position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,0.8), transparent 50%);"></div>
                </div>

                <div style="position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: flex-end;">
                    <div>
                        <div style="font-weight: 700; font-size: 16px; margin-bottom: 6px;">@beatmaker</div>
                        <div style="font-size: 14px; margin-bottom: 10px;">Catching sunset waves! 🌊 #vibes #snapwave</div>
                        <div style="font-size: 12px; color: #06B6D4;">🎵 Original Sound - BeatMaker</div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 16px; align-items: center;">
                        <button style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">❤️</button>
                        <span style="font-size: 12px;">12.4K</span>
                        <button style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">💬</button>
                        <span style="font-size: 12px;">342</span>
                        <button style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">↗️</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// MESSAGES VIEW
function renderMessagesView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="font-weight: 700; font-size: 18px;">Messages</div>
            <button onclick="switchView('home')" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 16px;">✕</button>
        </header>

        <div style="max-width: 600px; margin: 20px auto; padding: 0 16px;">
            <div class="card" style="display: flex; align-items: center; gap: 12px; cursor: pointer;" onclick="alert('Opening chat conversation...')">
                <div style="position: relative;">
                    <div class="avatar">JS</div>
                    <div style="position: absolute; bottom: 0; right: 0; width: 10px; height: 10px; background: var(--success); border-radius: 50%; border: 2px solid var(--card-bg);"></div>
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                        <span style="font-weight: 600; font-size: 14px;">Jane Smith</span>
                        <span style="font-size: 11px; color: var(--text-secondary);">10:42 AM</span>
                    </div>
                    <div style="font-size: 13px; color: var(--text-secondary);">Hey! Are we surfing tomorrow? 🌊</div>
                </div>
                <span class="badge">1</span>
            </div>
        </div>
    `;
}

// NOTIFICATIONS VIEW
function renderNotificationsView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="font-weight: 700; font-size: 18px;">Notifications</div>
            <button onclick="api('/notifications/read', {method:'POST'}); alert('Marked all as read');" style="background: none; border: none; color: #06B6D4; font-size: 13px; cursor: pointer; font-weight: 600;">Mark all read</button>
        </header>

        <div style="max-width: 600px; margin: 20px auto; padding: 0 16px;">
            <div class="card" style="display: flex; align-items: center; gap: 12px; border-left: 3px solid #2563EB;">
                <span style="font-size: 24px;">❤️</span>
                <div style="flex: 1; font-size: 13px;">
                    <span style="font-weight: 600;">Alex Smith</span> liked your wave post.
                    <div style="font-size: 11px; color: var(--text-secondary); margin-top: 2px;">2 minutes ago</div>
                </div>
            </div>
            <div class="card" style="display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 24px;">👤</span>
                <div style="flex: 1; font-size: 13px;">
                    <span style="font-weight: 600;">Sarah Connor</span> started following you.
                    <div style="font-size: 11px; color: var(--text-secondary); margin-top: 2px;">1 hour ago</div>
                </div>
            </div>
        </div>
    `;
}

// PROFILE VIEW
function renderProfileView(container) {
    container.innerHTML = `
        <div>
            <div style="height: 160px; background: var(--primary-gradient); position: relative;"></div>
            <div style="max-width: 700px; margin: 0 auto; padding: 0 20px; position: relative;">
                <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: -50px; margin-bottom: 16px;">
                    <div class="avatar" style="width: 100px; height: 100px; font-size: 36px; border: 4px solid var(--bg-main);">
                        ${state.user?.name ? state.user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <button class="btn-primary" style="width: auto; padding: 8px 20px; font-size: 13px;" onclick="switchView('settings')">Edit Profile</button>
                </div>

                <h2 style="font-size: 20px; font-weight: 700;">${state.user?.name || 'User'}</h2>
                <div style="color: var(--text-secondary); font-size: 13px; margin-bottom: 12px;">@${state.user?.username || 'username'}</div>
                <p style="font-size: 14px; margin-bottom: 16px;">Riding life's waves. Content creator & tech enthusiast. 🌊🚀</p>

                <div style="display: flex; gap: 20px; font-size: 13px; color: var(--text-secondary); margin-bottom: 24px;">
                    <div><strong style="color: white;">142</strong> Following</div>
                    <div><strong style="color: white;">1.2K</strong> Followers</div>
                    <div><strong style="color: white;">48</strong> Waves</div>
                </div>

                <div style="border-top: 1px solid var(--card-border); padding-top: 20px;">
                    <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px;">My Waves</h3>
                    <div id="user-profile-posts">
                        ${state.posts.filter(p => p.authorName === state.user?.name).map(p => renderPostCard(p)).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// SETTINGS VIEW
function renderSettingsView(container) {
    container.innerHTML = `
        <header class="top-bar">
            <div style="font-weight: 700; font-size: 18px;">Settings</div>
            <button onclick="switchView('home')" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 16px;">✕</button>
        </header>

        <div style="max-width: 600px; margin: 20px auto; padding: 0 16px;">
            <div class="card">
                <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px;">Account Settings</h3>
                <div style="margin-bottom: 16px;">
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Display Name</label>
                    <input type="text" class="input-field" value="${state.user?.name || ''}" />
                </div>
                <div style="margin-bottom: 20px;">
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 6px;">Bio</label>
                    <textarea class="input-field" rows="3">Riding life's waves. Content creator & tech enthusiast. 🌊🚀</textarea>
                </div>
                <button class="btn-primary" onclick="alert('Settings saved successfully!')">Save Changes</button>
            </div>

            <div class="card" style="border-color: rgba(239, 68, 68, 0.3);">
                <h3 style="font-size: 16px; font-weight: 600; color: var(--danger); margin-bottom: 12px;">Danger Zone</h3>
                <button onclick="logout()" style="background: var(--danger); border: none; border-radius: 10px; padding: 10px 16px; color: white; font-weight: 600; font-size: 13px; cursor: pointer;">Log Out</button>
            </div>
        </div>
    `;
}

// ADMIN VIEW
async function renderAdminView(container) {
    try {
        const stats = await api('/admin/stats');
        container.innerHTML = `
            <header class="top-bar">
                <div style="font-weight: 700; font-size: 18px;">🛡️ Admin Dashboard</div>
                <button onclick="switchView('home')" style="background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 16px;">✕</button>
            </header>

            <div style="max-width: 800px; margin: 20px auto; padding: 0 16px;">
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px;">
                    <div class="card">
                        <div style="font-size: 13px; color: var(--text-secondary); margin-bottom: 6px;">Total Users</div>
                        <div style="font-size: 28px; font-weight: 800; color: #06B6D4;">${stats.totalUsers}</div>
                    </div>
                    <div class="card">
                        <div style="font-size: 13px; color: var(--text-secondary); margin-bottom: 6px;">Total Waves (Posts)</div>
                        <div style="font-size: 28px; font-weight: 800; color: #2563EB;">${stats.totalPosts}</div>
                    </div>
                </div>

                <div class="card">
                    <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px;">System Health</h3>
                    <div style="font-size: 14px; color: var(--success); display: flex; align-items: center; gap: 8px;">
                        <span>🟢</span> Database Online & Synced (SQLite)
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<div style="padding: 40px; text-align: center; color: var(--danger);">Access Denied or Error loading Admin Stats.</div>`;
    }
}
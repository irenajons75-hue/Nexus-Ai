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
    searchQuery: ''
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
        <div class="auth-wrapper">
            <div style="font-size: 28px; font-weight: 800; margin-bottom: 24px; background: var(--primary-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                🌊 SnapWave
            </div>
            <div class="auth-card">
                <h2 style="margin-bottom: 8px; font-size: 20px; font-weight: 700;">${isRegister ? 'Create Account' : 'Welcome Back'}</h2>
                <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 20px;">Ride the wave. Share your moment.</p>
                
                <form id="auth-form" onsubmit="handleAuthSubmit(event, ${isRegister})">
                    ${isRegister ? `
                        <div style="margin-bottom: 14px;">
                            <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Full Name</label>
                            <input type="text" id="name" class="input-field" placeholder="John Doe" required />
                        </div>
                        <div style="margin-bottom: 14px;">
                            <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Username</label>
                            <input type="text" id="username" class="input-field" placeholder="johndoe" required />
                        </div>
                    ` : ''}
                    <div style="margin-bottom: 14px;">
                        <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Email Address</label>
                        <input type="email" id="email" class="input-field" placeholder="name@example.com" required />
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Password</label>
                        <input type="password" id="password" class="input-field" placeholder="••••••••" required />
                    </div>
                    <button type="submit" class="btn-primary">${isRegister ? 'Sign Up' : 'Sign In'}</button>
                </form>

                <div style="text-align: center; margin-top: 16px; font-size: 13px; color: var(--text-secondary);">
                    ${isRegister ? 'Already have an account?' : "Don't have an account?"}
                    <a href="#" onclick="renderAuthView(${!isRegister}); return false;" style="color: #06B6D4; font-weight: 600; margin-left: 4px;">
                        ${isRegister ? 'Sign In' : 'Sign Up'}
                    </a>
                </div>
            </div>
        </div>
    `;
}

async function handleAuthSubmit(e, isRegister) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const name = isRegister ? document.getElementById('name').value : undefined;
    const username = isRegister ? document.getElementById('username').value : undefined;

    try {
        const endpoint = isRegister ? '/auth/register' : '/auth/login';
        const body = isRegister ? { name, username, email, password } : { email, password };
        const data = await api(endpoint, { method: 'POST', body: JSON.stringify(body) });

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

// Render Main Application Shell
function renderMainApp() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="mobile-topbar">
            <div style="font-size: 18px; font-weight: 800; background: var(--primary-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">🌊 SnapWave</div>
            <div class="flex gap-4 items-center">
                <i onclick="switchView('notifications')" class="action-btn">🔔</i>
                <i onclick="switchView('messages')" class="action-btn">💬</i>
            </div>
        </div>

        <div class="app-container">
            <!-- Sidebar Desktop -->
            <nav class="sidebar">
                <div class="logo-brand">
                    🌊 SnapWave
                </div>
                <div class="nav-menu">
                    <div class="nav-item ${state.currentView === 'home' ? 'active' : ''}" onclick="switchView('home')">🏠 Home</div>
                    <div class="nav-item ${state.currentView === 'explore' ? 'active' : ''}" onclick="switchView('explore')">🔍 Explore</div>
                    <div class="nav-item ${state.currentView === 'reels' ? 'active' : ''}" onclick="switchView('reels')">🎬 Reels</div>
                    <div class="nav-item ${state.currentView === 'messages' ? 'active' : ''}" onclick="switchView('messages')">💬 Messages</div>
                    <div class="nav-item ${state.currentView === 'notifications' ? 'active' : ''}" onclick="switchView('notifications')">🔔 Notifications</div>
                    <div class="nav-item ${state.currentView === 'profile' ? 'active' : ''}" onclick="switchView('profile')">👤 Profile</div>
                    <div class="nav-item ${state.currentView === 'settings' ? 'active' : ''}" onclick="switchView('settings')">⚙️ Settings</div>
                    ${state.user.role === 'admin' ? `<div class="nav-item ${state.currentView === 'admin' ? 'active' : ''}" onclick="switchView('admin')">🛡️ Admin Dashboard</div>` : ''}
                </div>
                <div style="padding-top: 16px; border-top: 1px solid var(--border-color);">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <img src="${state.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}" class="user-avatar" />
                            <div>
                                <div style="font-weight: 600; font-size: 13px;">${state.user.name}</div>
                                <div style="font-size: 11px; color: var(--text-secondary);">@${state.user.username}</div>
                            </div>
                        </div>
                        <button onclick="logout()" class="action-btn" title="Logout">🚪</button>
                    </div>
                </div>
            </nav>

            <!-- Main Content Area -->
            <main class="main-content" id="main-content">
                <!-- Dynamically Rendered View -->
            </main>

            <!-- Right Sidebar (Desktop) -->
            <aside class="right-sidebar">
                <div class="widget-card">
                    <div class="widget-title">🔥 Trending Hashtags</div>
                    <div class="flex flex-col gap-2">
                        <div onclick="searchHashtag('#SnapWave')" style="cursor: pointer; font-weight: 600; color: #06B6D4;">#SnapWave <span class="text-sm">24.5k waves</span></div>
                        <div onclick="searchHashtag('#TechLife')" style="cursor: pointer; font-weight: 600; color: #06B6D4;">#TechLife <span class="text-sm">12.1k waves</span></div>
                        <div onclick="searchHashtag('#CodeWave')" style="cursor: pointer; font-weight: 600; color: #06B6D4;">#CodeWave <span class="text-sm">8.4k waves</span></div>
                    </div>
                </div>

                <div class="widget-card">
                    <div class="widget-title">👋 Suggested For You</div>
                    <div id="suggested-users-list" class="flex flex-col gap-3">
                        <!-- Loaded dynamically -->
                    </div>
                </div>
            </aside>
        </div>

        <!-- Mobile Bottom Nav -->
        <nav class="mobile-nav">
            <div class="mobile-nav-item ${state.currentView === 'home' ? 'active' : ''}" onclick="switchView('home')">🏠</div>
            <div class="mobile-nav-item ${state.currentView === 'explore' ? 'active' : ''}" onclick="switchView('explore')">🔍</div>
            <div class="mobile-nav-item ${state.currentView === 'reels' ? 'active' : ''}" onclick="switchView('reels')">🎬</div>
            <div class="mobile-nav-item ${state.currentView === 'notifications' ? 'active' : ''}" onclick="switchView('notifications')">🔔</div>
            <div class="mobile-nav-item ${state.currentView === 'profile' ? 'active' : ''}" onclick="switchView('profile')">👤</div>
        </nav>
    `;
    renderCurrentView();
}

function switchView(view) {
    state.currentView = view;
    renderMainApp();
}

async function loadHomeData() {
    try {
        const data = await api('/posts');
        state.posts = data.posts || [];
        state.suggestedUsers = data.suggestedUsers || [];
        if (state.currentView === 'home') renderHomeView();
        renderSuggestedUsers();
    } catch (err) {
        console.error(err);
    }
}

function renderCurrentView() {
    switch (state.currentView) {
        case 'home':
            renderHomeView();
            break;
        case 'explore':
            renderExploreView();
            break;
        case 'reels':
            renderReelsView();
            break;
        case 'messages':
            renderMessagesView();
            break;
        case 'notifications':
            renderNotificationsView();
            break;
        case 'profile':
            renderProfileView();
            break;
        case 'settings':
            renderSettingsView();
            break;
        case 'admin':
            renderAdminView();
            break;
        default:
            renderHomeView();
    }
}

// HOME VIEW
function renderHomeView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    container.innerHTML = `
        <!-- Stories Row -->
        <div class="stories-container">
            <div class="story-card" onclick="alert('Add Story feature coming soon!')">
                <div class="story-ring" style="background: var(--border-color);">
                    <img src="${state.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}" class="story-avatar" />
                </div>
                <div style="font-size: 11px; font-weight: 600; margin-top: 6px;">Add Story</div>
            </div>
            <div class="story-card">
                <div class="story-ring">
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100" class="story-avatar" />
                </div>
                <div style="font-size: 11px; font-weight: 500; margin-top: 6px;">alex_dev</div>
            </div>
            <div class="story-card">
                <div class="story-ring">
                    <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100" class="story-avatar" />
                </div>
                <div style="font-size: 11px; font-weight: 500; margin-top: 6px;">sarah_ui</div>
            </div>
        </div>

        <!-- Create Post Box -->
        <div class="post-card">
            <div class="flex items-center gap-3 mb-3">
                <img src="${state.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}" class="user-avatar" />
                <input type="text5" readonly onclick="openCreatePostModal()" class="input-field" placeholder="What's on your wave today?" style="cursor: pointer;" />
            </div>
            <div class="flex justify-between items-center mt-2 pt-2 border-t border-[var(--border-color)]">
                <button onclick="openCreatePostModal('photo')" class="action-btn">📷 Photo</button>
                <button onclick="openCreatePostModal('video')" class="action-btn">🎥 Video</button>
                <button onclick="openCreatePostModal()" class="btn-primary" style="padding: 6px 16px; font-size: 13px; width: auto;">Share Wave</button>
            </div>
        </div>

        <!-- Posts Feed -->
        <div id="posts-feed">
            ${state.posts.length === 0 ? '<div style="text-align: center; color: var(--text-secondary); padding: 40px;">No waves yet. Be the first to share your moment!</div>' : state.posts.map(post => renderPostCard(post)).join('')}
        </div>
    `;
}

function renderPostCard(post) {
    return `
        <div class="post-card" id="post-${post.id}">
            <div class="post-header">
                <div class="flex items-center gap-3">
                    <img src="${post.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}" class="user-avatar" />
                    <div>
                        <div style="font-weight: 600;">${post.name}</div>
                        <div class="text-sm">@${post.username} • ${timeAgo(post.created_at)}</div>
                    </div>
                </div>
                <button class="action-btn">•••</button>
            </div>

            <div style="margin-bottom: 12px; white-space: pre-wrap;">${escapeHtml(post.content)}</div>

            ${post.media_url ? `
                <div style="border-radius: var(--radius-md); overflow: hidden; margin-bottom: 12px; max-height: 450px; background: #000;" ondblclick="likePost(${post.id})">
                    <img src="${post.media_url}" style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
            ` : ''}

            <div class="post-actions">
                <button onclick="likePost(${post.id})" class="action-btn ${post.isLiked ? 'liked active' : ''}">
                    ❤️ <span id="likes-count-${post.id}">${post.likesCount || 0}</span>
                </button>
                <button onclick="toggleComments(${post.id})" class="action-btn">
                    💬 ${post.commentsCount || 0}
                </button>
                <button onclick="sharePost(${post.id})" class="action-btn">
                    🔄 Share
                </button>
                <button onclick="savePost(${post.id})" class="action-btn">
                    🔖 Save
                </button>
            </div>

            <div id="comments-section-${post.id}" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border-color);">
                <div id="comments-list-${post.id}" class="flex flex-col gap-2 mb-3">
                    ${(post.comments || []).map(c => `
                        <div class="flex items-start gap-2" style="font-size: 13px;">
                            <span style="font-weight: 600;">@${c.username}:</span>
                            <span style="color: var(--text-secondary);">${escapeHtml(c.comment)}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="flex gap-2">
                    <input type="text" id="comment-input-${post.id}" class="input-field" placeholder="Add a comment..." />
                    <button onclick="addComment(${post.id})" class="btn-primary" style="width: auto; padding: 8px 16px;">Post</button>
                </div>
            </div>
        </div>
    `;
}

async function likePost(postId) {
    try {
        const data = await api(`/posts/${postId}/like`, { method: 'POST' });
        const post = state.posts.find(p => p.id === postId);
        if (post) {
            post.isLiked = data.liked;
            post.likesCount = data.likesCount;
            const countEl = document.getElementById(`likes-count-${postId}`);
            if (countEl) countEl.innerText = post.likesCount;
            const btnEl = countEl?.closest('.action-btn');
            if (btnEl) {
                if (data.liked) btnEl.classList.add('liked', 'active');
                else btnEl.classList.remove('liked', 'active');
            }
        }
    } catch (err) {
        console.error(err);
    }
}

function toggleComments(postId) {
    const section = document.getElementById(`comments-section-${postId}`);
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
    }
}

async function addComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const comment = input.value.trim();
    if (!comment) return;

    try {
        const data = await api(`/posts/${postId}/comment`, {
            method: 'POST',
            body: JSON.stringify({ comment })
        });
        const post = state.posts.find(p => p.id === postId);
        if (post) {
            if (!post.comments) post.comments = [];
            post.comments.push(data.comment);
            post.commentsCount = (post.commentsCount || 0) + 1;
            renderHomeView();
        }
    } catch (err) {
        alert(err.message);
    }
}

function sharePost(postId) {
    navigator.clipboard?.writeText(`${window.location.origin}/#post-${postId}`);
    alert('Post link copied to clipboard!');
}

function savePost(postId) {
    alert('Post saved to your bookmarks!');
}

// CREATE POST MODAL
function openCreatePostModal(type = 'text') {
    const modalBg = document.createElement('div');
    modalBg.id = 'modal-bg';
    modalBg.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(7, 11, 20, 0.8); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px;';
    
    modalBg.innerHTML = `
        <div class="auth-card" style="max-width: 520px; width: 100%;">
            <div class="flex justify-between items-center mb-4">
                <h3 style="font-weight: 700;">Create Wave</h3>
                <button onclick="closeModal()" class="action-btn">✕</button>
            </div>
            <textarea id="new-post-content" class="input-field" rows="4" placeholder="What's on your wave today? Add #hashtags" style="margin-bottom: 12px; resize: none;"></textarea>
            
            <div style="margin-bottom: 12px;">
                <label class="text-sm">Media URL (Photo/Video)</label>
                <input type="text" id="new-post-media" class="input-field mt-2" placeholder="https://images.unsplash.com/photo-..." />
            </div>

            <div class="flex justify-between items-center">
                <select id="new-post-audience" class="input-field" style="width: 130px; padding: 8px;">
                    <option value="public">🌍 Public</option>
                    <option value="friends">👥 Friends</option>
                    <option value="only_me">🔒 Only Me</option>
                </select>
                <button onclick="submitNewPost()" class="btn-primary" style="width: auto; padding: 10px 24px;">Publish Wave</button>
            </div>
        </div>
    `;
    document.body.appendChild(modalBg);
}

function closeModal() {
    const modal = document.getElementById('modal-bg');
    if (modal) modal.remove();
}

async function submitNewPost() {
    const content = document.getElementById('new-post-content').value.trim();
    const media_url = document.getElementById('new-post-media').value.trim();
    const audience = document.getElementById('new-post-audience').value;

    if (!content && !media_url) {
        alert('Please add some text or media.');
        return;
    }

    try {
        const data = await api('/posts', {
            method: 'POST',
            body: JSON.stringify({ content, media_url, audience })
        });
        state.posts.unshift(data.post);
        closeModal();
        renderHomeView();
    } catch (err) {
        alert(err.message);
    }
}

// EXPLORE VIEW
async function renderExploreView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    try {
        const data = await api('/explore');
        state.explorePosts = data.posts || [];

        container.innerHTML = `
            <div style="margin-bottom: 20px;">
                <input type="text" oninput="handleSearch(this.value)" class="input-field" placeholder="🔍 Search users, posts and hashtags..." />
            </div>

            <div class="flex gap-2 mb-4 overflow-x-auto">
                <button class="btn-secondary" style="background: var(--card-hover); color: #06B6D4;">For You</button>
                <button class="btn-secondary">Trending</button>
                <button class="btn-secondary">People</button>
                <button class="btn-secondary">Videos</button>
                <button class="btn-secondary">Hashtags</button>
            </div>

            <div id="explore-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                ${state.explorePosts.map(p => `
                    <div style="aspect-ratio: 1; background: var(--card-bg); border-radius: var(--radius-sm); overflow: hidden; position: relative; cursor: pointer;" onclick="alert('Viewing post details')">
                        <img src="${p.media_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}" style="width: 100%; height: 100%; object-fit: cover;" />
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<div style="color: var(--danger);">Failed to load explore feed.</div>`;
    }
}

function handleSearch(query) {
    state.searchQuery = query;
}

function searchHashtag(tag) {
    switchView('explore');
}

// REELS VIEW
async function renderReelsView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    container.innerHTML = `
        <div style="height: calc(100vh - 100px); display: flex; flex-direction: column; align-items: center; justify-content: center; background: #000; border-radius: var(--radius-lg); position: relative; overflow: hidden;">
            <div style="position: absolute; top: 20px; font-weight: 700; color: #fff; z-index: 10;">SnapWave Reels</div>
            <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; position: relative;">
                <img src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.8;" />
                <div style="position: absolute; bottom: 30px; left: 20px; right: 80px; color: #fff;">
                    <div class="flex items-center gap-2 mb-2">
                        <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100" class="user-avatar" />
                        <span style="font-weight: 600;">@crypto_queen</span>
                        <button class="btn-primary" style="padding: 4px 12px; font-size: 11px; width: auto;">Follow</button>
                    </div>
                    <p style="font-size: 13px; margin-bottom: 6px;">Riding the midnight code wave 🌊🚀 #CodeWave</p>
                    <div class="text-sm">🎵 Original Audio - SnapWave Sound</div>
                </div>
                <div style="position: absolute; bottom: 30px; right: 16px; display: flex; flex-direction: column; gap: 16px; align-items: center; color: #fff;">
                    <button class="action-btn" style="color: #fff; flex-direction: column;">❤️ <span style="font-size: 11px;">14.2k</span></button>
                    <button class="action-btn" style="color: #fff; flex-direction: column;">💬 <span style="font-size: 11px;">432</span></button>
                    <button class="action-btn" style="color: #fff; flex-direction: column;">🔄 <span style="font-size: 11px;">Share</span></button>
                </div>
            </div>
        </div>
    `;
}

// MESSAGES VIEW
async function renderMessagesView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    container.innerHTML = `
        <div style="display: grid; grid-template-columns: 280px 1fr; height: calc(100vh - 80px); background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden;">
            <div style="border-right: 1px solid var(--border-color); display: flex; flex-direction: column;">
                <div style="padding: 16px; border-bottom: 1px solid var(--border-color); font-weight: 700;">Messages</div>
                <div style="padding: 12px;">
                    <input type="text" class="input-field" placeholder="Search chats..." />
                </div>
                <div style="flex: 1; overflow-y: auto;">
                    <div onclick="selectChat(1, 'Alex Dev')" class="flex items-center gap-3 p-3 hover:bg-[var(--card-hover)] cursor-pointer" style="border-bottom: 1px solid var(--border-color);">
                        <div style="position: relative;">
                            <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100" class="user-avatar" />
                            <div style="width: 10px; height: 10px; background: var(--success); border-radius: 50%; position: absolute; bottom: 0; right: 0; border: 2px solid var(--card-bg);"></div>
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-weight: 600;">Alex Dev</div>
                            <div class="text-sm" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Hey, checked out your latest wave!</div>
                        </div>
                    </div>
                </div>
            </div>
            <div id="chat-conversation-area" style="display: flex; flex-direction: column; background: var(--bg-main);">
                <div style="padding: 16px; border-bottom: 1px solid var(--border-color); font-weight: 600; background: var(--card-bg);">Select a chat to start messaging</div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; color: var(--text-secondary);">No conversation selected</div>
            </div>
        </div>
    `;
}

function selectChat(userId, name) {
    const area = document.getElementById('chat-conversation-area');
    if (!area) return;

    area.innerHTML = `
        <div style="padding: 16px; border-bottom: 1px solid var(--border-color); font-weight: 600; background: var(--card-bg);">💬 ${name}</div>
        <div style="flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px;">
            <div style="align-self: flex-start; background: var(--card-bg); padding: 10px 14px; border-radius: var(--radius-md); max-width: 70%;">Hey, checked out your latest wave!</div>
            <div style="align-self: flex-end; background: #2563EB; color: #fff; padding: 10px 14px; border-radius: var(--radius-md); max-width: 70%;">Thanks! Appreciate it 🙌</div>
        </div>
        <div style="padding: 16px; border-top: 1px solid var(--border-color); background: var(--card-bg); display: flex; gap: 12px;">
            <input type="text" id="chat-msg-input" class="input-field" placeholder="Type a message..." />
            <button onclick="sendChatMessage()" class="btn-primary" style="width: auto; padding: 10px 20px;">Send</button>
        </div>
    `;
}

function sendChatMessage() {
    const input = document.getElementById('chat-msg-input');
    if (!input || !input.value.trim()) return;
    alert('Message sent: ' + input.value);
    input.value = '';
}

// NOTIFICATIONS VIEW
async function renderNotificationsView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    try {
        const data = await api('/notifications');
        state.notifications = data.notifications || [];

        container.innerHTML = `
            <div class="flex justify-between items-center mb-4">
                <h2 style="font-weight: 700; font-size: 18px;">Notifications</h2>
                <button onclick="alert('All marked as read')" class="action-btn" style="color: #06B6D4;">Mark all as read</button>
            </div>
            <div class="flex flex-col gap-2">
                ${state.notifications.length === 0 ? '<div style="color: var(--text-secondary); text-align: center; padding: 40px;">No new notifications</div>' : state.notifications.map(n => `
                    <div class="post-card" style="padding: 14px; display: flex; align-items: center; gap: 12px;">
                        <span style="font-size: 20px;">❤️</span>
                        <div style="flex: 1;">
                            <span style="font-weight: 600;">@${n.actor_username || 'user'}</span> ${n.content}
                            <div class="text-sm">${timeAgo(n.created_at)}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<div style="color: var(--danger);">Failed to load notifications.</div>`;
    }
}

// PROFILE VIEW
async function renderProfileView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    container.innerHTML = `
        <div class="post-card" style="padding: 0; overflow: hidden;">
            <div style="height: 160px; background: var(--primary-gradient);"></div>
            <div style="padding: 20px; position: relative;">
                <img src="${state.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}" style="width: 88px; height: 88px; border-radius: 50%; border: 4px solid var(--card-bg); position: absolute; top: -44px; left: 20px; object-fit: cover;" />
                <div style="display: flex; justify-content: flex-end; margin-bottom: 16px;">
                    <button onclick="switchView('settings')" class="btn-secondary">Edit Profile</button>
                </div>
                <h2 style="font-weight: 700; font-size: 20px; margin-top: 8px;">${state.user.name}</h2>
                <div class="text-sm mb-3">@${state.user.username}</div>
                <p style="margin-bottom: 16px;">Building the future of decentralized social experiences 🌊🚀. Coffee & Code.</p>
                
                <div class="flex gap-4 text-sm" style="margin-bottom: 20px;">
                    <div><strong style="color: var(--text-main);">142</strong> Waves</div>
                    <div><strong style="color: var(--text-main);">1.2k</strong> Followers</div>
                    <div><strong style="color: var(--text-main);">380</strong> Following</div>
                </div>

                <div class="flex gap-2 border-t border-[var(--border-color)] pt-3">
                    <button class="action-btn active" style="color: #06B6D4;">My Waves</button>
                    <button class="action-btn">Liked</button>
                    <button class="action-btn">Saved</button>
                </div>
            </div>
        </div>
    `;
}

// SETTINGS VIEW
function renderSettingsView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    container.innerHTML = `
        <div class="post-card">
            <h2 style="font-weight: 700; font-size: 18px; margin-bottom: 20px;">Account Settings</h2>
            <div style="margin-bottom: 16px;">
                <label class="text-sm">Full Name</label>
                <input type="text" class="input-field mt-2" value="${state.user.name}" />
            </div>
            <div style="margin-bottom: 16px;">
                <label class="text-sm">Bio</label>
                <textarea class="input-field mt-2" rows="3">Building the future of decentralized social experiences 🌊🚀</textarea>
            </div>
            <button onclick="alert('Settings saved successfully!')" class="btn-primary" style="width: auto; padding: 10px 24px;">Save Changes</button>
        </div>
    `;
}

// ADMIN VIEW
async function renderAdminView() {
    const container = document.getElementById('main-content');
    if (!container) return;

    try {
        const stats = await api('/admin/stats');
        container.innerHTML = `
            <h2 style="font-weight: 700; font-size: 20px; margin-bottom: 20px;">🛡️ Admin Dashboard</h2>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px;">
                <div class="widget-card">
                    <div class="text-sm">Total Users</div>
                    <div style="font-size: 28px; font-weight: 800; color: #06B6D4; margin-top: 8px;">${stats.totalUsers}</div>
                </div>
                <div class="widget-card">
                    <div class="text-sm">Total Posts</div>
                    <div style="font-size: 28px; font-weight: 800; color: var(--accent-color); margin-top: 8px;">${stats.totalPosts}</div>
                </div>
            </div>
        `;
    } catch (err) {
        container.innerHTML = `<div style="color: var(--danger);">Access denied or error loading stats.</div>`;
    }
}

// SUGGESTED USERS
function renderSuggestedUsers() {
    const list = document.getElementById('suggested-users-list');
    if (!list) return;

    list.innerHTML = state.suggestedUsers.map(u => `
        <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
                <img src="${u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}" class="user-avatar" style="width: 34px; height: 34px;" />
                <div>
                    <div style="font-weight: 600; font-size: 13px;">${u.name}</div>
                    <div class="text-sm">@${u.username}</div>
                </div>
            </div>
            <button onclick="followUser(${u.id})" class="btn-primary" style="padding: 4px 12px; font-size: 11px; width: auto;">Follow</button>
        </div>
    `).join('');
}

async function followUser(userId) {
    try {
        await api(`/users/${userId}/follow`, { method: 'POST' });
        alert('Successfully followed user!');
    } catch (err) {
        alert(err.message);
    }
}

// UTILS
function timeAgo(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + 'y';
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + 'mo';
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + 'd';
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + 'h';
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + 'm';
    return 'Just now';
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
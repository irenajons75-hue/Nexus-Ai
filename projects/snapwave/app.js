const API_URL = '/api';

let state = {
    token: localStorage.getItem('snapwave_token') || null,
    user: JSON.parse(localStorage.getItem('snapwave_user') || 'null'),
    currentView: 'home',
    posts: [],
    reels: [],
    messagesUsers: [],
    activeChatUser: null,
    chatMessages: [],
    suggestedUsers: []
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

async function api(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(state.token && { 'Authorization': `Bearer ${state.token}` }),
        ...options.headers
    };
    try {
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    } catch (err) {
        console.error('API Error:', err);
        throw err;
    }
}

// --- AUTH VIEWS ---
function renderAuthView(isRegister = false) {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="auth-container">
            <div class="auth-card">
                <div style="font-size: 28px; font-weight: 800; margin-bottom: 8px; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">🌊 SnapWave</div>
                <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 24px;">Ride the wave. Share your moment.</p>
                
                <form onsubmit="handleAuthSubmit(event, ${isRegister})">
                    ${isRegister ? `
                        <div class="form-group">
                            <label class="form-label">Full Name</label>
                            <input type="text" id="name" class="form-input" placeholder="Amina Bello" required />
                        </div>
                        <div class="form-group">
                            <label class="form-label">Username</label>
                            <input type="text" id="username" class="form-input" placeholder="amina_dev" required />
                        </div>
                    ` : ''}
                    <div class="form-group">
                        <label class="form-label">Email Address</label>
                        <input type="email" id="email" class="form-input" placeholder="amina@snapwave.com" required />
                    </div>
                    <div class="form-group">
                        <label class="form-label">Password</label>
                        <input type="password" id="password" class="form-input" placeholder="••••••••" required />
                    </div>
                    <button type="submit" class="btn-primary" style="width: 100%; margin-bottom: 16px;">${isRegister ? 'Create Account' : 'Sign In'}</button>
                </form>

                <p style="text-align: center; font-size: 14px; color: var(--text-secondary);">
                    ${isRegister ? 'Already have an account?' : "Don't have an account?"}
                    <a href="#" onclick="renderAuthView(${!isRegister})" style="color: var(--primary-cyan); font-weight: 600; text-decoration: none; margin-left: 4px;">
                        ${isRegister ? 'Sign In' : 'Sign Up'}
                    </a>
                </p>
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
    localStorage.clear();
    state.token = null;
    state.user = null;
    renderAuthView();
}

// --- MAIN APP SHELL ---
function renderMainApp() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="app-layout">
            <!-- Desktop Sidebar -->
            <aside class="desktop-sidebar">
                <div>
                    <a href="#" class="brand-logo" onclick="switchTab('home')">🌊 <span>SnapWave</span></a>
                    <nav class="nav-links">
                        <a href="#" class="nav-link active" id="nav-home" onclick="switchTab('home')">
                            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                            Home
                        </a>
                        <a href="#" class="nav-link" id="nav-explore" onclick="switchTab('explore')">
                            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                            Explore
                        </a>
                        <a href="#" class="nav-link" id="nav-reels" onclick="switchTab('reels')">
                            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                            Reels
                        </a>
                        <a href="#" class="nav-link" id="nav-messages" onclick="switchTab('messages')">
                            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
                            Messages
                        </a>
                    </nav>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 16px; border-top: 1px solid var(--border-color);">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <img src="${state.user.avatar}" class="avatar" style="width: 38px; height: 38px;" />
                        <div>
                            <div style="font-weight: 600; font-size: 14px;">${state.user.name}</div>
                            <div style="font-size: 12px; color: var(--text-secondary);">@${state.user.username}</div>
                        </div>
                    </div>
                    <button onclick="logout()" title="Logout" style="background: transparent; border: none; color: var(--danger); cursor: pointer; padding: 6px;">
                        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="width: 20px; height: 20px;"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                    </button>
                </div>
            </aside>

            <!-- Main Content Area -->
            <main class="main-content">
                <header class="top-header">
                    <div class="header-search">
                        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="width: 18px; height: 18px; color: var(--text-secondary);"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                        <input type="text" placeholder="Search SnapWave..." id="global-search" oninput="handleSearch(this.value)" />
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span style="font-size: 14px; font-weight: 600;">👋 Hi, ${state.user.name}</span>
                    </div>
                </header>

                <div id="view-container"></div>
            </main>

            <!-- Mobile Bottom Nav -->
            <nav class="mobile-bottom-nav">
                <a href="#" class="mobile-nav-item active" id="mob-home" onclick="switchTab('home')">
                    <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                    Home
                </a>
                <a href="#" class="mobile-nav-item" id="mob-explore" onclick="switchTab('explore')">
                    <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    Explore
                </a>
                <a href="#" class="mobile-nav-item" id="mob-reels" onclick="switchTab('reels')">
                    <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                    Reels
                </a>
                <a href="#" class="mobile-nav-item" id="mob-messages" onclick="switchTab('messages')">
                    <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
                    Chat
                </a>
            </nav>
        </div>
    `;
}

function switchTab(tab) {
    state.currentView = tab;
    document.querySelectorAll('.nav-link, .mobile-nav-item').forEach(el => el.classList.remove('active'));
    const deskEl = document.getElementById(`nav-${tab}`);
    const mobEl = document.getElementById(`mob-${tab}`);
    if (deskEl) deskEl.classList.add('active');
    if (mobEl) mobEl.classList.add('active');

    if (tab === 'home') loadHomeData();
    else if (tab === 'explore') renderExploreView();
    else if (tab === 'reels') loadReelsData();
    else if (tab === 'messages') loadMessagesData();
}

// --- HOME VIEW ---
async function loadHomeData() {
    try {
        const posts = await api('/posts');
        state.posts = posts;
        renderHomeView();
    } catch (err) {
        console.error(err);
    }
}

function renderHomeView() {
    const container = document.getElementById('view-container');
    container.innerHTML = `
        <div class="feed-container">
            <!-- Create Post Box -->
            <div class="create-box">
                <img src="${state.user.avatar}" class="avatar" />
                <input type="text" placeholder="What's riding on your mind today?" onclick="openCreatePostModal()" readonly />
                <button class="btn-primary" onclick="openCreatePostModal()">Post</button>
            </div>

            <!-- Feed Posts -->
            <div id="posts-feed">
                ${state.posts.length === 0 ? '<p style="text-align: center; color: var(--text-secondary); padding: 40px;">No posts yet. Be the first to share!</p>' : 
                    state.posts.map(post => `
                        <div class="card">
                            <div class="post-header">
                                <div class="post-user-info">
                                    <img src="${post.avatar}" class="avatar" />
                                    <div>
                                        <div class="post-author-name">${post.name}</div>
                                        <div class="post-username-time">@${post.username} • ${new Date(post.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                    </div>
                                </div>
                            </div>
                            <div class="post-text">${escapeHtml(post.content || '')}</div>
                            ${post.media ? `<img src="${post.media}" class="post-media" />` : ''}
                            <div class="post-actions">
                                <button class="post-action-btn ${post.isLiked ? 'liked' : ''}" onclick="toggleLike(${post.id})">
                                    ❤️ <span>${post.likes_count}</span>
                                </button>
                                <button class="post-action-btn" onclick="toggleComments(${post.id})">
                                    💬 <span>${post.comments_count}</span>
                                </button>
                            </div>
                            <div id="comments-section-${post.id}" style="display: none; margin-top: 12px;">
                                <div id="comments-list-${post.id}"></div>
                                <div style="display: flex; gap: 8px; margin-top: 10px;">
                                    <input type="text" id="comment-input-${post.id}" placeholder="Write a comment..." class="form-input" style="padding: 8px 12px; font-size: 14px;" />
                                    <button class="btn-primary" style="padding: 8px 16px; font-size: 14px;" onclick="submitComment(${post.id})">Send</button>
                                </div>
                            </div>
                        </div>
                    `).join('')
                }
            </div>
        </div>

        <!-- Create Post Modal -->
        <div id="post-modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; align-items: center; justify-content: center;">
            <div class="card" style="width: 100%; max-width: 500px; margin: 20px;">
                <h3 style="margin-bottom: 16px;">Create New Post</h3>
                <textarea id="modal-content" placeholder="Share your moment with the wave..." class="form-input" style="height: 120px; resize: none; margin-bottom: 14px;"></textarea>
                <input type="text" id="modal-media" placeholder="Image URL (optional)" class="form-input" style="margin-bottom: 20px;" />
                <div style="display: flex; justify-content: flex-end; gap: 10px;">
                    <button class="btn-outline" onclick="closeCreatePostModal()">Cancel</button>
                    <button class="btn-primary" onclick="submitPost()">Publish</button>
                </div>
            </div>
        </div>
    `;
}

function openCreatePostModal() {
    document.getElementById('post-modal').style.display = 'flex';
}
function closeCreatePostModal() {
    document.getElementById('post-modal').style.display = 'none';
}

async function submitPost() {
    const content = document.getElementById('modal-content').value;
    const media = document.getElementById('modal-media').value;
    if (!content && !media) return alert('Please enter text or image URL.');

    try {
        await api('/posts', { method: 'POST', body: JSON.stringify({ content, media }) });
        closeCreatePostModal();
        loadHomeData();
    } catch (err) {
        alert(err.message);
    }
}

async function toggleLike(postId) {
    try {
        await api(`/posts/${postId}/like`, { method: 'POST' });
        loadHomeData();
    } catch (err) {
        alert(err.message);
    }
}

async function toggleComments(postId) {
    const sec = document.getElementById(`comments-section-${postId}`);
    if (sec.style.display === 'none') {
        sec.style.display = 'block';
        const res = await api(`/posts/${postId}/comments`);
        const list = document.getElementById(`comments-list-${postId}`);
        list.innerHTML = res.length === 0 ? '<p style="font-size: 13px; color: var(--text-secondary);">No comments yet.</p>' :
            res.map(c => `
                <div style="display: flex; gap: 10px; margin-bottom: 8px; font-size: 13px;">
                    <img src="${c.avatar}" class="avatar" style="width: 28px; height: 28px;" />
                    <div><span style="font-weight: 600;">${c.name}</span> ${escapeHtml(c.text)}</div>
                </div>
            `).join('');
    } else {
        sec.style.display = 'none';
    }
}

async function submitComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const text = input.value;
    if (!text) return;
    try {
        await api(`/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ text }) });
        input.value = '';
        toggleComments(postId);
        toggleComments(postId); // refresh
        loadHomeData();
    } catch (err) {
        alert(err.message);
    }
}

// --- EXPLORE VIEW ---
async function renderExploreView() {
    const container = document.getElementById('view-container');
    container.innerHTML = `
        <div class="feed-container">
            <h2 style="margin-bottom: 20px;">Explore Trending</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px;">
                <div class="card" style="cursor: pointer; padding: 12px;" onclick="alert('#SnapWave trend: Over 10k posts today!')">
                    <div style="font-weight: 700; color: var(--primary-cyan);">#SnapWave</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">14.2k posts</div>
                </div>
                <div class="card" style="cursor: pointer; padding: 12px;" onclick="alert('#LagosTech trend: Silicon Lagoon is booming!')">
                    <div style="font-weight: 700; color: var(--primary-cyan);">#LagosTech</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">8.9k posts</div>
                </div>
                <div class="card" style="cursor: pointer; padding: 12px;" onclick="alert('#Afrobeats trend: Global takeover!')">
                    <div style="font-weight: 700; color: var(--primary-cyan);">#Afrobeats</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">22.5k posts</div>
                </div>
            </div>
        </div>
    `;
}

// --- REELS VIEW ---
async function loadReelsData() {
    try {
        const reels = await api('/reels');
        state.reels = reels;
        renderReelsView();
    } catch (err) {
        console.error(err);
    }
}

function renderReelsView() {
    const container = document.getElementById('view-container');
    container.innerHTML = `
        <div style="max-width: 400px; margin: 20px auto; height: calc(100vh - 140px); overflow-y: scroll; scroll-snap-type: y mandatory; border-radius: var(--radius-lg);">
            ${state.reels.map(reel => `
                <div style="height: 100%; width: 100%; scroll-snap-align: start; position: relative; background: #000; display: flex; align-items: center; justify-content: center; border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 20px;">
                    <video src="${reel.video_url}" autoplay loop muted playsinline style="width: 100%; height: 100%; object-fit: cover;"></video>
                    <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 20px; background: linear-gradient(to top, rgba(0,0,0,0.8), transparent); display: flex; justify-content: space-between; align-items: flex-end;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                                <img src="${reel.avatar}" class="avatar" style="width: 36px; height: 36px;" />
                                <span style="font-weight: 600; font-size: 14px;">${reel.name}</span>
                            </div>
                            <p style="font-size: 13px; color: #e2e8f0;">${escapeHtml(reel.caption)}</p>
                        </div>
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 6px;">
                            <button style="background: transparent; border: none; color: #fff; cursor: pointer; font-size: 20px;">❤️</button>
                            <span style="font-size: 12px; font-weight: 600;">${reel.likes_count}</span>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// --- MESSAGES VIEW ---
async function loadMessagesData() {
    try {
        const users = await api('/messages/users');
        state.messagesUsers = users;
        renderMessagesView();
    } catch (err) {
        console.error(err);
    }
}

function renderMessagesView() {
    const container = document.getElementById('view-container');
    container.innerHTML = `
        <div style="max-width: 800px; margin: 20px auto; display: grid; grid-template-columns: 280px 1fr; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); height: calc(100vh - 120px); overflow: hidden;">
            <div style="border-right: 1px solid var(--border-color); overflow-y: auto;">
                <div style="padding: 16px; font-weight: 700; border-bottom: 1px solid var(--border-color);">Messages</div>
                ${state.messagesUsers.map(u => `
                    <div onclick="selectChatUser(${u.id}, '${u.name}', '${u.avatar}')" style="display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.02); transition: var(--transition);" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'">
                        <img src="${u.avatar}" class="avatar" style="width: 38px; height: 38px;" />
                        <div>
                            <div style="font-weight: 600; font-size: 14px;">${u.name}</div>
                            <div style="font-size: 12px; color: var(--text-secondary);">@${u.username}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div id="chat-pane" style="display: flex; flex-direction: column; justify-content: center; align-items: center; color: var(--text-secondary);">
                <p>Select a conversation to start chatting 💬</p>
            </div>
        </div>
    `;
}

async function selectChatUser(userId, name, avatar) {
    state.activeChatUser = { id: userId, name, avatar };
    const chatPane = document.getElementById('chat-pane');
    
    const messages = await api(`/messages/${userId}`);
    state.chatMessages = messages;

    chatPane.innerHTML = `
        <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 12px; width: 100%; background: rgba(18,26,43,0.5);">
            <img src="${avatar}" class="avatar" style="width: 36px; height: 36px;" />
            <div style="font-weight: 600; font-size: 15px; color: #fff;">${name}</div>
        </div>
        <div id="chat-messages-list" style="flex: 1; width: 100%; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
            ${messages.map(m => `
                <div style="align-self: ${m.sender_id === state.user.id ? 'flex-end' : 'flex-start'}; background: ${m.sender_id === state.user.id ? 'var(--primary-blue)' : 'var(--bg-main)'}; padding: 10px 14px; border-radius: var(--radius-md); max-width: 70%; font-size: 14px;">
                    ${escapeHtml(m.text)}
                </div>
            `).join('')}
        </div>
        <div style="padding: 14px; border-top: 1px solid var(--border-color); display: flex; gap: 10px; width: 100%;">
            <input type="text" id="chat-input" placeholder="Type a message..." class="form-input" onkeypress="if(event.key==='Enter') sendChatMessage()" />
            <button class="btn-primary" onclick="sendChatMessage()">Send</button>
        </div>
    `;
    const list = document.getElementById('chat-messages-list');
    list.scrollTop = list.scrollHeight;
}

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value;
    if (!text || !state.activeChatUser) return;

    try {
        await api('/messages', { method: 'POST', body: JSON.stringify({ receiver_id: state.activeChatUser.id, text }) });
        input.value = '';
        selectChatUser(state.activeChatUser.id, state.activeChatUser.name, state.activeChatUser.avatar);
    } catch (err) {
        alert(err.message);
    }
}

function handleSearch(query) {
    state.searchQuery = query;
}

function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
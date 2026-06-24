// ---------------- DOM Elements ---------------- //
const sidebar = document.getElementById('sidebar');
const mobileOverlay = document.getElementById('mobile-overlay');
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
const mobileCloseBtn = document.getElementById('mobile-close-btn');

const historyList = document.getElementById('history-list');
const newChatBtn = document.getElementById('new-chat-btn');
const resetCurrentBtn = document.getElementById('reset-current-btn');

const chatContainer = document.getElementById('chat-container');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

// ---------------- State ---------------- //
const STORAGE_KEY = "ai_discovery_sessions";
let sessions = [];
let currentSessionId = null;

const INITIAL_MESSAGE = "Hi there! 👋 I'm here to help you find the best solution for whatever you're looking for today. What's on your mind?";

// ---------------- Initialize ---------------- //
function init() {
    loadSessions();
    if (sessions.length === 0) {
        createNewSession();
    } else {
        // Load the most recent session by default
        loadSession(sessions[0].id);
    }
    setupSidebarToggle();
}

function loadSessions() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            sessions = JSON.parse(saved);
        } catch (e) {
            console.error("Parse error", e);
            sessions = [];
        }
    }
}

function saveSessions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    renderSidebar();
}

// ---------------- Session Management ---------------- //
function createNewSession() {
    const newId = Date.now().toString();
    const newSession = {
        id: newId,
        title: "New Discovery",
        messages: [
            { role: 'assistant', content: INITIAL_MESSAGE }
        ]
    };
    // Add to beginning of array
    sessions.unshift(newSession);
    saveSessions();
    loadSession(newId);

    if (window.innerWidth < 768) {
        closeSidebar();
    }
}

function loadSession(id) {
    currentSessionId = id;
    const session = sessions.find(s => s.id === id);
    if (!session) return;

    chatContainer.innerHTML = '';
    session.messages.forEach((msg, index) => {
        // Don't animate old messages
        appendMessage(msg.role, msg.content, index === session.messages.length - 1);
    });

    renderSidebar();
    scrollToBottom(true);

    if (window.innerWidth < 768) {
        closeSidebar();
    }
}

function updateSessionTitle(titleText) {
    const session = sessions.find(s => s.id === currentSessionId);
    if (session && session.title === "New Discovery") {
        session.title = titleText.substring(0, 25) + (titleText.length > 25 ? "..." : "");
        saveSessions();
    }
}

// ---------------- Sidebar Rendering ---------------- //
function renderSidebar() {
    historyList.innerHTML = '';

    sessions.forEach(session => {
        const btn = document.createElement('button');
        const isActive = session.id === currentSessionId;

        btn.className = `w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2 group truncate ${isActive
                ? 'bg-blue-50 text-blue-700 font-medium'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`;

        btn.innerHTML = `
            <i class="fa-regular ${isActive ? 'fa-folder-open text-blue-600' : 'fa-message text-slate-400 group-hover:text-slate-600'} w-4"></i>
            <span class="truncate flex-1">${session.title}</span>
        `;

        btn.addEventListener('click', () => loadSession(session.id));
        historyList.appendChild(btn);
    });
}

// Sidebar Mobile Toggle
function setupSidebarToggle() {
    sidebarToggleBtn.addEventListener('click', openSidebar);
    mobileCloseBtn.addEventListener('click', closeSidebar);
    mobileOverlay.addEventListener('click', closeSidebar);
}

function openSidebar() {
    sidebar.classList.remove('hidden');
    sidebar.classList.add('absolute', 'h-screen', 'shadow-2xl');
    mobileOverlay.classList.remove('hidden');
}

function closeSidebar() {
    sidebar.classList.add('hidden');
    sidebar.classList.remove('absolute', 'h-screen', 'shadow-2xl');
    mobileOverlay.classList.add('hidden');
}

// ---------------- Chat UI Helpers ---------------- //
let isUserScrolling = false;

chatContainer.addEventListener('scroll', () => {
    const isAtBottom = chatContainer.scrollHeight - chatContainer.scrollTop - chatContainer.clientHeight < 50;
    isUserScrolling = !isAtBottom;
});

function scrollToBottom(force = false) {
    if (!isUserScrolling || force) {
        setTimeout(() => {
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }, 10);
    }
}

function appendMessage(role, content, animate = true) {
    const wrapper = document.createElement('div');
    wrapper.classList.add('flex', 'w-full');
    if (role === 'user') {
        wrapper.classList.add('justify-end', 'pl-10');
    } else {
        wrapper.classList.add('pr-10');
    }

    const bubble = document.createElement('div');
    bubble.classList.add('msg-bubble', 'px-5', 'py-3.5', 'markdown-body', 'shadow-sm');

    if (role === 'user') {
        bubble.classList.add('user-msg');
        bubble.textContent = content;
    } else {
        bubble.classList.add('ai-msg');
        bubble.innerHTML = DOMPurify.sanitize(marked.parse(content));
    }

    if (!animate) {
        bubble.style.animation = 'none';
        bubble.style.opacity = '1';
        bubble.style.transform = 'translateY(0)';
    }

    wrapper.appendChild(bubble);
    chatContainer.appendChild(wrapper);
    scrollToBottom(true);
    return bubble;
}

function showTypingIndicator() {
    const wrapper = document.createElement('div');
    wrapper.id = 'typing-indicator';
    wrapper.classList.add('flex', 'w-full');

    const bubble = document.createElement('div');
    bubble.classList.add('ai-msg', 'px-5', 'py-4', 'msg-bubble', 'shadow-sm', 'flex', 'items-center', 'gap-3');

    bubble.innerHTML = `
        <div class="typing-indicator m-0">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
        <span class="text-xs text-slate-500 font-medium animate-pulse">Thinking...</span>
    `;

    wrapper.appendChild(bubble);
    chatContainer.appendChild(wrapper);
    scrollToBottom(true);
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) indicator.remove();
}

// ---------------- Actions ---------------- //
newChatBtn.addEventListener('click', createNewSession);

resetCurrentBtn.addEventListener('click', () => {
    if (confirm("Clear this conversation and start fresh?")) {
        sessions = sessions.filter(s => s.id !== currentSessionId);
        if (sessions.length === 0) {
            createNewSession();
        } else {
            saveSessions();
            loadSession(sessions[0].id);
        }
    }
});

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text) return;

    // Output User Message
    userInput.value = '';
    userInput.disabled = true;
    sendBtn.disabled = true;

    const session = sessions.find(s => s.id === currentSessionId);

    // Auto title update on first user message
    if (session.messages.length === 1) {
        updateSessionTitle(text);
    }

    session.messages.push({ role: 'user', content: text });
    saveSessions();
    appendMessage('user', text, true);

    showTypingIndicator();

    try {
        // We only send messages to the backend, system prompt is added there
        const response = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: session.messages })
        });

        console.log("DEBUG: Fetch response status:", response.status, response.statusText);
        console.log("DEBUG: Response headers:", [...response.headers.entries()]);

        removeTypingIndicator();

        if (!response.ok) {
            const errorText = await response.text();
            console.error("DEBUG: Fetch failed", response.status, response.statusText, errorText);
            throw new Error(`Server returned ${response.status}: ${errorText}`);
        }

        // Prepare streaming bubble
        const wrapper = document.createElement('div');
        wrapper.classList.add('flex', 'w-full', 'pr-10');
        const bubble = document.createElement('div');
        bubble.classList.add('msg-bubble', 'px-5', 'py-3.5', 'markdown-body', 'ai-msg', 'shadow-sm');
        wrapper.appendChild(bubble);
        chatContainer.appendChild(wrapper);

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let aiFullResponse = "";

        console.log("DEBUG: Starting stream reader");

        // Read stream word-by-word / chunk-by-chunk
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                console.log("DEBUG: Stream reader done");
                break;
            }
            
            const chunk = decoder.decode(value, { stream: true });
            if (chunk) {
                console.log("DEBUG: Received chunk:", chunk.substring(0, 30), "...");
                aiFullResponse += chunk;
                
                // Incrementally parse markdown
                bubble.innerHTML = DOMPurify.sanitize(marked.parse(aiFullResponse));
                scrollToBottom();
            } else {
                console.log("DEBUG: Received empty chunk");
            }
        }

        // Final save
        session.messages.push({ role: 'assistant', content: aiFullResponse });
        saveSessions();

    } catch (error) {
        removeTypingIndicator();
        console.error("API Error:", error);
        appendMessage('assistant', "I'm having a little trouble connecting right now. Please try again soon.", true);
    } finally {
        userInput.disabled = false;
        sendBtn.disabled = false;
        userInput.focus();
    }
});

// Run Init
window.addEventListener('load', init);

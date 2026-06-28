document.addEventListener('DOMContentLoaded', () => {
  const ACCESS_KEY = 'AB492MD291';
  const accessOverlay = document.getElementById('accessOverlay');
  const appShell = document.getElementById('appShell');
  const accessKeyInput = document.getElementById('accessKeyInput');
  const unlockButton = document.getElementById('unlockButton');
  const accessError = document.getElementById('accessError');
  const promptInput = document.getElementById('promptInput');
  const sendButton = document.getElementById('sendButton');
  const conversation = document.getElementById('conversation');
  const clearButton = document.getElementById('clearButton');
  const imageButton = document.getElementById('imageButton');
  const imagePromptBox = document.getElementById('imagePromptBox');
  const imagePromptInput = document.getElementById('imagePromptInput');
  const newChatBtn = document.getElementById('newChatBtn');
  const signOutButton = document.getElementById('signOutButton');
  const chatHistoryList = document.getElementById('chatHistoryList');
  const shareLinkCode = document.getElementById('shareLink');
  const copyShareButton = document.getElementById('copyShareButton');

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}



let imageMode = false;
let chatSessions = [];
let activeSessionId = null;

function isImagePrompt(value) {
  const text = (value || '').toLowerCase();
  return /(create|generate|make|draw|image|picture|art|poster|illustration|visual|photo|render|depict|show)/i.test(text)
    && /(image|picture|art|poster|illustration|visual|photo|render|draw|create|make|depict|show)/i.test(text);
}

function setImageMode(active) {
  imageMode = active;
  imageButton.classList.toggle('active', active);
  imageButton.textContent = active ? 'Image mode' : 'Create image';
  imagePromptBox.classList.toggle('hidden', !active);
  promptInput.placeholder = active ? 'Ask anything…' : 'Ask anything…';
}

function createSession(title) {
  const session = {
    id: Date.now().toString(),
    title,
    messages: []
  };
  chatSessions.unshift(session);
  activeSessionId = session.id;
  renderHistory();
  return session;
}

function ensureActiveSession() {
  if (!activeSessionId) {
    createSession('New chat');
    return chatSessions[0];
  }
  return chatSessions.find((session) => session.id === activeSessionId) || createSession('New chat');
}

function renderHistory() {
  chatHistoryList.innerHTML = '';
  chatSessions.forEach((session) => {
    const btn = document.createElement('button');
    btn.className = `chat-history-item ${session.id === activeSessionId ? 'active' : ''}`;
    btn.type = 'button';
    btn.textContent = session.title;
    btn.addEventListener('click', () => {
      activeSessionId = session.id;
      renderHistory();
      renderSession();
    });
    chatHistoryList.appendChild(btn);
  });
}

function renderSession() {
  const session = ensureActiveSession();
  conversation.innerHTML = '';
  session.messages.forEach((message) => {
    const role = message.role === 'assistant' ? 'assistant' : 'user';
    addMessage(message.text, role, message.imageUrl);
  });
}

function addMessage(text, role = 'assistant', imageUrl = null) {
  const article = document.createElement('article');
  article.className = `message ${role}`;
  const prefix = role === 'assistant' ? 'WORMGPT · ready' : 'You · now';
  article.innerHTML = `
    <div class="avatar">${role === 'assistant' ? 'AI' : 'U'}</div>
    <div>
      <p class="message-meta">${prefix}</p>
      <p>${escapeHtml(text)}</p>
      ${imageUrl ? `<img class="message-image" src="${imageUrl}" alt="Generated image" />` : ''}
    </div>
  `;
  conversation.appendChild(article);
  conversation.scrollTop = conversation.scrollHeight;
}

function saveMessageToSession(text, role, imageUrl = null) {
  // Disabled persistent saved chats per user request — keep only in-memory conversation
  const session = ensureActiveSession();
  session.messages.push({ text, role, imageUrl });
}

function setBusy(isBusy) {
  promptInput.disabled = isBusy;
  sendButton.disabled = isBusy;
  sendButton.textContent = isBusy ? 'Working…' : 'Run';
}

function startConversation() {
  if (!activeSessionId) {
    createSession('New chat');
  }
  conversation.innerHTML = '';
  setImageMode(false);
  const session = ensureActiveSession();
  if (session.messages.length === 0) {
    session.messages.push({ text: 'Ask anything. I can answer quickly or generate an image when you say so.', role: 'assistant' });
  }
  renderSession();
}

function unlockApp() {
  if (accessKeyInput.value === ACCESS_KEY) {
    // show success first (overlay remains visible briefly)
    accessError.innerHTML = '<span class="access-success">ACCESS GRANTED SIGNING IN</span>';
    createUnlockSparks();
    // persist access and then reveal app after animation
    localStorage.setItem('wormgpt_access', ACCESS_KEY);
    setTimeout(() => {
      accessOverlay.classList.add('hidden');
      appShell.classList.remove('hidden');
      accessError.textContent = '';
      startConversation();
      promptInput.focus();
    }, 800);
  } else {
    accessError.textContent = 'Incorrect key.';
  }
}

// Star follower
function initStarFollower() {
  const star = document.createElement('div');
  star.className = 'star-follower';
  document.body.appendChild(star);
  const sparkPool = [];
  function spawnSpark(x, y) {
    const s = document.createElement('div');
    s.className = 'star-spark';
    document.body.appendChild(s);
    s.style.left = x + 'px'; s.style.top = y + 'px';
    requestAnimationFrame(() => {
      s.style.transform = `translate3d(${(Math.random()-0.5)*80}px, ${(Math.random()-0.5)*80}px, 0) scale(0.2)`;
      s.style.opacity = '0';
    });
    setTimeout(() => s.remove(), 600);
  }
  let tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    star.style.left = tx + 'px'; star.style.top = ty + 'px';
    if (Math.random() > 0.92) spawnSpark(tx + (Math.random()*20-10), ty + (Math.random()*20-10));
  });
}

function createUnlockSparks() {
  const rect = accessOverlay.querySelector('.access-card')?.getBoundingClientRect();
  const cx = rect ? rect.left + rect.width/2 : window.innerWidth/2;
  const cy = rect ? rect.top + rect.height/2 : window.innerHeight/2;
  for (let i=0;i<8;i++) {
    const s = document.createElement('div');
    s.className = 'star-spark';
    document.body.appendChild(s);
    s.style.left = cx + 'px'; s.style.top = cy + 'px';
    requestAnimationFrame(() => {
      s.style.transform = `translate3d(${(Math.random()-0.5)*220}px, ${(Math.random()-0.5)*220}px,0) scale(0.2)`;
      s.style.opacity = '0';
    });
    setTimeout(() => s.remove(), 900);
  }
}

function signOut() {
  localStorage.removeItem('wormgpt_access');
  accessOverlay.classList.remove('hidden');
  appShell.classList.add('hidden');
  accessKeyInput.value = '';
  accessError.textContent = '';
  accessKeyInput.focus();
}

function handleSend(isImage = false) {
  const value = promptInput.value.trim();
  if (!value) return;

  saveMessageToSession(value, 'user');
  addMessage(value, 'user');
  promptInput.value = '';
  setBusy(true);

  // Only generate images when explicitly requested (imageMode or image button)
  const shouldUseImage = isImage || imageMode;

  if (shouldUseImage) {
    const loadingMessage = document.createElement('article');
    loadingMessage.className = 'message assistant';
    loadingMessage.innerHTML = `
      <div class="avatar">AI</div>
      <div>
        <p class="message-meta">WORMGPT · generating</p>
        <p>Creating the image…</p>
      </div>
    `;
    conversation.appendChild(loadingMessage);

    fetch('/api/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: value })
    })
      .then(async (response) => {
        const contentType = (response.headers.get && response.headers.get('content-type')) || '';
        const text = await response.text();
        if (!contentType.toLowerCase().includes('application/json')) {
          throw new Error(text || `Image request failed (status ${response.status})`);
        }
        let data = {};
        try { data = JSON.parse(text); } catch (e) { throw new Error(`Invalid JSON from image endpoint: ${e.message}`); }
        conversation.removeChild(loadingMessage);
        const responseText = data.response || 'Generated image';
        saveMessageToSession(responseText, 'assistant', data.imageUrl);
        addMessage(responseText, 'assistant', data.imageUrl);
      })
      .catch((error) => {
        conversation.removeChild(loadingMessage);
        addMessage(`Image error: ${error.message}`, 'assistant');
      })
      .finally(() => {
        // return to normal mode after image generation attempt
        setImageMode(false);
        setBusy(false);
        promptInput.focus();
      });
    return;
  }

  const loadingMessage = document.createElement('article');
  loadingMessage.className = 'message assistant';
  loadingMessage.innerHTML = `
    <div class="avatar">AI</div>
    <div>
      <p class="message-meta">WORMGPT · thinking</p>
      <p>Generating a short answer…</p>
    </div>
  `;
  conversation.appendChild(loadingMessage);

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: value,
      model: 'llama3.2:3b'
    })
    })
    .then(async (response) => {
      const contentType = (response.headers.get && response.headers.get('content-type')) || '';
      const text = await response.text();
      if (!contentType.toLowerCase().includes('application/json')) {
        // server returned HTML or plain text — surface it
        throw new Error(text || `Non-JSON response (status ${response.status})`);
      }
      let json = {};
      try { json = JSON.parse(text); } catch (e) {
        throw new Error(`Invalid JSON response: ${e.message}`);
      }
      if (!response.ok) {
        const err = json && (json.error || json.message) ? (json.error || json.message) : JSON.stringify(json || {});
        throw new Error(err || 'Request failed');
      }
      return json;
    })
    .then((data) => {
      conversation.removeChild(loadingMessage);
      if (data.imageUrl) {
        const responseText = data.response || 'Generated image';
        saveMessageToSession(responseText, 'assistant', data.imageUrl);
        addMessage(responseText, 'assistant', data.imageUrl);
      } else {
        saveMessageToSession(data.response || 'No response returned.', 'assistant');
        addMessage(data.response || 'No response returned.', 'assistant');
      }
    })
    .catch((error) => {
      conversation.removeChild(loadingMessage);
      addMessage(`Connection issue: ${error.message}`, 'assistant');
    })
    .finally(() => {
      setBusy(false);
      promptInput.focus();
    });
}

unlockButton.addEventListener('click', unlockApp);
accessKeyInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') unlockApp();
});

sendButton.addEventListener('click', () => {
  if (imageMode) {
    const imageValue = imagePromptInput.value.trim();
    if (imageValue) {
      promptInput.value = imageValue;
      imagePromptInput.value = '';
    }
  }
  handleSend(imageMode);
});
promptInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    if (imageMode) {
      const imageValue = imagePromptInput.value.trim();
      if (imageValue) {
        promptInput.value = imageValue;
        imagePromptInput.value = '';
      }
    }
    handleSend(imageMode);
  }
});
imagePromptInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    const imageValue = imagePromptInput.value.trim();
    if (imageValue) {
      promptInput.value = imageValue;
      imagePromptInput.value = '';
      handleSend(true);
    }
  }
});

imageButton.addEventListener('click', () => {
  if (!imageMode) {
    setImageMode(true);
    addMessage('Describe the image you want, then press Run.', 'assistant');
    imagePromptInput.focus();
    return;
  }
  const promptValue = imagePromptInput.value.trim();
  if (promptValue) {
    setImageMode(false);
    handleSend(true);
    promptInput.value = promptValue;
    promptInput.focus();
  }
});
clearButton.addEventListener('click', startConversation);
function createNewChat() {
  // create a fresh session and clear conversation view
  const session = createSession('New chat');
  conversation.innerHTML = '';
  setImageMode(false);
  session.messages.push({ text: 'Ask anything. I can answer quickly or generate an image when you say so.', role: 'assistant' });
  renderSession();
}
newChatBtn.addEventListener('click', createNewChat);
signOutButton.addEventListener('click', signOut);

// sign-out modal handlers
const signOutModal = document.getElementById('signOutModal');
const confirmSignOut = document.getElementById('confirmSignOut');
const cancelSignOut = document.getElementById('cancelSignOut');
signOutButton.addEventListener('click', () => {
  signOutModal.classList.remove('hidden');
});
cancelSignOut.addEventListener('click', () => {
  signOutModal.classList.add('hidden');
});
confirmSignOut.addEventListener('click', () => {
  // play a quick fade animation then sign out
  signOutModal.querySelector('.signout-card').style.transform = 'scale(0.96)';
  setTimeout(() => {
    signOut();
  }, 220);
});

copyShareButton.addEventListener('click', () => {
  if (!shareLinkCode.textContent) return;
  navigator.clipboard.writeText(shareLinkCode.textContent.trim())
    .then(() => {
      copyShareButton.textContent = 'Copied!';
      setTimeout(() => { copyShareButton.textContent = 'Copy'; }, 1800);
    })
    .catch(() => {
      copyShareButton.textContent = 'Copy failed';
    });
});

async function loadShareLink() {
  try {
    const response = await fetch('/api/info');
    if (!response.ok) throw new Error('Unable to load share info');
    const json = await response.json();
    if (json.url) {
      shareLinkCode.textContent = json.url;
      document.getElementById('shareCard').classList.remove('hidden');
    }
  } catch (error) {
    console.warn('Share info load failed:', error.message);
  }
}

if (localStorage.getItem('wormgpt_access') === ACCESS_KEY) {
  accessOverlay.classList.add('hidden');
  appShell.classList.remove('hidden');
  startConversation();
  loadShareLink();
}
renderHistory();

// init visual flourishes
  initStarFollower();
});

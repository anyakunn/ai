// Default configuration values
const DEFAULTS = {
  endpoint: 'https://openrouter.ai/api/v1/chat/completions',
  apiKey: '',
  model: 'openrouter/free'
};

// Persisted config key
const CONFIG_KEY = 'chatbot_config';

// DOM elements
const settingsToggle = document.getElementById('settingsToggle');
const settingsPanel = document.getElementById('settingsPanel');
const endpointInput = document.getElementById('endpointInput');
const apiKeyInput = document.getElementById('apiKeyInput');
const modelInput = document.getElementById('modelInput');
const clearChatBtn = document.getElementById('clearChatBtn');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messagesDiv = document.getElementById('messages');

// Initialize config from localStorage
function loadConfig() {
  const saved = localStorage.getItem(CONFIG_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    endpointInput.value = parsed.endpoint || DEFAULTS.endpoint;
    apiKeyInput.value = parsed.apiKey || '';
    modelInput.value = parsed.model || DEFAULTS.model;
  } else {
    endpointInput.value = DEFAULTS.endpoint;
    modelInput.value = DEFAULTS.model;
    saveConfig();
  }
}

// Save config to localStorage
function saveConfig() {
  const config = {
    endpoint: endpointInput.value.trim() || DEFAULTS.endpoint,
    apiKey: apiKeyInput.value.trim(),
    model: modelInput.value.trim() || DEFAULTS.model
  };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

// Apply config values from DOM
function getConfig() {
  return {
    endpoint: endpointInput.value.trim() || DEFAULTS.endpoint,
    apiKey: apiKeyInput.value.trim() || '',
    model: modelInput.value.trim() || DEFAULTS.model
  };
}

// Escape HTML entities
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Append a message bubble
function appendMessage(role, content) {
  const div = document.createElement('div');
  div.className = `message ${role}`;
  div.innerHTML = escapeHtml(content);
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Auto-resize textarea
function autoResize() {
  messageInput.style.height = 'auto';
  const height = Math.min(messageInput.scrollHeight, 120);
  messageInput.style.height = height + 'px';
}

// Send message to OpenRouter
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;

  const { endpoint, apiKey, model } = getConfig();

  if (!apiKey) {
    appendMessage('bot', 'Error: Please enter an API key first.');
    return;
  }

  messageInput.value = '';
  autoResize();
  appendMessage('user', text);

  const conversation = [
    { role: 'user', content: text }
  ];

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: conversation
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Server ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'No response.';
    appendMessage('bot', reply);
  } catch (err) {
    appendMessage('bot', 'Error: ' + err.message);
  }

  saveConfig();
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();

  // Settings toggle functionality
  if (settingsToggle && settingsPanel) {
    settingsToggle.addEventListener('click', () => {
      const isExpanded = settingsToggle.getAttribute('aria-expanded') === 'true';
      settingsToggle.setAttribute('aria-expanded', !isExpanded);
      settingsPanel.style.display = isExpanded ? 'none' : 'flex';
    });
  }

  // Clear chat functionality
  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear the chat history?')) {
        messagesDiv.innerHTML = '';
      }
    });
  }

  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('input', autoResize);

  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
});

[endpointInput, apiKeyInput, modelInput].forEach(el => {
  el.addEventListener('change', saveConfig);
});

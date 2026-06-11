// Connexion toujours active (backend fixe)
var isConnected = true;
var backendUrl = "http://localhost:3001";

// ─── Helpers ──────────────────────────────────────────────
function nowTime() {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function stripHtml(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatBotReply(text) {
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:var(--sky);padding:1px 5px;border-radius:4px;font-family:monospace;font-size:0.85em">$1</code>')
    .replace(/\n/g, '<br>');
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function sendQuick(q) {
  document.getElementById('user-input').value = q;
  sendMessage();
}

// ─── Cooldown 60 secondes ─────────────────────────────────
var COOLDOWN_MS = 60000;
var cooldownTimer = null;

function startCooldown() {
  var btn   = document.getElementById('send-btn');
  var input = document.getElementById('user-input');
  var remaining = COOLDOWN_MS / 1000;

  btn.disabled   = true;
  input.disabled = true;
  input.placeholder = 'Disponible dans ' + remaining + 's\u2026';

  cooldownTimer = setInterval(function () {
    remaining--;
    if (remaining <= 0) {
      clearInterval(cooldownTimer);
      cooldownTimer = null;
      btn.disabled   = false;
      input.disabled = false;
      input.placeholder = 'Posez votre question sur les bassins\u2026';
      showToast('Vous pouvez poser une nouvelle question', 'success');
    } else {
      input.placeholder = 'Disponible dans ' + remaining + 's\u2026';
    }
  }, 1000);
}

// ─── Affichage des messages ───────────────────────────────
function addMsg(role, html) {
  const container = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  const ts = nowTime();
  msgTimestamps.push({ role, time: ts, html });

  const avatarBot = `<div class="avatar bot">
    <img src="images/poisson1.jpg" alt="AQIA" style="width:28px;height:28px;object-fit:cover;border-radius:50%;">
  </div>`;

  const avatarUser = `<div class="avatar user">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2E6E9E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  </div>`;

  row.innerHTML = `
    ${role === 'bot' ? avatarBot : ''}
    <div class="bubble">${html}</div>
    ${role === 'user' ? avatarUser : ''}
  `;
  container.appendChild(row);
  container.scrollTop = container.scrollHeight;
  return row;
}

function addTyping() {
  const container = document.getElementById('messages');
  const row = document.createElement('div');
  row.className = 'msg-row bot';
  row.id = 'typing-row';
  row.innerHTML = `<div class="avatar bot">
    <img src="images/poisson1.jpg" alt="AQIA" style="width:28px;height:28px;object-fit:cover;border-radius:50%;">
  </div><div class="bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
  container.appendChild(row);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById('typing-row');
  if (t) t.remove();
}

// ─── Envoi d'un message ───────────────────────────────────
async function sendMessage() {
  const input    = document.getElementById('user-input');
  const question = input.value.trim();
  if (!question) return;

  if (cooldownTimer !== null) return;

  addMsg('user', escapeHtml(question));
  chatHistory.push({ role: 'user', content: question });
  input.value = '';
  input.style.height = 'auto';

  const btn = document.getElementById('send-btn');
  btn.disabled = true;
  addTyping();

  try {
    const res = await fetch(`${backendUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history: chatHistory }),
      signal: AbortSignal.timeout(90000)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.error || `HTTP ${res.status}`);
    }

    const data = await res.json();
    removeTyping();

    const formattedAnswer = formatBotReply(data.answer);
    addMsg('bot', formattedAnswer);
    chatHistory.push({ role: 'assistant', content: data.answer });

  } catch (err) {
    removeTyping();
    addMsg('bot', `<strong>Erreur :</strong> ${escapeHtml(err.message)}`);
  }

  startCooldown();
}
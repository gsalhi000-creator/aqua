// ─── Historique des conversations (PostgreSQL) ─────────────
var conversations = [];
var currentConvId = null;
const API = '/api/conversations';

// ─── Chargement depuis le backend ─────────────────────────
async function loadConvsFromDB() {
  try {
    const res  = await fetch(API);
    conversations = await res.json();
    renderHistory();
  } catch(e) {
    console.error('Erreur chargement conversations :', e);
  }
}

async function saveConvToDB(conv) {
  try {
    await fetch(API, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(conv),
    });
  } catch(e) {
    console.error('Erreur sauvegarde conversation :', e);
  }
}

async function deleteConvFromDB(id) {
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
  } catch(e) {
    console.error('Erreur suppression conversation :', e);
  }
}

// ─── Gestion des conversations ─────────────────────────────
function getOrCreateConv() {
  if (!currentConvId) {
    currentConvId = Date.now().toString();
    const newConv = {
      id:       currentConvId,
      title:    'Nouvelle conversation',
      time:     new Date().toISOString(),
      messages: [],
      history:  [],
    };
    conversations.unshift(newConv);
    saveConvToDB(newConv);
    renderHistory();
  }
  return conversations.find(c => c.id === currentConvId);
}

function currentConv() {
  return conversations.find(c => c.id === currentConvId);
}

function setConvTitle(text) {
  const conv = currentConv();
  if (conv && conv.title === 'Nouvelle conversation') {
    conv.title = text.length > 35 ? text.slice(0, 35) + '...' : text;
    saveConvToDB(conv);
    renderHistory();
  }
}

// ─── Message de salutation ─────────────────────────────────
function showGreeting() {
  const heure = new Date().getHours();
  const salut = heure < 12 ? 'Bonjour' : heure < 18 ? 'Bon après-midi' : 'Bonsoir';
  const greetHtml = `
    ${salut} ! 👋 Je suis <strong>AQIA</strong>, votre assistant aquaculture.<br>
    Comment puis-je vous aider aujourd'hui ? Vous pouvez me poser des questions sur vos bassins,
    les anomalies détectées, ou les conditions de vos espèces.
  `;
  _origAddMsg('bot', greetHtml);
}

function newConversation() {
  const conv = currentConv();
  if (conv) {
    conv.history = [...chatHistory];
    saveConvToDB(conv);
  }
  currentConvId = null;
  chatHistory   = [];
  msgTimestamps = [];
  document.getElementById('messages').innerHTML = '';
  document.getElementById('suggestions-bar').style.display = '';
  renderHistory();
  showGreeting();
}

function loadConv(id) {
  const conv = currentConv();
  if (conv) {
    conv.history = [...chatHistory];
    saveConvToDB(conv);
  }

  const target = conversations.find(c => c.id === id);
  if (!target) return;

  currentConvId = id;
  chatHistory   = [...(target.history || [])];
  msgTimestamps = [];

  const container = document.getElementById('messages');
  container.innerHTML = '';
  (target.messages || []).forEach(m => {
    const row = document.createElement('div');
    row.className = 'msg-row ' + m.role;
    row.innerHTML = m.rowHtml;
    container.appendChild(row);
    msgTimestamps.push({ role: m.role, time: m.time, html: m.html });
  });
  container.scrollTop = container.scrollHeight;

  if (target.messages && target.messages.length > 0) {
    document.getElementById('suggestions-bar').style.display = 'none';
  }
  renderHistory();
}

async function deleteConv(id, e) {
  e.stopPropagation();
  await deleteConvFromDB(id);
  conversations = conversations.filter(c => c.id !== id);
  if (currentConvId === id) {
    currentConvId = null;
    chatHistory   = [];
    msgTimestamps = [];
    document.getElementById('messages').innerHTML = '';
    document.getElementById('suggestions-bar').style.display = '';
    showGreeting();
  }
  renderHistory();
}

function renderHistory() {
  const list  = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');
  list.querySelectorAll('.history-group-label, .history-item').forEach(el => el.remove());

  if (!conversations.length) { empty.style.display = ''; return; }
  empty.style.display = 'none';

  const groups = {};
  conversations.forEach(conv => {
    const d     = new Date(conv.time);
    const today = new Date();
    const yest  = new Date(); yest.setDate(today.getDate() - 1);
    const lbl   = d.toDateString() === today.toDateString() ? "Aujourd'hui"
      : d.toDateString() === yest.toDateString() ? 'Hier'
      : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
    if (!groups[lbl]) groups[lbl] = [];
    groups[lbl].push(conv);
  });

  Object.entries(groups).forEach(([lbl, convs]) => {
    const gl = document.createElement('div');
    gl.className = 'history-group-label';
    gl.textContent = lbl;
    list.appendChild(gl);

    convs.forEach(conv => {
      const item = document.createElement('div');
      item.className = 'history-item' + (conv.id === currentConvId ? ' active' : '');
      item.onclick = () => loadConv(conv.id);
      const t = new Date(conv.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      item.innerHTML = `
        <div class="history-item-text">
          <div class="history-item-title">${conv.title.replace(/</g, '&lt;')}</div>
          <div class="history-item-time">${t}</div>
        </div>
        <button class="history-item-del" onclick="deleteConv('${conv.id}', event)" title="Supprimer">&#x2715;</button>`;
      list.appendChild(item);
    });
  });
}

// ─── Patch addMsg → sauvegarde dans la conversation ───────
var _origAddMsg;
document.addEventListener('DOMContentLoaded', () => {
  _origAddMsg = addMsg;
  window.addMsg = function(role, html) {
    const row  = _origAddMsg(role, html);
    const conv = getOrCreateConv();
    if (conv) {
      if (!conv.messages) conv.messages = [];
      conv.messages.push({ role, html, time: nowTime(), rowHtml: row.innerHTML });
      conv.history = [...chatHistory];
      saveConvToDB(conv);
    }
    return row;
  };

  // ─── Patch sendMessage → définit le titre ─────────────
  const _origSend = sendMessage;
  window.sendMessage = async function() {
    const q = document.getElementById('user-input').value.trim();
    if (q) { getOrCreateConv(); setConvTitle(q); }
    return _origSend();
  };

  // ─── Chargement des conversations + salutation ─────────
  loadConvsFromDB().then(() => showGreeting());
});
// ─── Connexion backend ────────────────────────────────────
async function testConnection() {
  backendUrl = document.getElementById('backend-url').value.trim().replace(/\/$/, '');
  setStatus('connecting', 'Connexion...');

  try {
    const res = await fetch(`${backendUrl}/api/status`, { signal: AbortSignal.timeout(8000) });
    const data = await res.json();

    if (data.status === 'OK' || data.mongodb === 'connecté') {
      isConnected = true;
      dbMeta = data;
      setStatus('ok', 'Connecté');

      const info = document.getElementById('db-info');
      info.style.display = 'block';
      info.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:5px;color:var(--green);">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          Source : <strong>CSV local</strong>
        </span>
        &nbsp;|&nbsp; Modèle : <strong>${data.model}</strong>
        &nbsp;|&nbsp; Mesures : <strong>${data.mesures_count}</strong>
        &nbsp;|&nbsp; Bassins : <strong>${data.bassins_count}</strong>
        &nbsp;|&nbsp; Espèces : <strong>${data.especes_count}</strong>
      `;
      document.getElementById('btn-rapport').disabled = false;
    } else {
      throw new Error(data.detail || 'Erreur inconnue');
    }
  } catch (err) {
    isConnected = false;
    setStatus('error', 'Hors ligne');
    showToast('Impossible de joindre le backend', 'error');
    addMsg('bot', `<strong>Connexion échouée.</strong><br>Vérifiez que le serveur Node.js est démarré avec <code>npm start</code> dans le dossier <code>backend/</code>.<br><br>Erreur : ${err.message}`);
  }
}

function setStatus(type, text) {
  const badge  = document.getElementById('status-badge');
  const textEl = document.getElementById('status-text');
  badge.className = 'status-badge ' + (type === 'ok' ? '' : type);
  badge.classList.remove('hidden');
  textEl.textContent = text;
}

// ─── Toast notifications ──────────────────────────────────
function showToast(msg, type = '') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const t = document.createElement('div');
  t.className = `toast ${type}`;

  const icon = type === 'success'
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
    : type === 'error'
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
    : '';

  t.innerHTML = icon + msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
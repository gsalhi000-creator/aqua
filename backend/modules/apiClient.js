const BASE_URL = 'https://backend.abdelouafidev.xyz';

let token = null;

async function login() {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'louafi@gmail.com', password: 'admin123' })
  });
  if (!res.ok) throw new Error(`Login échoué: ${res.status}`);
  const data = await res.json();
  token = data.token || data.accessToken || data.access_token;
  if (!token) throw new Error('Token non trouvé dans la réponse login');
}

async function fetchAPI(endpoint) {
  if (!token) await login();
  let res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (res.status === 401 || res.status === 403) {
    await login();
    res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
  }
  if (!res.ok) throw new Error(`Erreur API: ${res.status} sur ${endpoint}`);
  return res.json();
}

async function chargerTanks() {
  const data = await fetchAPI('/api/tanks');
  return Array.isArray(data) ? data : [];
}

async function chargerPoissons() {
  const data = await fetchAPI('/api/fish');
  const map = {};
  if (Array.isArray(data)) data.forEach(p => { map[p.id] = p; });
  return map;
}

async function chargerFermes() {
  const data = await fetchAPI('/api/farms');
  return Array.isArray(data) ? data : [];
}

// ─── Dernière valeur par tank (chatbot/rapport) ───────────
async function chargerSensorHistory() {
  const data = await fetchAPI('/api/sensor-history/get-all');
  const sorted = [...data].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const parTank = {};
  sorted.forEach(h => {
    if (!parTank[h.tankId]) parTank[h.tankId] = { tankId: h.tankId, farmId: h.farmId };
    parTank[h.tankId][h.parameter] = h.value;
    parTank[h.tankId][`${h.parameter}_timestamp`] = h.timestamp;
  });
  return Object.values(parTank);
}

// ─── Tout l'historique brut (export) ─────────────────────
// Une ligne par tankId+timestamp avec tous les paramètres en colonnes
async function chargerSensorHistoryAll() {
  const data = await fetchAPI('/api/sensor-history/get-all');
  if (!Array.isArray(data)) return [];

  const grouped = {};
  data.forEach(h => {
    const key = `${h.tankId}__${h.timestamp}`;
    if (!grouped[key]) {
      grouped[key] = {
        tankId:    h.tankId,
        farmId:    h.farmId || '',
        timestamp: h.timestamp
      };
    }
    grouped[key][h.parameter] = h.value;
  });

  return Object.values(grouped).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

async function chargerParametresEnv() {
  const data = await fetchAPI('/api/environmental-parameters/get-all-parameters');
  return Array.isArray(data) ? data : [];
}

async function chargerAlertes(tankId) {
  const data = await fetchAPI(`/api/alerts/get-all/${tankId}`);
  return Array.isArray(data) ? data : [];
}

module.exports = {
  chargerTanks,
  chargerPoissons,
  chargerFermes,
  chargerSensorHistory,
  chargerSensorHistoryAll,
  chargerParametresEnv,
  chargerAlertes
};
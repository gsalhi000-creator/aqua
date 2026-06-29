// ─── Variables export ─────────────────────────────────────
var exportFormat   = 'csv';
var exportDateMode = 'day';
var _fermesData    = [];   // [{ id, name, tanks: [{id, name}] }]

// ─── Ouvrir / Fermer le modal ─────────────────────────────
function openExportModal() {
  const modal = document.getElementById('export-modal');
  modal.classList.add('open');

  const today = new Date().toISOString().split('T')[0];
  const startInput = document.getElementById('export-date-start');
  if (startInput && !startInput.value) startInput.value = today;
  const endInput = document.getElementById('export-date-end');
  if (endInput && !endInput.value) endInput.value = today;

  // Reset
  const fermeSelect = document.getElementById('ferme-select');
  if (fermeSelect) fermeSelect.value = '';
  const searchInput = document.getElementById('bassin-search');
  if (searchInput) searchInput.value = '';
  document.getElementById('bassins-section').style.display = 'none';

  loadFermes();
  updateExportPreview();
}

function closeExportModal() {
  document.getElementById('export-modal').classList.remove('open');
}

// ─── Sélection format ─────────────────────────────────────
function selectFormat(btn, fmt) {
  document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  exportFormat = fmt;
  updateExportPreview();
}

// ─── Mode date ────────────────────────────────────────────
function setDateMode(mode) {
  exportDateMode = mode;
  document.querySelectorAll('.date-mode-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.date-mode-btn[data-mode="${mode}"]`).classList.add('active');

  document.getElementById('date-single-row').style.display = mode === 'day'   ? 'flex' : 'none';
  document.getElementById('date-range-row').style.display  = mode === 'range' ? 'flex' : 'none';
  document.getElementById('date-month-row').style.display  = mode === 'month' ? 'flex' : 'none';

  updateExportPreview();
}

function onMonthChange() {
  const val = document.getElementById('export-month').value;
  if (!val) return;
  const [y, m] = val.split('-');
  const first  = `${y}-${m}-01`;
  const last   = new Date(y, m, 0).toISOString().split('T')[0];
  document.getElementById('export-date-start').value = first;
  document.getElementById('export-date-end').value   = last;
  updateExportPreview();
}

// ─── Charger les fermes ───────────────────────────────────
async function loadFermes() {
  const fermeSelect = document.getElementById('ferme-select');
  fermeSelect.innerHTML = '<option value="">Chargement…</option>';
  fermeSelect.disabled  = true;

  try {
    const res  = await fetch(`${backendUrl}/api/export/fermes`);
    _fermesData = await res.json();

    fermeSelect.innerHTML = '<option value="">-- Choisir une ferme --</option>';
    _fermesData.forEach(f => {
      const opt = document.createElement('option');
      opt.value       = f.id;
      opt.textContent = f.name + (f.location ? ` (${f.location})` : '');
      fermeSelect.appendChild(opt);
    });
    fermeSelect.disabled = false;

  } catch (e) {
    fermeSelect.innerHTML = '<option value="">Erreur chargement fermes</option>';
    console.warn('Erreur fermes:', e.message);
  }
}

// ─── Quand le fermier choisit une ferme ───────────────────
function onFermeChange() {
  const fermeId = document.getElementById('ferme-select').value;
  const section = document.getElementById('bassins-section');
  const searchInput = document.getElementById('bassin-search');

  if (!fermeId) {
    section.style.display = 'none';
    updateExportPreview();
    return;
  }

  const ferme = _fermesData.find(f => f.id === fermeId);
  const tanks = ferme ? ferme.tanks : [];

  // Réinitialiser la recherche
  if (searchInput) searchInput.value = '';
  section.style.display = 'block';

  window._currentTanks = tanks;
  renderBassinsCheckboxes(tanks);
}

// ─── Recherche bassins ────────────────────────────────────
function filterBassins(query) {
  const tanks = window._currentTanks || [];
  const q     = query.toLowerCase().trim();
  const filtered = q
    ? tanks.filter(t =>
        (t.name || '').toLowerCase().includes(q) ||
        (t.id   || '').toLowerCase().includes(q)
      )
    : tanks;
  renderBassinsCheckboxes(filtered);
}

// ─── Afficher les checkboxes bassins ─────────────────────
function renderBassinsCheckboxes(tanks) {
  const container = document.getElementById('bassins-checkboxes');
  container.innerHTML = '';

  if (!tanks || tanks.length === 0) {
    container.innerHTML = '<span style="color:var(--muted);font-size:0.85em">Aucun bassin trouvé</span>';
    updateExportPreview();
    return;
  }

  tanks.forEach(tank => {
    const lbl = document.createElement('label');
    lbl.className = 'export-check-label';
    lbl.innerHTML = `<input type="checkbox" value="${tank.id}"> ${tank.name || tank.id}`;
    lbl.querySelector('input').addEventListener('change', updateExportPreview);
    container.appendChild(lbl);
  });

  updateExportPreview();
}

// ─── Aperçu ───────────────────────────────────────────────
function updateExportPreview() {
  const selected  = [...document.querySelectorAll('#bassins-checkboxes input:checked')].map(i => i.value);
  const dateStart = document.getElementById('export-date-start')?.value || '';
  const dateEnd   = document.getElementById('export-date-end')?.value   || dateStart;
  const preview   = document.getElementById('export-preview-text');
  const fermeId   = document.getElementById('ferme-select')?.value || '';

  if (!fermeId || !dateStart || selected.length === 0) {
    preview.textContent = 'Sélectionnez une ferme, une date et au moins un bassin.';
    return;
  }

  const fmt     = exportFormat === 'csv' ? 'CSV (ZIP)' : exportFormat.toUpperCase();
  const bassins = selected.length === 1 ? selected[0] : `${selected.length} bassins`;
  const periode = dateStart === dateEnd ? dateStart : `${dateStart} → ${dateEnd}`;
  preview.textContent = `Export ${fmt} · ${bassins} · ${periode}`;
}

// ─── Télécharger ──────────────────────────────────────────
async function doExport() {
  const dateStart = document.getElementById('export-date-start')?.value;
  const dateEnd   = exportDateMode === 'day'
    ? dateStart
    : (document.getElementById('export-date-end')?.value || dateStart);

  const bassins = [...document.querySelectorAll('#bassins-checkboxes input:checked')].map(i => i.value);
  const fermeId = document.getElementById('ferme-select')?.value;

  if (!fermeId) {
    showToast('Sélectionnez une ferme', 'error');
    return;
  }
  if (!dateStart || bassins.length === 0) {
    showToast('Sélectionnez une date et au moins un bassin', 'error');
    return;
  }

  const btn = document.getElementById('export-do-btn');
  btn.disabled    = true;
  btn.textContent = 'Export en cours…';

  try {
    const res = await fetch(`${backendUrl}/api/export`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ format: exportFormat, dateStart, dateEnd, bassins })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;

    // CSV → ZIP (un fichier par paramètre), XLSX → .xlsx, JSON → .json
    const ext = exportFormat === 'csv' ? 'zip' : exportFormat;
    a.download = `aqua4_export_${dateStart}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);

    const label = exportFormat === 'csv' ? 'ZIP (CSV par paramètre)' : exportFormat.toUpperCase();
    showToast(`Export ${label} téléchargé !`, 'success');
    closeExportModal();

  } catch (err) {
    showToast('Erreur : ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Télécharger`;
  }
}
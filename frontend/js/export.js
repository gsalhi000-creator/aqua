// ─── Variables export ─────────────────────────────────────
var exportFormat = 'csv';
var exportDateMode = 'day';

// ─── Ouvrir / Fermer le modal ─────────────────────────────
function openExportModal() {
  const modal = document.getElementById('export-modal');
  modal.classList.add('open');

  // Initialiser la date d'aujourd'hui
  const today = new Date().toISOString().split('T')[0];
  const startInput = document.getElementById('export-date-start');
  if (startInput && !startInput.value) startInput.value = today;

  // Synchroniser export-date-end avec aujourd'hui aussi
  const endInput = document.getElementById('export-date-end');
  if (endInput && !endInput.value) endInput.value = today;

  loadBassins();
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
  const first = `${y}-${m}-01`;
  const last  = new Date(y, m, 0).toISOString().split('T')[0];
  document.getElementById('export-date-start').value = first;
  document.getElementById('export-date-end').value   = last;
  updateExportPreview();
}

// ─── Charger les bassins ──────────────────────────────────
async function loadBassins() {
  const container = document.getElementById('bassins-checkboxes');
  try {
    const res  = await fetch(`${backendUrl}/api/status`);
    const data = await res.json();
    const nb   = data.bassins_count || 5;

    container.innerHTML = '';
    for (let i = 1; i <= nb; i++) {
      const lbl = document.createElement('label');
      lbl.className = 'export-check-label';
      lbl.innerHTML = `<input type="checkbox" value="BASIN_${i}"> BASIN_${i}`;
      lbl.querySelector('input').addEventListener('change', updateExportPreview);
      container.appendChild(lbl);
    }
  } catch {
    container.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const lbl = document.createElement('label');
      lbl.className = 'export-check-label';
      lbl.innerHTML = `<input type="checkbox" value="BASIN_${i}"> BASIN_${i}`;
      lbl.querySelector('input').addEventListener('change', updateExportPreview);
      container.appendChild(lbl);
    }
  }
  updateExportPreview();
}

// ─── Aperçu ───────────────────────────────────────────────
function updateExportPreview() {
  const selected  = [...document.querySelectorAll('#bassins-checkboxes input:checked')].map(i => i.value);
  const dateStart = document.getElementById('export-date-start')?.value || '';
  const dateEnd   = document.getElementById('export-date-end')?.value   || dateStart;
  const preview   = document.getElementById('export-preview-text');

  if (!dateStart || selected.length === 0) {
    preview.textContent = 'Sélectionnez une date et au moins un bassin.';
    return;
  }

  const fmt     = exportFormat.toUpperCase();
  const bassins = selected.length === 1 ? selected[0] : `${selected.length} bassins`;
  const periode = dateStart === dateEnd ? dateStart : `${dateStart} → ${dateEnd}`;
  preview.textContent = `Export ${fmt} · ${bassins} · ${periode}`;
}

// ─── Télécharger ──────────────────────────────────────────
async function doExport() {
  const dateStart = document.getElementById('export-date-start')?.value;
  // Pour "un jour" : dateEnd = dateStart. Pour range/month : lire export-date-end
  const dateEnd = exportDateMode === 'day'
    ? dateStart
    : (document.getElementById('export-date-end')?.value || dateStart);

  const bassins = [...document.querySelectorAll('#bassins-checkboxes input:checked')].map(i => i.value);

  if (!dateStart || bassins.length === 0) {
    showToast('Sélectionnez une date et au moins un bassin', 'error');
    return;
  }

  const btn = document.getElementById('export-do-btn');
  btn.disabled = true;
  btn.textContent = 'Export en cours…';

  try {
    const res = await fetch(`${backendUrl}/api/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: exportFormat, dateStart, dateEnd, bassins })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `aqua4_export_${dateStart}.${exportFormat}`;
    a.click();
    URL.revokeObjectURL(url);

    showToast('Export téléchargé !', 'success');
    closeExportModal();

  } catch (err) {
    showToast('Erreur : ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Télécharger`;
  }
}
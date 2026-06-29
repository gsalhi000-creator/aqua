const express = require('express');
const router  = express.Router();
const { chargerSensorHistoryAll, chargerFermes, chargerTanks } = require('../modules/apiClient');

// ─── Paramètres connus et leurs labels ───────────────────
const PARAMETRES = [
  { key: 'temperature', label: 'Température (°C)' },
  { key: 'ph',          label: 'pH'                },
  { key: 'salinity',    label: 'Salinité (ppt)'    },
  { key: 'oxygen',      label: 'Oxygène (mg/L)'    },
  { key: 'water_level', label: 'Niveau d\'eau (%)'  },
];

/**
 * @swagger
 * /api/export:
 *   post:
 *     summary: Exporte les données des capteurs (JSON, XLSX)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               format:
 *                 type: string
 *                 enum: [json, xlsx]
 *                 example: xlsx
 *               dateStart:
 *                 type: string
 *                 example: "2026-06-01"
 *               dateEnd:
 *                 type: string
 *                 example: "2026-06-10"
 *               bassins:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Fichier exporté
 *       404:
 *         description: Aucune donnée pour cette sélection
 */

// ─── GET /api/export/fermes ───────────────────────────────
router.get('/fermes', async (req, res) => {
  try {
    const [fermes, tanks] = await Promise.all([chargerFermes(), chargerTanks()]);

    const result = fermes.map(f => ({
      id:       f.id,
      name:     f.name,
      location: f.location || '',
      tanks:    tanks
        .filter(t => t.farmId === f.id)
        .map(t => ({ id: t.id, name: t.name }))
    }));

    res.json(result);
  } catch (err) {
    console.error('Erreur /fermes:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/export ─────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { format = 'xlsx', dateStart, dateEnd, bassins = [] } = req.body;
    if (!dateStart) return res.status(400).json({ error: 'dateStart requis' });

    // ── Récupérer les données groupées par tankId+timestamp
    const allGrouped = await chargerSensorHistoryAll();

    // Filtrer par tankId
    let filtered = allGrouped.filter(row =>
      bassins.length === 0 ? true : bassins.includes(row.tankId)
    );

    // Filtrer par date
    const start = new Date(dateStart);
    const end   = new Date(dateEnd || dateStart);
    end.setHours(23, 59, 59, 999);

    filtered = filtered.filter(row => {
      const d = new Date(row.timestamp);
      return !isNaN(d) ? d >= start && d <= end : true;
    });

    if (filtered.length === 0) {
      return res.status(404).json({ error: 'Aucune donnée pour cette sélection' });
    }

    const filename = `aqua4_export_${dateStart}`;

    // ── JSON ──────────────────────────────────────────────
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
      return res.send(JSON.stringify(filtered, null, 2));
    }

    // ── XLSX : une feuille par paramètre ─────────────────
    if (format === 'xlsx') {
      const XLSX = require('xlsx');
      const wb   = XLSX.utils.book_new();

      // Récupérer les noms de bassins si dispo (optionnel, fallback sur tankId)
      let tankNames = {};
      try {
        const tanks = await chargerTanks();
        tanks.forEach(t => { tankNames[t.id] = t.name || t.id; });
      } catch (_) {}

      // Détecter dynamiquement les paramètres présents dans les données
      const paramsPresents = PARAMETRES.filter(p =>
        filtered.some(row => row[p.key] !== undefined && row[p.key] !== null)
      );

      // Si aucun paramètre connu, fallback sur toutes les clés sauf tankId/farmId/timestamp
      const paramsFinaux = paramsPresents.length > 0
        ? paramsPresents
        : Object.keys(filtered[0])
            .filter(k => !['tankId', 'farmId', 'timestamp'].includes(k))
            .map(k => ({ key: k, label: k }));

      for (const param of paramsFinaux) {
        // Construire les lignes pour ce paramètre
        const rows = filtered
          .filter(row => row[param.key] !== undefined && row[param.key] !== null)
          .map(row => ({
            'Date / Heure': formatDatetime(row.timestamp),
            'Bassin':       tankNames[row.tankId] || row.tankId,
            [param.label]:  row[param.key]
          }));

        if (rows.length === 0) continue;

        const ws = XLSX.utils.json_to_sheet(rows);

        // Largeur des colonnes
        ws['!cols'] = [
          { wch: 20 }, // Date / Heure
          { wch: 20 }, // Bassin
          { wch: 18 }, // Valeur
        ];

        // Nom de feuille (max 31 caractères pour Excel)
        const sheetName = param.label.replace(/[/\\?*[\]]/g, '').substring(0, 31);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      }

      if (wb.SheetNames.length === 0) {
        return res.status(404).json({ error: 'Aucune donnée de capteur trouvée' });
      }

      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
      return res.send(buf);
    }

    res.status(400).json({ error: 'Format non supporté. Utilisez xlsx ou json.' });

  } catch (err) {
    console.error('Erreur export:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── Helper : formater timestamp ISO → "DD/MM/YYYY HH:MM:SS" ──
function formatDatetime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d)) return ts;
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

module.exports = router;
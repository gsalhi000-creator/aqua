const express = require('express');
const router  = express.Router();
const { chargerSensorHistory, chargerSensorHistoryAll, chargerFermes, chargerTanks } = require('../modules/apiClient');
/**
 * @swagger
 * /api/export:
 *   post:
 *     summary: Exporte les données des capteurs (CSV, JSON, XLSX)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               format:
 *                 type: string
 *                 enum: [csv, json, xlsx]
 *                 example: csv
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
// Retourne la liste des fermes avec leurs bassins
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
// Export CSV / JSON / XLSX avec tout l'historique
router.post('/', async (req, res) => {
  try {
    const { format = 'csv', dateStart, dateEnd, bassins = [] } = req.body;
    if (!dateStart) return res.status(400).json({ error: 'dateStart requis' });

    const allData = await chargerSensorHistoryAll();

    // Filtrer par tankId
    let filtered = allData.filter(row => {
      if (bassins.length === 0) return true;
      return bassins.includes(row.tankId);
    });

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

    if (format === 'csv') {
      const headers = Object.keys(filtered[0]).join(',');
      const rows    = filtered.map(r =>
        Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
      return res.send('\uFEFF' + [headers, ...rows].join('\n'));
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
      return res.send(JSON.stringify(filtered, null, 2));
    }

    if (format === 'xlsx') {
      const XLSX = require('xlsx');
      const wb   = XLSX.utils.book_new();
      const ws   = XLSX.utils.json_to_sheet(filtered);
      XLSX.utils.book_append_sheet(wb, ws, 'Export');
      const buf  = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
      return res.send(buf);
    }

    res.status(400).json({ error: 'Format non supporté' });

  } catch (err) {
    console.error('Erreur export:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
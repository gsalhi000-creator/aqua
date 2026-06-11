const express  = require('express');
const router   = express.Router();
const { chargerTanks, chargerPoissons } = require('../modules/apiClient');
const { GROQ_MODEL } = require('../config/config');
/**
 * @swagger
 * /api/status:
 *   get:
 *     summary: Vérifie le statut du système et de l'API externe
 *     responses:
 *       200:
 *         description: Statut du système
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 model:
 *                   type: string
 *                 bassins_count:
 *                   type: integer
 *                 especes_count:
 *                   type: integer
 */
router.get('/', async (req, res) => { // ← async ajouté
  try {
    const tanks   = await chargerTanks();
    const poissons = await chargerPoissons();
    res.json({
      status:        'OK',
      source:        'API externe',
      model:         GROQ_MODEL,
      bassins_count: tanks.length,
      especes_count: Object.keys(poissons).length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
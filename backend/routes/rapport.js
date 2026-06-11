const express = require('express');
const router  = express.Router();
const { buildRapport } = require('../modules/rapport');
/**
 * @swagger
 * /api/rapport:
 *   get:
 *     summary: Génère le rapport temps réel de tous les bassins
 *     responses:
 *       200:
 *         description: Rapport aquaculture complet
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 rapport:
 *                   type: string
 *                 genere_le:
 *                   type: string
 */
router.get('/', async (req, res) => { // ← async ajouté
  try {
    const rapport = await buildRapport(); // ← await ajouté
    res.json({
      rapport,
      genere_le: new Date().toLocaleString('fr-FR')
    });
  } catch (err) {
    res.status(500).json({ erreur: err.message });
  }
});

module.exports = router;
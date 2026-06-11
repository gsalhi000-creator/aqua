const express = require('express');
const router  = express.Router();
const { chargerTanks, chargerPoissons } = require('../modules/apiClient');
/**
 * @swagger
 * /api/data:
 *   get:
 *     summary: Retourne les tanks et espèces depuis l'API externe
 *     responses:
 *       200:
 *         description: Tanks et poissons
 */
router.get('/', async (req, res) => {
  try {
    const tanks   = await chargerTanks();
    const poissons = await chargerPoissons();
    res.json({ tanks, poissons });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
const express  = require('express');
const router   = express.Router();
const { buildRapport } = require('../modules/rapport');
const { appelGroq }    = require('../modules/groq');
/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: Envoie une question au chatbot AQIA
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               question:
 *                 type: string
 *                 example: "Quel est l'état des bassins ?"
 *               history:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Réponse du chatbot
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 answer:
 *                   type: string
 */
router.post('/', async (req, res) => {
  try {
    const { question, history = [] } = req.body;
    const rapport = await buildRapport(); // ← await ajouté
    const answer  = await appelGroq(rapport, history, question);
    res.json({ answer });
  } catch (err) {
    console.error('Erreur Groq :', err.message);
    res.status(500).json({ error: 'Erreur Groq : ' + err.message });
  }
});

module.exports = router;
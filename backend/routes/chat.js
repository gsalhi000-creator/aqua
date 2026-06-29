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

function detecterLangue(texte) {
  if (/[\u0600-\u06FF]/.test(texte)) return 'ar';
  if (/\b(what|how|why|when|where|who|is|are|the|this|that|show|tell|give|can|does|do|in|of|for|with|basin|fish|water|tank|temperature|oxygen|level|status|alert|sensor|current|check|report|anomaly)\b/i.test(texte)) return 'en';
  return 'fr';
}

const LANGUE_PREFIX = {
  ar: '[أجب باللغة العربية فقط]\n',
  en: '[Reply in English only]\n',
  fr: '',
};

router.post('/', async (req, res) => {
  try {
    const { question, history = [] } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question vide.' });
    }

    const langue  = detecterLangue(question);
    const rapport = await buildRapport();

    // Forcer la langue directement dans le message utilisateur
    const questionAvecLangue = (LANGUE_PREFIX[langue] || '') + question;

    console.log(`[chat] Langue détectée : ${langue} | Question : ${question}`);

    const answer = await appelGroq(rapport, history, questionAvecLangue, langue);
    res.json({ answer });

  } catch (err) {
    console.error('Erreur Groq :', err.message);
    res.status(500).json({ error: 'Erreur Groq : ' + err.message });
  }
});

module.exports = router;
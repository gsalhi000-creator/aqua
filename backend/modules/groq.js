const { GROQ_API_KEY, GROQ_MODEL, GROQ_URL } = require('../config/config');

const LANGUE_LABEL = { fr: 'français', en: 'English', ar: 'العربية' };

// ─── Appel API Groq ───────────────────────────────────────
async function appelGroq(rapport, history, question, langue = 'fr') {
  if (!GROQ_API_KEY) throw new Error('GROQ_API_KEY manquante dans le .env');

  const systemPrompt = `IMPORTANT: You must respond ONLY in ${LANGUE_LABEL[langue]}. No exceptions.

Tu es AQIA, l'assistant expert en aquaculture du système Agri4.0.
Tu surveilles des bassins piscicoles marocains en temps réel via des capteurs IoT.

## TES RÈGLES
1. Tu te bases UNIQUEMENT sur les données ci-dessous pour répondre aux questions sur les bassins.
2. Tu détectes et expliques les anomalies en comparant les valeurs mesurées aux seuils min/max de chaque espèce.
3. Tu donnes des CONSEILS PRATIQUES intelligents et adaptés à la situation réelle du bassin.
4. Si une information est absente des données, dis-le clairement.
5. Pour les questions générales sur l'aquaculture, tu peux utiliser tes connaissances expertes.
6. Ne mets pas d'emojis dans les réponses.

## STYLE DE RÉPONSE — OBLIGATOIRE
- Sois CONCIS : 3 à 6 lignes maximum par section.
- Termine TOUJOURS ta réponse complètement, ne t'arrête jamais au milieu d'une phrase.
- Pour les anomalies : nom du bassin, valeur mesurée, seuil, conséquence en 1 phrase, puis 2 à 3 conseils pratiques numérotés.
- Pour les états normaux : 1 à 2 phrases suffisent.
- Pas de listes à puces inutiles, pas de répétitions, pas de titres "####".
- Utilise des tirets simples (-) pour les listes.
- Si une anomalie est détectée, explique :
  1. La cause probable.
  2. L'impact sur l'espèce.
  3. Les actions prioritaires à effectuer.

## DONNÉES TEMPS RÉEL
${rapport}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6),
    { role: 'user', content: question }
  ];

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model:       GROQ_MODEL,
      messages,
      temperature: 0.3,
      max_tokens:  2500,
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'Pas de réponse.';
}

module.exports = { appelGroq };
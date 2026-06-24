require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const swaggerUi  = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const { initDB } = require('./modules/db');
const conversationsRouter = require('./routes/conversations');
const { PORT, GROQ_API_KEY, GROQ_MODEL } = require('./config/config');

// ─── Routes ───────────────────────────────────────────────
const chatRoute    = require('./routes/chat');
const statusRoute  = require('./routes/status');
const dataRoute    = require('./routes/data');
const rapportRoute = require('./routes/rapport');
const exportRoute  = require('./routes/export');

// ─── App ──────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── Swagger ──────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── Montage des routes ───────────────────────────────────
app.use('/api/chat',    chatRoute);
app.use('/api/status',  statusRoute);
app.use('/api/data',    dataRoute);
app.use('/api/rapport', rapportRoute);
app.use('/api/export',  exportRoute);
app.use('/api/conversations', conversationsRouter);
// ─── Démarrage ────────────────────────────────────────────
// nouveau
if (require.main === module) {
  initDB().then(() => {
    app.listen(PORT, () => {
      console.log(`\n Agri4.0 — ${GROQ_MODEL} — http://localhost:${PORT}`);
      console.log(` Chat         : POST /api/chat`);
      console.log(` Status       : GET  /api/status`);
      console.log(` Rapport      : GET  /api/rapport`);
      console.log(` Export       : POST /api/export`);
      if (!GROQ_API_KEY) console.warn('  GROQ_API_KEY manquante dans le .env !');
    });
  });
}
module.exports = app;
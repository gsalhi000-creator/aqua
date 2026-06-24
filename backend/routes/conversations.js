const express = require('express');
const router  = express.Router();
const { pool } = require('../modules/db');

// ─── GET toutes les conversations ─────────────────────────
router.get('/', async (req, res) => {
  try {
    const { rows: convs } = await pool.query(
      `SELECT * FROM conversations ORDER BY created_at DESC`
    );

    const result = await Promise.all(convs.map(async (conv) => {
      const { rows: messages } = await pool.query(
        `SELECT * FROM messages WHERE conv_id = $1 ORDER BY created_at ASC`,
        [conv.id]
      );
      const { rows: history } = await pool.query(
        `SELECT role, content FROM histories WHERE conv_id = $1 ORDER BY created_at ASC`,
        [conv.id]
      );
      return {
        id:       conv.id,
        title:    conv.title,
        time:     conv.created_at,
        messages: messages.map(m => ({
          role:    m.role,
          html:    m.html,
          rowHtml: m.row_html,
          time:    m.time,
        })),
        history: history.map(h => ({ role: h.role, content: h.content })),
      };
    }));

    res.json(result);
  } catch (err) {
    console.error('GET /conversations :', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST créer ou mettre à jour une conversation ─────────
router.post('/', async (req, res) => {
  try {
    const { id, title, messages = [], history = [] } = req.body;

    // Upsert conversation
    await pool.query(
      `INSERT INTO conversations (id, title) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title`,
      [id, title]
    );

    // Remplacer les messages
    await pool.query(`DELETE FROM messages WHERE conv_id = $1`, [id]);
    for (const m of messages) {
      await pool.query(
        `INSERT INTO messages (conv_id, role, html, row_html, time) VALUES ($1,$2,$3,$4,$5)`,
        [id, m.role, m.html, m.rowHtml || '', m.time || '']
      );
    }

    // Remplacer l'historique IA
    await pool.query(`DELETE FROM histories WHERE conv_id = $1`, [id]);
    for (const h of history) {
      await pool.query(
        `INSERT INTO histories (conv_id, role, content) VALUES ($1,$2,$3)`,
        [id, h.role, h.content]
      );
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('POST /conversations :', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE supprimer une conversation ────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await pool.query(`DELETE FROM conversations WHERE id = $1`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /conversations :', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
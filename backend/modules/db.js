const { Pool } = require('pg');

const isNeon = (process.env.PG_HOST || '').includes('neon.tech');
console.log('🔍 PG_HOST:', process.env.PG_HOST);
console.log('🔍 isNeon:', isNeon);

const pool = new Pool({
  host:     process.env.PG_HOST     || 'localhost',
  port:     process.env.PG_PORT     || 5432,
  database: process.env.PG_DATABASE || 'aqua40',
  user:     process.env.PG_USER     || 'postgres',
  password: process.env.PG_PASSWORD || 'ghita123',
  ssl:      isNeon ? { rejectUnauthorized: false } : false,
});

// ─── Création des tables si elles n'existent pas ──────────
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id        TEXT PRIMARY KEY,
      title     TEXT NOT NULL DEFAULT 'Nouvelle conversation',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id          SERIAL PRIMARY KEY,
      conv_id     TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role        TEXT NOT NULL,
      html        TEXT NOT NULL,
      row_html    TEXT NOT NULL,
      time        TEXT NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS histories (
      id          SERIAL PRIMARY KEY,
      conv_id     TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role        TEXT NOT NULL,
      content     TEXT NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  console.log(' Base de données initialisée');
}

module.exports = { pool, initDB };
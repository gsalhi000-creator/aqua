require('dotenv').config();

module.exports = {
  PORT:         process.env.PORT || 3007,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL:   process.env.GROQ_MODEL || 'qwen-qwq-32b',
  GROQ_URL:     'https://api.groq.com/openai/v1/chat/completions',
};
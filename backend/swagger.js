const swaggerJsdoc = require('swagger-jsdoc');

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Agri4.0 — Surveillance Aquacole',
      version: '1.0.0',
      description: 'API REST IoT pour la gestion des bassins piscicoles',
    },
    servers: [{ url: 'http://localhost:3007' }],
  },
  apis: ['./routes/*.js'],
});
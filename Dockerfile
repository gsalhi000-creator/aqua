# Utiliser une image de base Node.js légère et sécurisée
FROM node:20-alpine

# Définir le dossier de travail dans le conteneur
WORKDIR /app

# Copier uniquement les fichiers de dépendances du backend pour optimiser le cache Docker
COPY backend/package*.json ./backend/

# Installer uniquement les dépendances de production
RUN cd backend && npm ci --only=production

# Copier le code source de l'application (backend et frontend)
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Définir le dossier de travail sur le backend
WORKDIR /app/backend

# Exposer le port par défaut utilisé par le serveur Express
EXPOSE 3007

# Configurer les variables d'environnement par défaut
ENV PORT=3007
ENV NODE_ENV=production

# Lancer l'application Node.js
CMD ["npm", "start"]

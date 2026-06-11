Crée une présentation professionnelle de soutenance de stage intitulée "AQIA — Assistant Aquaculture Agri4.0". Design sobre et moderne, palette bleu océan profond #065A82 + turquoise #02C39A + blanc. Fond sombre pour le titre et la conclusion, fond clair pour les slides de contenu. Pas de bullet points simples — utilise des cards, icônes, chiffres mis en avant, schémas de flux. Police Calibri.

Slide titre
Titre : AQIA — Assistant Aquaculture Agri4.0
Sous-titre : Système de monitoring intelligent des bassins piscicoles
Mention : Stage Agri4.0 — 2025

Slide 1 — Présentation du projet
Titre : Qu'est-ce qu'AQIA ?
Contenu en cards :

AQIA est un système de monitoring aquacole en temps réel qui surveille les bassins piscicoles via des capteurs IoT
Un assistant IA intégré (chatbot) permet aux opérateurs d'interroger l'état des bassins en langage naturel
Objectif : détecter les anomalies automatiquement, générer des rapports et alerter en temps réel


Slide 2 — Évolution de l'architecture
Titre : De fichiers CSV aux capteurs IoT en temps réel
Schéma de flux en deux colonnes "Avant → Après" :

Avant : Fichiers CSV statiques → lecture manuelle → analyse retardée
Après : Capteurs IoT → API REST temps réel → backend Node.js → dashboard live
Mettre en avant visuellement la flèche de transition entre les deux architectures. Ajouter une note : "Migration complète vers une architecture événementielle en temps réel"


Slide 3 — Choix technologique : le moteur IA
Titre : Pourquoi Groq + Qwen3-32B ?
Schéma comparatif en 3 colonnes :
Ollama + Mistral (abandonné)OpenAIGroq + Qwen3-32B (retenu)Tourne uniquement en localPayantAPI cloud gratuite5 minutes par réponseCoût élevéRéponses en secondesPas scalableDépendance externe coûteuseLPU ultra-rapide
Ajouter une card orange/warning : "Limitation identifiée : rate limit Groq → solution implémentée : Cooldown de 60 secondes entre les requêtes"

Slide 4 — Démo : le chatbot en action
Titre : Interface chatbot — Démo en direct
Disposition : 2 captures d'écran côte à côte du chatbot (à insérer manuellement)
Légendes sous chaque screenshot :

"Question opérateur : état du bassin en temps réel"
"Réponse IA contextualisée avec données capteurs"
Note en bas : "Les réponses intègrent température, pH, oxygène dissous et alertes actives"


Slide 5 — Fonctionnalités
Titre : Ce que le système permet
4 cards avec icônes :

📊 Export multi-format : Téléchargement des données capteurs en CSV, JSON ou PDF
📄 Génération de rapport automatique : Rapport complet basé sur les dernières données IoT reçues
🤖 Chatbot IA contextuel : Répond aux questions en se basant uniquement sur les données temps réel
# Backend SQLite de CreativeLink

Ce dossier contient une petite API Node + SQLite pour la démo CreativeLink.

## Ce que contient le backend

- une base SQLite stockée dans `server/data/creativlink.sqlite`
- le schéma de la base dans `server/src/schema.sql`
- des comptes demo, messages, demandes et avis préchargés
- une API REST pour l’authentification, les prestataires, les messages, les demandes et les avis

## Lancement

1. Installer les dépendances dans `creativlink2/server`
2. Démarrer l’API avec `npm run dev`
3. Ouvrir `http://localhost:3001`

Le serveur sert aussi les fichiers frontend depuis la racine du projet, ce qui permet de faire tourner la démo depuis une seule URL locale.

Le frontend démarre maintenant via `js/app-api.js`, qui utilise l’API adossée à SQLite comme source de vérité et synchronise un cache mémoire après chaque écriture.

## Comptes de démo

- `client@demo.com`
- `BellangeMuyumba@gmail.com`
- Mot de passe : `demo123`

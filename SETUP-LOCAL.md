# Dar Banat — lancer le site en local

## Prérequis

- Node.js 20 ou plus récent (https://nodejs.org)
- Une base PostgreSQL : soit PostgreSQL installé sur ta machine (https://www.postgresql.org/download), soit une base gratuite sur Neon (https://neon.tech) — Neon est le plus simple, rien à installer.

## Étapes

1. Dézippe le projet et ouvre un terminal dans le dossier.

2. Installe les dépendances :

   ```
   npm install
   ```

3. Copie `.env.example` en `.env` et remplis :

   - `DATABASE_URL` et `DIRECT_URL` : l'adresse de ta base PostgreSQL.
     - Neon : les deux adresses sont données dans le tableau de bord (pooled = DATABASE_URL, direct = DIRECT_URL).
     - PostgreSQL local : `postgresql://postgres:TON_MOT_DE_PASSE@localhost:5432/darbanat` pour les deux.
   - `NEXTAUTH_SECRET` : génère-en un avec `openssl rand -base64 32` (ou n'importe quelle longue chaîne aléatoire).
   - `ADMIN_EMAIL` et `ADMIN_PASSWORD` : l'e-mail et le mot de passe que tu veux pour l'admin.
   - `NEXT_PUBLIC_SITE_URL` et `NEXTAUTH_URL` : laisse `http://localhost:3000`.
   - R2 et Resend : laisse vide en local (les photos uploadées iront dans `public/media`, les e-mails sont simplement ignorés).

4. Crée les tables, les chambres de démo et le compte admin :

   ```
   npm run db:push
   npm run db:seed
   npm run admin:create
   ```

5. Lance le site :

   ```
   npm run dev
   ```

6. Ouvre http://localhost:3000 — le site est en français par défaut, l'anglais est sur /en.
   L'admin est sur http://localhost:3000/admin/login avec l'e-mail et le mot de passe de l'étape 3.

## Ce que tu peux essayer

- Réserver : choisis des dates, vois les chambres libres et le prix du séjour, envoie une demande.
- Admin : modifie une chambre (prix, textes FR/EN, photos), ajoute une photo à la galerie, confirme une réservation, bloque des dates, lis les messages de contact.
- Les chambres et photos sont de la démo : remplace-les par le vrai contenu dans l'admin.

## Production (plus tard)

Le README du projet décrit les règles de déploiement (Vercel + Neon + R2). Le résumé `resume-jalimx.md` liste les décisions restantes : paiement de l'acompte (CMI), comptes Neon/R2/Vercel, contenu réel, domaine.

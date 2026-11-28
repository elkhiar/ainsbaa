# عين السبع ديالنا · Notre Ain Sbaa

Plateforme citoyenne de signalement pour l'arrondissement d'Aïn Sebaâ (Casablanca) : signaler un problème,
savoir s'il est déjà connu, suivre son traitement. Arabe par défaut, Darija et français.

## Pile technique

- **Next.js 16** (App Router), déployé sur **Cloudflare Workers** via `@opennextjs/cloudflare`
- **Supabase** : Postgres + PostGIS (données, périmètre, quartiers), Auth (comptes agents)
- **Cloudflare R2** : photos ; **Turnstile** : anti-robots
- **MapLibre** + fonds OpenFreeMap (gratuits, sans clé)

Toutes les lectures/écritures passent par le serveur avec la clé `service_role` ; la RLS est activée
sans politique publique, donc la clé `anon` seule ne donne accès à aucune donnée.
Les coordonnées des déclarants ne sortent jamais de la base via les pages publiques (vue `public_reports`).

## Mise en place

1. **Base de données** : dans Supabase › SQL Editor, exécuter `supabase/migrations/20261128000000_init.sql`.
2. **Périmètre** : importer le contour officiel d'Aïn Sebaâ dans la table `boundary` (voir `supabase/boundary.md`).
   Sans contour, tout signalement est refusé (sécurité par défaut).
3. **Cloudflare** :
   ```bash
   npx wrangler r2 bucket create ainsbaa-photos
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```
   puis remplacer `TURNSTILE_SITE_KEY` dans `wrangler.jsonc` par la clé du site Turnstile.
4. **Déploiement** : `npm run deploy`, puis brancher `ainsbaa.dfi3a.org` dans Workers › ainsbaa › Domains.

## Développement

```bash
cp .dev.vars.example .dev.vars   # puis compléter
npm run dev
```

## Structure

- `src/app` — pages (accueil, `/signaler`, `/carte`, `/r/[ref]`) et routes API
- `src/lib` — accès aux données, i18n (`dict.ts`), règles métier (`domain.ts`)
- `supabase/migrations` — schéma, fonctions (référence, périmètre, doublons à 150 m, confirmations)

# LinkSpace

**LinkSpace** est une plateforme SaaS qui permet à chacun de créer une page personnelle professionnelle regroupant ses liens, réseaux sociaux et contacts, et de la partager avec une URL publique unique du type `linkspace.com/votre-nom`.

> Le projet est en développement actif. Ce document distingue ce qui fonctionne déjà de ce qui est prévu.

## État d'avancement

| Étape | Contenu | Statut |
|---|---|---|
| 1 | Architecture du projet | Terminée |
| 2 | Landing page | Terminée |
| 3 | Authentification (email, Google, mot de passe oublié) | Terminée |
| 4 | Dashboard : page, liens, statistiques de base | Terminée |
| 5 | Éditeur de pages (thèmes, couleurs, polices, aperçu) | Prévue |
| 6 | Pages publiques complètes (photo, bannière, thèmes) | Prévue |
| 7 | QR code et statistiques détaillées | Prévue |
| 8 | Abonnements Premium | Prévue |
| 9 | Tests, corrections et tableau de bord administrateur | Prévue |

## Fonctionnalités actuelles

- Inscription, connexion, connexion avec Google, mot de passe oublié et réinitialisation.
- Routes protégées (`/dashboard`, `/editor`, `/settings`, `/admin`) par un middleware.
- Création d'une page avec un nom d'utilisateur unique (3 à 30 caractères : lettres minuscules, chiffres, `-` et `_`).
- Gestion des liens : ajout, modification, suppression, réordonnancement, activation et désactivation. Types proposés : site web, WhatsApp, Instagram, Facebook, TikTok, YouTube, LinkedIn et bouton personnalisé.
- Page publique accessible sur `/votre-nom`.
- Statistiques enregistrées côté serveur : visites, visites des 7 derniers jours et clics par lien.
- Copie de l'URL publique en un clic.
- Mode clair et mode sombre, interface adaptée aux smartphones, tablettes et ordinateurs.

## Technologies

- [Next.js](https://nextjs.org/) 14 (App Router) et React 18
- TypeScript
- Tailwind CSS
- [Supabase](https://supabase.com/) : authentification, base PostgreSQL, stockage
- Zod pour la validation des formulaires
- Déploiement prévu sur [Vercel](https://vercel.com/)

## Structure du projet

```
app/
  (auth)/            pages login, signup, forgot-password, reset-password
  auth/callback/     retour de confirmation email et Google
  auth/signout/      déconnexion
  dashboard/         tableau de bord utilisateur
  [username]/        page publique de chaque utilisateur
  r/[linkId]/        enregistre un clic puis redirige vers le lien
components/          AuthForm, Dashboard, ThemeToggle
lib/supabase/        clients Supabase (navigateur et serveur)
middleware.ts        rafraîchissement de session et protection des routes
supabase/schema.sql  tables, sécurité (RLS), fonctions, stockage
```

## Installation en local

Prérequis : Node.js 20 ou plus récent, npm, et un projet Supabase.

1. Installez les dépendances :
   ```bash
   npm install
   ```
2. Créez le fichier de configuration :
   ```bash
   cp .env.example .env.local
   ```
3. Renseignez les variables dans `.env.local` (voir ci-dessous).
4. Lancez le serveur de développement :
   ```bash
   npm run dev
   ```
5. Ouvrez http://localhost:3000.

## Variables d'environnement

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Adresse du projet Supabase, du type `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique (anon ou publishable) du projet |
| `NEXT_PUBLIC_SITE_URL` | URL du site (`http://localhost:3000` en local) |

N'utilisez jamais la clé `service_role` dans ces variables, et ne publiez jamais `.env.local`.

## Configuration de Supabase

1. Créez un projet sur supabase.com.
2. Ouvrez **SQL Editor**, collez le contenu de `supabase/schema.sql` et exécutez-le. Il crée les tables `profiles`, `pages`, `links`, `page_views`, `link_clicks` et `subscriptions`, la sécurité par ligne (RLS), un profil créé automatiquement à l'inscription et le stockage d'images.
3. Dans **Authentication → URL Configuration** :
   - **Site URL** : l'adresse du site (`http://localhost:3000` en local) ;
   - **Redirect URLs** : ajoutez `<adresse du site>/auth/callback`.
4. Pour la connexion Google (facultatif) : **Authentication → Sign In / Providers → Google**.
5. Pour créer un administrateur, après votre inscription, exécutez dans le SQL Editor :
   ```sql
   update profiles set role = 'admin' where email = 'vous@exemple.com';
   ```

## Sécurité

- Les données sont protégées par la sécurité par ligne (RLS) de PostgreSQL : chaque utilisateur ne lit et ne modifie que ses propres pages et liens.
- Les statistiques ne peuvent être écrites que par des fonctions serveur dédiées (`record_view` et `track_click`).
- Un utilisateur ne peut pas modifier son propre rôle ni son plan.
- Les noms d'utilisateur réservés (`login`, `admin`, `api`…) sont refusés.
- Les formulaires sont validés côté client avec Zod, et les contraintes sont répétées dans la base de données.

## Déploiement sur Vercel

1. Envoyez le dépôt sur GitHub.
2. Dans Vercel, importez le dépôt.
3. Ajoutez les trois variables d'environnement. Pour `NEXT_PUBLIC_SITE_URL`, utilisez l'adresse de votre site Vercel.
4. Déployez.
5. Dans Supabase, ajoutez l'adresse Vercel dans **Site URL** et `<adresse Vercel>/auth/callback` dans **Redirect URLs**.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run start` | Lancement de la version compilée |

## Limites connues

- Les visites de l'auteur de la page sont comptées comme les autres.
- Les statistiques sont des totaux : pas encore de graphiques par jour.
- Les thèmes, la photo de profil, la bannière et le QR code ne sont pas encore disponibles.
- Les abonnements Premium ne sont pas encore branchés.

## Licence

À définir.

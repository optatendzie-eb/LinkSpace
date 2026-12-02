# LinkSpace — démarrage (100 % cloud)

1. **Supabase** : créez un projet gratuit → SQL Editor → collez `supabase/schema.sql` → Run.
   Authentication → URL Configuration : Site URL = votre URL Vercel ; ajoutez `<URL>/auth/callback` aux Redirect URLs.
   (Google : Authentication → Providers → Google, optionnel.)
2. **GitHub** : créez un dépôt, envoyez ces fichiers (ou ouvrez-le dans Codespaces).
3. **Vercel** : Import du dépôt → variables d'environnement (voir `.env.example`) → Deploy.
4. Admin : après votre inscription, dans SQL Editor : `update profiles set role='admin' where email='vous@mail.com';`

Local / Codespaces : `cp .env.example .env.local`, `npm install`, `npm run dev`.

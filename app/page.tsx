import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

const features = [
  ["🔗", "Liens & boutons", "WhatsApp, Instagram, TikTok, YouTube, LinkedIn, site web. Réordonnez et activez en un geste."],
  ["🎨", "Thèmes & aperçu direct", "Couleurs, polices et fonds personnalisés."],
  ["📊", "Statistiques réelles", "Visiteurs et clics enregistrés côté serveur."],
  ["▦", "QR code", "Généré automatiquement, téléchargeable."],
  ["🔒", "Données protégées", "Auth Supabase, RLS, routes sécurisées."],
  ["🌗", "Clair & sombre", "Fluide sur mobile, tablette et ordinateur."],
];
export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-5">
      <nav className="flex items-center justify-between py-5">
        <span className="text-lg font-bold tracking-tight">Link<span className="bg-gradient-to-br from-ac to-ac2 bg-clip-text text-transparent">Space</span></span>
        <div className="flex items-center gap-2"><ThemeToggle /><Link className="btn" href="/login">Connexion</Link><Link className="btn btn-pri" href="/signup">Commencer</Link></div>
      </nav>
      <header className="py-16 md:py-24">
        <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">Tous vos liens.<br /><span className="bg-gradient-to-br from-ac to-ac2 bg-clip-text text-transparent">Une seule page.</span></h1>
        <p className="mt-4 max-w-xl text-lg" style={{ color: "var(--mut)" }}>Créez votre page professionnelle en quelques minutes : liens, contacts, QR code et statistiques réelles.</p>
        <Link href="/signup" className="btn btn-pri mt-6 inline-block">Créer ma page gratuite</Link>
      </header>
      <section className="grid gap-4 pb-16 md:grid-cols-3">
        {features.map(([i, t, d]) => (
          <div key={t} className="card p-5"><div>{i}</div><h3 className="mt-2 font-semibold">{t}</h3><p className="text-sm" style={{ color: "var(--mut)" }}>{d}</p></div>
        ))}
      </section>
    </main>
  );
}

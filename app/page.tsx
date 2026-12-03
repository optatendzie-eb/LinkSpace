import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import PageContent from "@/components/PageContent";

const demo = [
  { id: "1", label: "Mon portfolio" }, { id: "2", label: "Me écrire sur WhatsApp" },
  { id: "3", label: "Instagram" }, { id: "4", label: "Chaîne YouTube" },
];
const steps = [
  ["Créez votre compte", "Email et mot de passe, ou Google. Gratuit, sans carte bancaire."],
  ["Ajoutez vos liens", "WhatsApp, Instagram, TikTok, YouTube, LinkedIn, votre site : l’aperçu se met à jour en direct."],
  ["Partagez votre adresse", "Une seule adresse dans votre bio, vos cartes de visite, vos messages."],
];
const features: [string, string, boolean][] = [
  ["Liens et boutons", "Ajoutez, modifiez, réordonnez, activez ou désactivez chaque lien.", true],
  ["Aperçu en direct", "Voyez votre page sur un téléphone pendant que vous l’éditez.", true],
  ["Visites et clics", "Chaque visite et chaque clic est enregistré côté serveur.", true],
  ["Thèmes, couleurs et polices", "Donnez à votre page l’allure de votre marque.", false],
  ["QR code", "Un code prêt à imprimer ou à partager.", false],
  ["Plusieurs pages et sans marque LinkSpace", "Inclus dans l’offre Premium.", false],
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <span className="text-lg font-extrabold tracking-tight">LinkSpace</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link className="ghost" href="/login">Se connecter</Link>
          <Link className="btn btn-pri" href="/signup">Créer ma page</Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        <section className="grid items-center gap-12 py-14 md:grid-cols-[1.15fr_.85fr] md:py-24">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Une page pour tous vos liens.</h1>
            <p className="mut mt-5 max-w-md text-lg leading-relaxed">Regroupez vos réseaux, votre WhatsApp et votre site sur une seule adresse, et voyez qui clique.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="btn btn-pri px-5 py-3">Créer ma page gratuite</Link>
              <a href="#fonctions" className="btn px-5 py-3">Voir les fonctions</a>
            </div>
          </div>
          <div className="phone" aria-hidden="true"><div className="screen">
            <PageContent preview name="Amina Diallo" bio="Designer produit à Douala" links={demo} />
          </div></div>
        </section>

        <section className="border-t py-14" style={{ borderColor: "var(--line)" }}>
          <h2 className="text-2xl font-extrabold tracking-tight">En ligne en trois étapes</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map(([t, d], i) => (
              <li key={t}><span className="text-sm font-extrabold" style={{ color: "var(--ac)" }}>{i + 1}</span>
                <h3 className="mt-1 font-bold">{t}</h3><p className="mut mt-1 text-sm leading-relaxed">{d}</p></li>
            ))}
          </ol>
        </section>

        <section id="fonctions" className="border-t py-14" style={{ borderColor: "var(--line)" }}>
          <h2 className="text-2xl font-extrabold tracking-tight">Ce qui marche aujourd’hui, et ce qui arrive</h2>
          <ul className="card mt-8 overflow-hidden">
            {features.map(([t, d, on]) => (
              <li key={t} className="row">
                <div className="min-w-0 flex-1" style={{ flexBasis: "14rem" }}><p className="font-bold">{t}</p><p className="mut text-sm">{d}</p></div>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={on ? { background: "var(--ac)", color: "var(--ac-ink)" } : { background: "var(--soft)", color: "var(--mut)" }}>{on ? "Disponible" : "Bientôt"}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t py-14" style={{ borderColor: "var(--line)" }}>
          <h2 className="text-2xl font-extrabold tracking-tight">Tarifs</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="card p-6"><h3 className="font-extrabold">Gratuit</h3><p className="mt-1 text-3xl font-extrabold">0 €</p>
              <ul className="mut mt-4 space-y-1 text-sm"><li>Une page personnelle</li><li>Liens illimités</li><li>Statistiques de base</li></ul>
              <Link href="/signup" className="btn btn-pri mt-6">Commencer</Link></div>
            <div className="card p-6"><h3 className="font-extrabold">Premium</h3><p className="mut mt-1 text-lg font-bold">Bientôt disponible</p>
              <ul className="mut mt-4 space-y-1 text-sm"><li>Thèmes exclusifs et personnalisation avancée</li><li>Statistiques détaillées</li><li>Sans marque LinkSpace, plusieurs pages</li></ul></div>
          </div>
        </section>
      </main>
      <footer className="mut border-t py-8 text-center text-sm" style={{ borderColor: "var(--line)" }}>© 2026 LinkSpace</footer>
    </div>
  );
}

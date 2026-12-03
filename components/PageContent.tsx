type L = { id: string; label: string };
// Rendu partagé : aperçu du dashboard ET page publique (donc identiques).
export default function PageContent({ name, bio, links, preview = false }: { name: string; bio?: string | null; links: L[]; preview?: boolean }) {
  const initial = (name.trim().charAt(0) || "?").toUpperCase();
  return (
    <div className="flex flex-col items-center text-center">
      <div className="grid h-20 w-20 place-items-center rounded-full text-2xl font-extrabold" style={{ background: "var(--ac)", color: "var(--ac-ink)" }}>{initial}</div>
      <h2 className="mt-4 text-xl font-extrabold tracking-tight">{name}</h2>
      {bio && <p className="mut mt-1.5 max-w-[28ch] text-sm leading-relaxed">{bio}</p>}
      <div className="mt-6 w-full space-y-2.5">
        {links.length === 0 && preview && <p className="mut text-sm">Vos liens actifs apparaîtront ici.</p>}
        {links.map((l) => preview
          ? <div key={l.id} className="pl">{l.label}</div>
          : <a key={l.id} href={`/r/${l.id}`} className="pl">{l.label}</a>)}
      </div>
    </div>
  );
}

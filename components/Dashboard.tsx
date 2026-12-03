"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import PageContent from "@/components/PageContent";

export type PageRow = { id: string; slug: string; title: string | null; bio: string | null };
export type LinkRow = { id: string; label: string; url: string; kind: string; position: number; is_active: boolean };
type Stats = { views: number; views7: number; clicks: number; per: Record<string, number> };
type Tab = "links" | "profile" | "stats" | "preview";

const KINDS: Record<string, string> = {
  website: "Site web", whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook",
  tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn", custom: "Bouton personnalisé",
};
const TABS: [Tab, string][] = [["links", "Liens"], ["profile", "Profil"], ["stats", "Statistiques"], ["preview", "Aperçu"]];

function buildUrl(kind: string, value: string): string {
  const v = value.trim();
  if (kind === "whatsapp") { const d = v.replace(/\D/g, ""); return d ? `https://wa.me/${d}` : ""; }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  return v ? `https://${v}` : "";
}
const linkSchema = z.object({
  label: z.string().trim().min(1, "Le titre est obligatoire").max(80, "Titre trop long"),
  url: z.string().url("Lien invalide"),
});

export default function Dashboard({ initialPage, initialLinks, defaultName }: { initialPage: PageRow | null; initialLinks: LinkRow[]; defaultName: string }) {
  const sb = useMemo(() => createClient(), []);
  const [page, setPage] = useState(initialPage);
  const [links, setLinks] = useState(initialLinks);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<Tab>("links");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState(initialPage?.title ?? "");
  const [bio, setBio] = useState(initialPage?.bio ?? "");
  const [kind, setKind] = useState("website");
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [edit, setEdit] = useState<{ id: string; label: string; value: string } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const ok = (text: string) => setMsg({ ok: true, text });
  const fail = (text: string) => setMsg({ ok: false, text });
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); }, [msg]);

  const loadStats = useCallback(async () => {
    if (!page) return;
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const [v, v7, c] = await Promise.all([
      sb.from("page_views").select("id", { count: "exact", head: true }).eq("page_id", page.id),
      sb.from("page_views").select("id", { count: "exact", head: true }).eq("page_id", page.id).gte("created_at", since),
      sb.from("link_clicks").select("link_id").eq("page_id", page.id),
    ]);
    const per: Record<string, number> = {};
    (c.data ?? []).forEach((r) => { per[r.link_id] = (per[r.link_id] ?? 0) + 1; });
    setStats({ views: v.count ?? 0, views7: v7.count ?? 0, clicks: c.data?.length ?? 0, per });
  }, [sb, page]);
  useEffect(() => { loadStats(); }, [loadStats]);

  async function createPage(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[a-z0-9_-]{3,30}$/.test(slug)) return fail("3 à 30 caractères : lettres minuscules, chiffres, - ou _");
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return fail("Session expirée, reconnectez-vous.");
    const { data, error } = await sb.from("pages").insert({ owner_id: user.id, slug, title: defaultName }).select("id, slug, title, bio").single();
    if (error) return fail(error.code === "23505" ? "Ce nom est déjà pris." : error.message);
    setPage(data); setTitle(data.title ?? ""); ok("Page créée.");
  }
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); if (!page) return;
    if (title.length > 80 || bio.length > 300) return fail("Nom (80 max) ou bio (300 max) trop long.");
    const { error } = await sb.from("pages").update({ title, bio }).eq("id", page.id);
    error ? fail(error.message) : ok("Profil enregistré.");
  }
  async function addLink(e: React.FormEvent) {
    e.preventDefault(); if (!page) return;
    const p = linkSchema.safeParse({ label: label || KINDS[kind], url: buildUrl(kind, value) });
    if (!p.success) return fail(p.error.issues[0].message);
    const position = links.length ? Math.max(...links.map((l) => l.position)) + 1 : 0;
    const { data, error } = await sb.from("links").insert({ page_id: page.id, kind, label: p.data.label, url: p.data.url, position }).select("id, label, url, kind, position, is_active").single();
    if (error) return fail(error.message);
    setLinks([...links, data]); setLabel(""); setValue(""); ok("Lien ajouté.");
  }
  async function toggle(l: LinkRow) {
    const { error } = await sb.from("links").update({ is_active: !l.is_active }).eq("id", l.id);
    error ? fail(error.message) : setLinks(links.map((x) => (x.id === l.id ? { ...x, is_active: !l.is_active } : x)));
  }
  async function remove(l: LinkRow) {
    if (!confirm(`Supprimer « ${l.label} » ?`)) return;
    const { error } = await sb.from("links").delete().eq("id", l.id);
    error ? fail(error.message) : setLinks(links.filter((x) => x.id !== l.id));
  }
  async function saveEdit(l: LinkRow) {
    if (!edit) return;
    const p = linkSchema.safeParse({ label: edit.label, url: buildUrl("custom", edit.value) });
    if (!p.success) return fail(p.error.issues[0].message);
    const { error } = await sb.from("links").update(p.data).eq("id", l.id);
    if (error) return fail(error.message);
    setLinks(links.map((x) => (x.id === l.id ? { ...x, ...p.data } : x))); setEdit(null); ok("Lien modifié.");
  }
  async function move(i: number, d: -1 | 1) {
    const a = links[i], b = links[i + d]; if (!b) return;
    const [r1, r2] = await Promise.all([
      sb.from("links").update({ position: b.position }).eq("id", a.id),
      sb.from("links").update({ position: a.position }).eq("id", b.id),
    ]);
    if (r1.error || r2.error) return fail("Impossible de changer l’ordre.");
    const n = [...links]; n[i] = { ...b, position: a.position }; n[i + d] = { ...a, position: b.position }; setLinks(n);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`${location.origin}/${page!.slug}`); ok("Adresse copiée."); }
    catch { fail("Copie impossible, copiez l’adresse à la main."); }
  }

  const toast = msg && <div role="status" className="toast" data-ok={msg.ok}>{msg.text}</div>;

  if (!page) {
    return (
      <>
        {toast}
        <form onSubmit={createPage} className="card mx-auto mt-10 max-w-md space-y-4 p-6">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Choisissez votre adresse</h1>
            <p className="mut mt-1 text-sm">C’est le lien que vous partagerez partout. Vous ajouterez vos liens juste après.</p>
          </div>
          <label className="field"><span className="mut">/</span>
            <input placeholder="votre-nom" value={slug} maxLength={30} spellCheck={false} autoFocus aria-label="Nom d’utilisateur"
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))} /></label>
          <button className="btn btn-pri w-full">Créer ma page</button>
        </form>
      </>
    );
  }

  const showLeft = tab !== "preview";
  const maxClicks = Math.max(1, ...Object.values(stats?.per ?? {}));
  return (
    <>
      {toast}
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0"><p className="mut text-xs">Votre adresse publique</p><p className="truncate font-bold">/{page.slug}</p></div>
        <div className="flex gap-2"><button className="btn" onClick={copy}>Copier</button><a className="btn btn-pri" href={`/${page.slug}`} target="_blank" rel="noreferrer">Voir ma page</a></div>
      </div>
      <div role="tablist" className="seg mb-5">
        {TABS.map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k || (k === "links" && tab === "preview")} className={k === "preview" ? "lg:hidden" : ""} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={showLeft ? "" : "hidden lg:block"}>
          {(tab === "links" || tab === "preview") && (
            <div className="space-y-5">
              <form onSubmit={addLink} className="card space-y-3 p-4">
                <h2 className="font-extrabold">Ajouter un lien</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select className="inp" value={kind} aria-label="Type de lien" onChange={(e) => setKind(e.target.value)}>
                    {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <input className="inp" placeholder={`Titre (${KINDS[kind]})`} value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} />
                </div>
                <input className="inp" placeholder={kind === "whatsapp" ? "Numéro avec indicatif, ex. 237600000000" : "https://…"} value={value} onChange={(e) => setValue(e.target.value)} required />
                <button className="btn btn-pri">Ajouter</button>
              </form>
              <div className="card overflow-hidden">
                {links.length === 0 && <p className="mut p-5 text-sm">Aucun lien pour le moment. Ajoutez le premier ci-dessus : il apparaît tout de suite dans l’aperçu.</p>}
                <ul>
                  {links.map((l, i) => (
                    <li key={l.id} className="row" style={{ opacity: l.is_active ? 1 : 0.55 }}>
                      {edit?.id === l.id ? (
                        <div className="w-full space-y-2">
                          <input className="inp" value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} aria-label="Titre" />
                          <input className="inp" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} aria-label="Adresse du lien" />
                          <div className="flex gap-2"><button className="btn btn-pri" onClick={() => saveEdit(l)}>Enregistrer</button><button className="btn" onClick={() => setEdit(null)}>Annuler</button></div>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1" style={{ flexBasis: "10rem" }}>
                            <p className="truncate font-bold">{l.label}</p>
                            <p className="mut truncate text-xs">{KINDS[l.kind] ?? l.kind} · {l.url}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button className="ico" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">↑</button>
                            <button className="ico" disabled={i === links.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
                            <button role="switch" aria-checked={l.is_active} aria-label={l.is_active ? "Désactiver le lien" : "Activer le lien"} className="sw mx-1" onClick={() => toggle(l)} />
                            <button className="ghost" onClick={() => setEdit({ id: l.id, label: l.label, value: l.url })}>Modifier</button>
                            <button className="ghost" onClick={() => remove(l)}>Supprimer</button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          {tab === "profile" && (
            <form onSubmit={saveProfile} className="card space-y-3 p-4">
              <h2 className="font-extrabold">Profil</h2>
              <label className="block text-sm font-semibold">Nom affiché<input className="inp mt-1" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
              <label className="block text-sm font-semibold">Biographie<textarea className="inp mt-1" rows={4} value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} /></label>
              <p className="mut text-xs">{bio.length}/300 · La photo, la bannière et les thèmes arrivent bientôt.</p>
              <button className="btn btn-pri">Enregistrer</button>
            </form>
          )}
          {tab === "stats" && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3">
                {([["Visites", stats?.views], ["7 derniers jours", stats?.views7], ["Clics", stats?.clicks]] as const).map(([t, n]) => (
                  <div key={t} className="card p-4"><p className="text-3xl font-extrabold tracking-tight">{n ?? "…"}</p><p className="mut text-xs">{t}</p></div>
                ))}
              </div>
              <div className="card p-4">
                <h2 className="mb-3 font-extrabold">Clics par lien</h2>
                {links.length === 0 && <p className="mut text-sm">Pas encore de lien.</p>}
                <ul className="space-y-3">
                  {links.map((l) => {
                    const n = stats?.per[l.id] ?? 0;
                    return (
                      <li key={l.id}>
                        <div className="flex justify-between text-sm"><span className="truncate font-semibold">{l.label}</span><span className="mut">{n}</span></div>
                        <div className="mt-1 h-1.5 rounded-full" style={{ background: "var(--soft)" }}><div className="h-full rounded-full" style={{ width: `${(n / maxClicks) * 100}%`, background: "var(--ac)" }} /></div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
        <aside className={tab === "preview" ? "" : "hidden lg:block"}>
          <div className="lg:sticky lg:top-6">
            <div className="phone"><div className="screen"><PageContent preview name={title || page.slug} bio={bio} links={links.filter((l) => l.is_active)} /></div></div>
            <p className="mut mt-3 text-center text-xs">Aperçu en direct</p>
          </div>
        </aside>
      </div>
    </>
  );
}

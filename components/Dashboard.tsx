"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

export type PageRow = { id: string; slug: string; title: string | null; bio: string | null };
export type LinkRow = { id: string; label: string; url: string; kind: string; position: number; is_active: boolean };
type Stats = { views: number; views7: number; clicks: number; per: Record<string, number> };

const KINDS: Record<string, string> = {
  website: "Site web", whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook",
  tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn", custom: "Bouton personnalisé",
};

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
    e.preventDefault(); setMsg(null);
    if (!/^[a-z0-9_-]{3,30}$/.test(slug)) return fail("3 à 30 caractères : lettres minuscules, chiffres, - ou _");
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return fail("Session expirée, reconnectez-vous.");
    const { data, error } = await sb.from("pages").insert({ owner_id: user.id, slug, title: defaultName }).select("id, slug, title, bio").single();
    if (error) return fail(error.code === "23505" ? "Ce nom est déjà pris." : error.message);
    setPage(data); setTitle(data.title ?? ""); ok("Page créée !");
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
    try { await navigator.clipboard.writeText(`${location.origin}/${page!.slug}`); ok("URL copiée."); }
    catch { fail("Copie impossible, copiez l’adresse à la main."); }
  }

  const note = msg && <p role="alert" className={`text-sm ${msg.ok ? "text-green-600" : "text-red-500"}`}>{msg.text}</p>;

  if (!page) {
    return (
      <form onSubmit={createPage} className="card space-y-3 p-5">
        <h2 className="font-semibold">Créez votre page</h2>
        <div className="flex items-center gap-2"><span className="text-sm" style={{ color: "var(--mut)" }}>/</span>
          <input className="inp" placeholder="votre-nom" value={slug} maxLength={30} spellCheck={false}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))} /></div>
        {note}<button className="btn btn-pri">Créer ma page</button>
      </form>
    );
  }
  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div><p className="text-xs" style={{ color: "var(--mut)" }}>Votre URL publique</p><p className="font-semibold">/{page.slug}</p></div>
        <div className="flex gap-2"><button className="btn" onClick={copy}>Copier</button><a className="btn" href={`/${page.slug}`} target="_blank" rel="noreferrer">Ouvrir</a></div>
      </section>
      {note}
      <section className="grid grid-cols-3 gap-3 text-center">
        {[["Visites", stats?.views], ["7 derniers jours", stats?.views7], ["Clics", stats?.clicks]].map(([t, n]) => (
          <div key={t as string} className="card p-4"><p className="text-2xl font-bold">{n ?? "…"}</p><p className="text-xs" style={{ color: "var(--mut)" }}>{t}</p></div>
        ))}
      </section>
      <form onSubmit={saveProfile} className="card space-y-3 p-5">
        <h2 className="font-semibold">Profil</h2>
        <input className="inp" placeholder="Nom affiché" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="inp" placeholder="Biographie" rows={3} value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} />
        <button className="btn btn-pri">Enregistrer</button>
      </form>
      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Liens</h2>
        {links.length === 0 && <p className="text-sm" style={{ color: "var(--mut)" }}>Aucun lien pour le moment.</p>}
        {links.map((l, i) => (
          <div key={l.id} className="rounded-xl border p-3" style={{ borderColor: "var(--bd)", opacity: l.is_active ? 1 : 0.55 }}>
            {edit?.id === l.id ? (
              <div className="space-y-2">
                <input className="inp" value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} />
                <input className="inp" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} />
                <div className="flex gap-2"><button className="btn btn-pri" onClick={() => saveEdit(l)}>OK</button><button className="btn" onClick={() => setEdit(null)}>Annuler</button></div>
              </div>
            ) : (
              <>
                <p className="font-medium">{l.label} <span className="text-xs" style={{ color: "var(--mut)" }}>· {KINDS[l.kind] ?? l.kind} · {stats?.per[l.id] ?? 0} clic(s)</span></p>
                <p className="truncate text-xs" style={{ color: "var(--mut)" }}>{l.url}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-sm">
                  <button className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">↑</button>
                  <button className="btn" disabled={i === links.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
                  <button className="btn" onClick={() => toggle(l)}>{l.is_active ? "Désactiver" : "Activer"}</button>
                  <button className="btn" onClick={() => setEdit({ id: l.id, label: l.label, value: l.url })}>Modifier</button>
                  <button className="btn" onClick={() => remove(l)}>Supprimer</button>
                </div>
              </>
            )}
          </div>
        ))}
        <form onSubmit={addLink} className="space-y-2 border-t pt-3" style={{ borderColor: "var(--bd)" }}>
          <select className="inp" value={kind} onChange={(e) => setKind(e.target.value)}>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input className="inp" placeholder={`Titre (par défaut : ${KINDS[kind]})`} value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} />
          <input className="inp" placeholder={kind === "whatsapp" ? "Numéro avec indicatif, ex. 237600000000" : "https://…"} value={value} onChange={(e) => setValue(e.target.value)} required />
          <button className="btn btn-pri">Ajouter le lien</button>
        </form>
      </section>
    </>
  );
}

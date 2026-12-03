import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PublicPage({ params }: { params: { username: string } }) {
  const sb = createClient();
  const slug = params.username.toLowerCase();
  const { data: page } = await sb.from("pages").select("id, title, bio").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!page) notFound();
  const { data: links } = await sb.from("links").select("id, label").eq("page_id", page.id).eq("is_active", true).order("position");
  await sb.rpc("record_view", { p_slug: slug, p_referrer: headers().get("referer") });
  return (
    <main className="mx-auto max-w-md px-5 py-12 text-center">
      <h1 className="text-2xl font-bold">{page.title || slug}</h1>
      {page.bio && <p className="mt-2" style={{ color: "var(--mut)" }}>{page.bio}</p>}
      <div className="mt-8 space-y-3">
        {(links ?? []).map((l) => (
          <a key={l.id} href={`/r/${l.id}`} className="card block p-4 font-medium transition hover:-translate-y-0.5">{l.label}</a>
        ))}
      </div>
      <p className="mt-10 text-xs" style={{ color: "var(--mut)" }}>Créé avec LinkSpace</p>
    </main>
  );
}

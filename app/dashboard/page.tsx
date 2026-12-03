import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Dashboard, { type LinkRow } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await sb.from("profiles").select("display_name, plan").eq("id", user.id).single();
  const { data: page } = await sb.from("pages").select("id, slug, title, bio").eq("owner_id", user.id).order("created_at").limit(1).maybeSingle();
  let links: LinkRow[] = [];
  if (page) {
    const { data } = await sb.from("links").select("id, label, url, kind, position, is_active").eq("page_id", page.id).order("position");
    links = data ?? [];
  }
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Bonjour {profile?.display_name ?? user.email}</h1>
          <p className="text-sm" style={{ color: "var(--mut)" }}>Plan : {profile?.plan ?? "free"}</p>
        </div>
        <form action="/auth/signout" method="post"><button className="btn text-sm">Déconnexion</button></form>
      </header>
      <Dashboard initialPage={page} initialLinks={links} defaultName={profile?.display_name ?? ""} />
    </main>
  );
}

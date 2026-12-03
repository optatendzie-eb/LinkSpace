import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Dashboard, { type LinkRow } from "@/components/Dashboard";
import ThemeToggle from "@/components/ThemeToggle";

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
    <div className="min-h-screen">
      <header className="border-b" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/" className="text-lg font-extrabold tracking-tight">LinkSpace</Link>
          <div className="flex items-center gap-2">
            <span className="mut hidden text-sm sm:inline">{profile?.display_name ?? user.email}</span>
            <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: "var(--soft)" }}>{profile?.plan === "premium" ? "Premium" : "Gratuit"}</span>
            <ThemeToggle />
            <form action="/auth/signout" method="post"><button className="ghost">Déconnexion</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6">
        <Dashboard initialPage={page} initialLinks={links} defaultName={profile?.display_name ?? ""} />
      </main>
    </div>
  );
}

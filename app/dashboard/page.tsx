import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Dashboard() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await sb.from("profiles").select("display_name, plan").eq("id", user.id).single();
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <div className="card p-6">
        <h1 className="text-xl font-bold">Bonjour {profile?.display_name ?? user.email}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--mut)" }}>Plan : {profile?.plan ?? "free"} · Le tableau de bord complet arrive à l’étape 4.</p>
        <form action="/auth/signout" method="post" className="mt-4"><button className="btn">Se déconnecter</button></form>
      </div>
    </main>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";
const schema = z.object({
  email: z.string().email("Email invalide").optional(),
  password: z.string().min(8, "8 caractères minimum").optional(),
});
const titles: Record<Mode, string> = { login: "Connexion", signup: "Créer un compte", forgot: "Mot de passe oublié", reset: "Nouveau mot de passe" };

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const site = typeof window !== "undefined" ? window.location.origin : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const p = schema.safeParse({ email: mode === "reset" ? undefined : email, password: mode === "forgot" ? undefined : password });
    if (!p.success) return setMsg({ ok: false, text: p.error.issues[0].message });
    setBusy(true);
    const sb = createClient();
    let error: { message: string } | null = null;
    if (mode === "login") {
      ({ error } = await sb.auth.signInWithPassword({ email, password }));
      if (!error) { const n = new URLSearchParams(location.search).get("next"); router.push(n && n.startsWith("/") ? n : "/dashboard"); router.refresh(); }
    } else if (mode === "signup") {
      ({ error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${site}/auth/callback` } }));
      if (!error) setMsg({ ok: true, text: "Compte créé. Vérifiez votre email pour confirmer." });
    } else if (mode === "forgot") {
      ({ error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/callback?next=/reset-password` }));
      if (!error) setMsg({ ok: true, text: "Si ce compte existe, un email vient d’être envoyé." });
    } else {
      ({ error } = await sb.auth.updateUser({ password }));
      if (!error) router.push("/dashboard");
    }
    if (error) setMsg({ ok: false, text: error.message });
    setBusy(false);
  }
  async function google() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${site}/auth/callback` } });
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-5">
      <form onSubmit={submit} className="card w-full space-y-3 p-6">
        <Link href="/" className="block text-lg font-extrabold tracking-tight">LinkSpace</Link>
        <h1 className="text-xl font-extrabold tracking-tight">{titles[mode]}</h1>
        {mode !== "reset" && <input className="inp" type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />}
        {mode !== "forgot" && <input className="inp" type="password" placeholder="Mot de passe" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required />}
        {msg && <p role="alert" className={msg.ok ? "text-sm text-green-600" : "text-sm text-red-500"}>{msg.text}</p>}
        <button className="btn btn-pri w-full" disabled={busy}>{busy ? "…" : titles[mode]}</button>
        {(mode === "login" || mode === "signup") && <button type="button" className="btn w-full" onClick={google}>Continuer avec Google</button>}
        <div className="flex justify-between text-sm" style={{ color: "var(--mut)" }}>
          {mode === "login" && <><Link href="/signup">Créer un compte</Link><Link href="/forgot-password">Mot de passe oublié ?</Link></>}
          {mode === "signup" && <Link href="/login">Déjà inscrit ? Connexion</Link>}
          {mode === "forgot" && <Link href="/login">Retour</Link>}
        </div>
      </form>
    </main>
  );
}

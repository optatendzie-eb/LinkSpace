import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import PageContent from "@/components/PageContent";

export const dynamic = "force-dynamic";

export default async function PublicPage({ params }: { params: { username: string } }) {
  const sb = createClient();
  const slug = params.username.toLowerCase();
  const { data: page } = await sb.from("pages").select("id, title, bio").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!page) notFound();
  const { data: links } = await sb.from("links").select("id, label").eq("page_id", page.id).eq("is_active", true).order("position");
  await sb.rpc("record_view", { p_slug: slug, p_referrer: headers().get("referer") });
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-between px-5 py-14">
      <PageContent name={page.title || slug} bio={page.bio} links={links ?? []} />
      <p className="mut mt-12 text-center text-xs">Page créée avec <Link href="/" className="font-bold underline">LinkSpace</Link></p>
    </main>
  );
}

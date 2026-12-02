import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
// Enregistre le clic côté serveur puis redirige vers l'URL du lien.
export async function GET(req: Request, { params }: { params: { linkId: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.linkId)) return NextResponse.redirect(new URL("/", req.url));
  const { data } = await createClient().rpc("track_click", { p_link: params.linkId });
  return NextResponse.redirect(typeof data === "string" ? data : new URL("/", req.url));
}

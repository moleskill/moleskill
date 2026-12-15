import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";

export async function GET() {
  const user = await getUser();
  if (!user?.avatarPath) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const { data, error } = await admin().storage.from("meetings").createSignedUrl(user.avatarPath, 60 * 60);
  if (error || !data?.signedUrl) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
}

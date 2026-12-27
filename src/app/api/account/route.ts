import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { revokeApple } from "@/lib/apple";
import { currentCaller } from "@/lib/supabase/server";
import { SUPABASE_URL } from "@/lib/supabase/env";

// Deletes the signed-in person's account and everything in it. Leaves each pair first so
// partners keep a clean pair (their own swipes stay; shared matches are cleared).
export async function DELETE(request: Request) {
  const { sb, user } = await currentCaller();
  if (!user) return NextResponse.json({ error: "signed_out" }, { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ error: "Account deletion isn't configured on this server" }, { status: 500 });

  const { data: pairs } = await sb.from("pair_members").select("pair_id").eq("user_id", user.id);
  for (const p of pairs ?? []) await sb.rpc("leave_pair", { p_pair: p.pair_id });

  const admin = createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await sb.auth.signOut();

  // The app sends a fresh code for people who signed in with Apple. Their account is gone either way.
  const { appleCode } = ((await request.json().catch(() => null)) ?? {}) as { appleCode?: unknown };
  if (typeof appleCode === "string") await revokeApple(appleCode).catch((e) => console.error("Couldn't revoke Apple sign-in:", e));
  return NextResponse.json({ ok: true });
}

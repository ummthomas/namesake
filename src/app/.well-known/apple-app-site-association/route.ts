import { connection } from "next/server";
import { APPLE_BUNDLE_ID } from "@/lib/apple";

/** Tells iPhones that invite links belong to the app, so they open there when it's installed. */
export async function GET() {
  await connection();
  const team = process.env.APPLE_TEAM_ID;
  if (!team) return new Response(null, { status: 404 });
  return Response.json({ applinks: { details: [{ appIDs: [`${team}.${APPLE_BUNDLE_ID}`], components: [{ "/": "/invite/*" }] }] } });
}

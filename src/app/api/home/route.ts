import type { NextRequest } from "next/server";

/** Where the caller is, going by their connection. For the phone app, which can't read Vercel's headers itself. */
export function GET(request: NextRequest) {
  return Response.json({ country: request.headers.get("x-vercel-ip-country"), region: request.headers.get("x-vercel-ip-country-region") });
}

import "server-only";
import { sign } from "node:crypto";

/** The iPhone app's bundle identifier: keep it the same as in mobile/app.config.ts. */
export const APPLE_BUNDLE_ID = "uk.co.tommoore.namesake";

/** How this server proves to Apple who it is: a short-lived token signed with the team's key. */
function clientSecret() {
  const { APPLE_TEAM_ID: iss, APPLE_KEY_ID: kid, APPLE_PRIVATE_KEY: key } = process.env;
  if (!iss || !kid || !key) throw new Error("APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY aren't all set");
  const now = Math.floor(Date.now() / 1000);
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${part({ alg: "ES256", kid })}.${part({ iss, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: APPLE_BUNDLE_ID })}`;
  return `${body}.${sign("sha256", Buffer.from(body), { key: key.replace(/\\n/g, "\n"), dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

async function ask(path: string, fields: Record<string, string>) {
  const r = await fetch(`https://appleid.apple.com/auth/${path}`, {
    method: "POST",
    body: new URLSearchParams({ client_id: APPLE_BUNDLE_ID, client_secret: clientSecret(), ...fields }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Apple answered ${r.status} to ${path}`);
  return r;
}

/** Cuts the link between someone's Apple account and Namesake. The App Store requires it when an account is deleted. */
export async function revokeApple(code: string) {
  const { refresh_token } = (await (await ask("token", { grant_type: "authorization_code", code })).json()) as { refresh_token: string };
  await ask("revoke", { token: refresh_token, token_type_hint: "refresh_token" });
}

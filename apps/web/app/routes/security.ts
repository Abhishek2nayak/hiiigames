import { CONTACT, SITE } from "@/lib/env.server";

/** Where people who find a security hole can write to. The format is RFC 9116, which wants an end date. */
export function loader() {
  if (!CONTACT) throw new Response(null, { status: 404 });
  const expires = new Date(Date.now() + 180 * 86_400_000).toISOString();
  return new Response(`Contact: mailto:${CONTACT}\nExpires: ${expires}\nPreferred-Languages: en, hi\nCanonical: ${SITE}/.well-known/security.txt\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

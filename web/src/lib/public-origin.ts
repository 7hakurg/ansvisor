import { publicUrl } from '@/config/site';

/**
 * The origin people reach the app at, for redirects and links that need a
 * whole URL. `request.url` can't say: self-hosted behind a reverse proxy,
 * Next.js builds it from the address the server listens on
 * (`https://localhost:13000`), whatever the Host header is, and a redirect
 * there leaves the visitor on their own machine.
 *
 * NEXT_PUBLIC_APP_URL decides. Forwarded headers never do: a visitor can set
 * them, and the link would follow. Without a usable one (local development)
 * it is the request's own origin.
 */
export function publicOrigin(request: Request): string {
  const configured = publicUrl(process.env.NEXT_PUBLIC_APP_URL);
  return new URL(configured ?? request.url).origin;
}

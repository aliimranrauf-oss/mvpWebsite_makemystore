// Career Building (CV, cover letter, LinkedIn) is hidden for visitors in these
// countries (ISO 3166-1 alpha-2 codes: PK Pakistan, AF Afghanistan, BD Bangladesh,
// GB United Kingdom). To hide it in another country, add its code to the list. Country comes from the visitor's IP address
// via the x-vercel-ip-country header, read once in middleware.ts and stored in
// a cookie so client components can read it without an extra request.
export const CAREER_BLOCKED_COUNTRIES = ["PK", "AF", "BD", "GB"];
export const GEO_COOKIE = "mms_geo";

export function isCareerBlocked(country?: string | null): boolean {
  return !!country && CAREER_BLOCKED_COUNTRIES.includes(country.toUpperCase());
}

/** Browser only. Returns the country code saved by middleware, or null. */
export function readGeoCookie(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${GEO_COOKIE}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

/** Browser only. True when this visitor must not see Career Building. */
export function isCareerBlockedClient(): boolean {
  return isCareerBlocked(readGeoCookie());
}

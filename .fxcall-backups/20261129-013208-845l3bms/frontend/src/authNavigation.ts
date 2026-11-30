const FALLBACK = "/(tabs)/meetings";

/** Keep post-login navigation inside FX CALL, including invitation return paths. */
export function loginDestination(next?: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u0020]/.test(next)) return FALLBACK;
  if (/^\/auth\/login(?:[/?#]|$)/.test(next)) return FALLBACK;
  return next;
}

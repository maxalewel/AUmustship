import { createHash, timingSafeEqual } from "node:crypto";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function bearerMatches(header: string | null, expected: string): boolean {
  if (!expected) return false;
  const prefix = "Bearer ";
  if (!header || !header.startsWith(prefix)) return false;
  const provided = header.slice(prefix.length);
  if (!provided) return false;
  return timingSafeEqual(digest(provided), digest(expected));
}

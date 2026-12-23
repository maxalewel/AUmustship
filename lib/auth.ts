import { createHash, timingSafeEqual } from "node:crypto";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function writeTokenFromEnv(): string {
  const primary = process.env.MUST_SHIP_WRITE_TOKEN?.trim() ?? "";
  if (primary !== "") return primary;
  return process.env.UPDATE_API_TOKEN?.trim() ?? "";
}

export function bearerMatches(header: string | null, expected: string): boolean {
  const expectedToken = expected.trim();
  if (!expectedToken) return false;
  const raw = (header ?? "").trim();
  const prefix = "Bearer ";
  if (!raw.startsWith(prefix)) return false;
  const provided = raw.slice(prefix.length).trim();
  if (!provided) return false;
  return timingSafeEqual(digest(provided), digest(expectedToken));
}

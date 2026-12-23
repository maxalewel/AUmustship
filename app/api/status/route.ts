import { bearerMatches, writeTokenFromEnv } from "@/lib/auth";
import { getStatus, parseStatusUpdate, saveStatus } from "@/lib/status";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = {
  "cache-control": "no-store",
};

export async function GET() {
  try {
    const status = await getStatus();
    return Response.json(status, { headers: noStore });
  } catch {
    return Response.json({ error: "status unavailable" }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request) {
  if (!bearerMatches(request.headers.get("authorization"), writeTokenFromEnv())) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400, headers: noStore });
  }

  const parsed = parseStatusUpdate(body);
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400, headers: noStore });
  }

  try {
    const status = await saveStatus(parsed);
    return Response.json(status, { status: 200, headers: noStore });
  } catch {
    return Response.json({ error: "status unavailable" }, { status: 503, headers: noStore });
  }
}

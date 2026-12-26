import { sql } from "./db";

export type Category = {
  name: string;
  left: number;
};

export type ShipStatus = {
  itemsLeft: number;
  deadline: string | null;
  topCategories: Category[];
  asOf: string;
  updatedAt: string;
};

type StatusRow = {
  items_left: number;
  deadline: string | null;
  top_categories: Category[] | string;
  as_of: string;
  updated_at: Date | string;
};

const MAX_ITEMS = 10_000_000;
const MAX_CATEGORIES = 20;
const MAX_NAME = 120;
const MAX_AS_OF = 200;

function asIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function parseCategories(value: Category[] | string): Category[] {
  const raw = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const name = "name" in entry ? String((entry as Category).name ?? "").trim() : "";
      const left = Number((entry as Category).left);
      if (!name || !Number.isFinite(left)) return null;
      return { name, left: Math.trunc(left) };
    })
    .filter((entry): entry is Category => entry !== null)
    .sort((a, b) => b.left - a.left || a.name.localeCompare(b.name));
}

function storedDeadline(value: string | null): string | null {
  const deadline = value?.trim() ?? "";
  return deadline === "" ? null : deadline;
}

function rowToStatus(row: StatusRow): ShipStatus {
  return {
    itemsLeft: Number(row.items_left),
    deadline: storedDeadline(row.deadline),
    topCategories: parseCategories(row.top_categories),
    asOf: row.as_of,
    updatedAt: asIso(row.updated_at),
  };
}

export async function getStatus(): Promise<ShipStatus> {
  const rows = await sql<StatusRow>(
    "select items_left, deadline, top_categories, as_of, updated_at from ship_status where id = 1",
  );
  if (rows[0]) return rowToStatus(rows[0]);

  await sql(
    `insert into ship_status (id, items_left, deadline, top_categories, as_of)
     values ($1, $2, $3, $4::jsonb, $5)
     on conflict (id) do nothing`,
    [
      1,
      6618,
      null,
      JSON.stringify([
        { name: "Layflat", left: 2451 },
        { name: "Hardcover", left: 2234 },
        { name: "7x7s (Everyday Photo Book)", left: 954 },
        { name: "Signature Layflat", left: 871 },
      ]),
      "Monday, Dec 21, 2026 at 11:22 AM CST",
    ],
  );

  const seeded = await sql<StatusRow>(
    "select items_left, deadline, top_categories, as_of, updated_at from ship_status where id = 1",
  );
  if (!seeded[0]) {
    throw new Error("ship status is unavailable");
  }
  return rowToStatus(seeded[0]);
}

export type StatusUpdate = {
  itemsLeft: number;
  topCategories: Category[];
  asOf: string;
  deadline?: string | null;
};

function parseDeadline(value: unknown): string | null | { error: string } {
  if (value === null) return null;
  if (typeof value !== "string") {
    return { error: "deadline must be an ISO timestamp string, null, or empty" };
  }
  const deadline = value.trim();
  if (deadline === "") return null;
  const parsed = Date.parse(deadline);
  if (!Number.isFinite(parsed)) {
    return { error: "deadline must be a valid ISO timestamp string" };
  }
  return deadline;
}

export function parseStatusUpdate(body: unknown): StatusUpdate | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "JSON object required" };
  }
  const input = body as Record<string, unknown>;
  const itemsLeft = input.itemsLeft;
  if (typeof itemsLeft !== "number" || !Number.isInteger(itemsLeft) || itemsLeft < 0 || itemsLeft > MAX_ITEMS) {
    return { error: "itemsLeft must be an integer between 0 and 10000000" };
  }
  if (!Array.isArray(input.topCategories) || input.topCategories.length < 1 || input.topCategories.length > MAX_CATEGORIES) {
    return { error: "topCategories must be an array of 1 to 20 categories" };
  }
  const topCategories: Category[] = [];
  for (const entry of input.topCategories) {
    if (!entry || typeof entry !== "object") {
      return { error: "each category must be an object with name and left" };
    }
    const name = typeof (entry as Category).name === "string" ? (entry as Category).name.trim() : "";
    const left = (entry as Category).left;
    if (!name || name.length > MAX_NAME) {
      return { error: "each category name must be a non-empty string up to 120 characters" };
    }
    if (typeof left !== "number" || !Number.isInteger(left) || left < 0 || left > MAX_ITEMS) {
      return { error: "each category left must be an integer between 0 and 10000000" };
    }
    topCategories.push({ name, left });
  }
  const asOf = typeof input.asOf === "string" ? input.asOf.trim() : "";
  if (!asOf || asOf.length > MAX_AS_OF) {
    return { error: "asOf must be a non-empty string up to 200 characters" };
  }
  topCategories.sort((a, b) => b.left - a.left || a.name.localeCompare(b.name));
  if (input.deadline === undefined) {
    return { itemsLeft, topCategories, asOf };
  }
  const deadline = parseDeadline(input.deadline);
  if (deadline !== null && typeof deadline !== "string") return deadline;
  return { itemsLeft, topCategories, asOf, deadline };
}

export async function saveStatus(update: StatusUpdate): Promise<ShipStatus> {
  const rows = await sql<StatusRow>(
    `update ship_status
     set items_left = $1,
         top_categories = $2::jsonb,
         as_of = $3,
         deadline = case when $4::int = 1 then $5 else deadline end,
         updated_at = now()
     where id = 1
     returning items_left, deadline, top_categories, as_of, updated_at`,
    [
      update.itemsLeft,
      JSON.stringify(update.topCategories),
      update.asOf,
      update.deadline === undefined ? 0 : 1,
      update.deadline ?? null,
    ],
  );
  if (rows[0]) return rowToStatus(rows[0]);
  await getStatus();
  return saveStatus(update);
}

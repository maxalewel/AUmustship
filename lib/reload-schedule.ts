const CHICAGO = "America/Chicago";
const WINDOW_START_MINUTES = 8 * 60;
const WINDOW_END_MINUTES = 17 * 60 + 30;
const SLOT_MINUTES = 15;

type ChicagoParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partValue(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  return Number(parts.find((part) => part.type === type)?.value);
}

export function chicagoParts(ms: number): ChicagoParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHICAGO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const hour = partValue(parts, "hour");
  return {
    year: partValue(parts, "year"),
    month: partValue(parts, "month"),
    day: partValue(parts, "day"),
    hour: hour === 24 ? 0 : hour,
    minute: partValue(parts, "minute"),
    second: partValue(parts, "second"),
  };
}

export function chicagoWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
): number {
  const desired = Date.UTC(year, month - 1, day, hour, minute, second);
  let utc = desired;
  for (let i = 0; i < 4; i += 1) {
    const observedParts = chicagoParts(utc);
    const observed = Date.UTC(
      observedParts.year,
      observedParts.month - 1,
      observedParts.day,
      observedParts.hour,
      observedParts.minute,
      observedParts.second,
    );
    const delta = desired - observed;
    if (delta === 0) return utc;
    utc += delta;
  }
  return utc;
}

function addChicagoDays(year: number, month: number, day: number, days: number): ChicagoParts {
  const noon = chicagoWallTimeToUtc(year, month, day, 12, 0, 0);
  return chicagoParts(noon + days * 24 * 60 * 60 * 1000);
}

export function nextReloadAt(nowMs: number): number {
  const now = chicagoParts(nowMs);
  for (let minutes = WINDOW_START_MINUTES; minutes <= WINDOW_END_MINUTES; minutes += SLOT_MINUTES) {
    const slot = chicagoWallTimeToUtc(
      now.year,
      now.month,
      now.day,
      Math.floor(minutes / 60),
      minutes % 60,
      0,
    );
    if (slot > nowMs) return slot;
  }
  const tomorrow = addChicagoDays(now.year, now.month, now.day, 1);
  return chicagoWallTimeToUtc(tomorrow.year, tomorrow.month, tomorrow.day, 8, 0, 0);
}

export interface TimezoneOption {
  value: string;
  label: string;
}

export const COMMON_TIMEZONES: TimezoneOption[] = [
  { value: "America/Mexico_City", label: "Ciudad de México (CST)" },
  { value: "America/Bogota", label: "Bogotá / Lima / Quito (COT/PET)" },
  { value: "America/Caracas", label: "Caracas (VET)" },
  { value: "America/Santiago", label: "Santiago (CLT)" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires (ART)" },
  { value: "America/New_York", label: "Nueva York / Miami (EST)" },
  { value: "America/Los_Angeles", label: "Los Ángeles (PST)" },
  { value: "Europe/Madrid", label: "Madrid / Barcelona (CET)" },
  { value: "UTC", label: "UTC" },
];

export function detectBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && tz.length > 0 ? tz : "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Validates that an IANA timezone string is accepted by Intl.DateTimeFormat.
 */
export function isValidTimezone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Computes the UTC offset in minutes for a given instant and IANA timezone.
 */
function getTimezoneOffsetMinutes(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  const asUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    map.hour,
    map.minute,
    map.second
  );
  return (asUtc - date.getTime()) / 60000;
}

/**
 * Converts a local date ("YYYY-MM-DD"), time ("HH:mm"), and IANA timezone
 * into a UTC ISO string.
 */
export function zonedDateTimeToIso(
  dateStr: string,
  timeStr: string,
  timeZone: string
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return null;
  if (!isValidTimezone(timeZone)) return null;

  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);

  // Start with the wall-clock time interpreted as UTC
  const naiveUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offset1 = getTimezoneOffsetMinutes(naiveUtc, timeZone);
  const candidate = new Date(naiveUtc.getTime() - offset1 * 60000);

  // Refine once for DST boundary accuracy
  const offset2 = getTimezoneOffsetMinutes(candidate, timeZone);
  const resolved = new Date(naiveUtc.getTime() - offset2 * 60000);

  if (Number.isNaN(resolved.getTime())) return null;
  return resolved.toISOString();
}

export function formatUnlockDate(isoDate: string, timeZone?: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  const tz = timeZone && isValidTimezone(timeZone) ? timeZone : undefined;

  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz,
    timeZoneName: "short",
  }).format(date);
}

export function getDefaultUnlockParts(timeZone: string): {
  date: string;
  time: string;
} {
  const target = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const tz = isValidTimezone(timeZone) ? timeZone : "UTC";

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(target);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
  };
}

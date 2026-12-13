export interface ShootDetails {
  date: string;
  location: string;
  callTime: string;
}

export interface SceneFields {
  number: string;
  description: string;
  time: string;
}

export interface CastFields {
  actor: string;
  character: string;
  time: string;
}

export interface Scene extends SceneFields {
  id: string;
}

export interface CastMember extends CastFields {
  id: string;
}

export interface CallSheet {
  details: ShootDetails;
  scenes: Scene[];
  cast: CastMember[];
}

export const emptySheet: CallSheet = {
  details: { date: "", location: "", callTime: "" },
  scenes: [],
  cast: [],
};

export const limits = { number: 12, description: 280, name: 100, location: 180, entries: 200 };
export const sceneNumberPattern = "[A-Za-z0-9]+";

const version = 1;
const maxShareLength = 60_000;
const sceneNumberRegex = new RegExp(`^${sceneNumberPattern}$`);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean && clean.length <= maxLength ? clean : null;
}

export function parseScene(value: unknown): SceneFields | null {
  if (!isRecord(value)) return null;
  const number = readText(value.number, limits.number);
  const description = readText(value.description, limits.description);
  if (!number || !sceneNumberRegex.test(number) || !description || !isTime(value.time)) return null;
  return { number, description, time: value.time };
}

export function parseCast(value: unknown): CastFields | null {
  if (!isRecord(value)) return null;
  const actor = readText(value.actor, limits.name);
  const character = readText(value.character, limits.name);
  if (!actor || !character || !isTime(value.time)) return null;
  return { actor, character, time: value.time };
}

export function detailsComplete(details: ShootDetails) {
  return isDate(details.date) && Boolean(readText(details.location, limits.location)) && isTime(details.callTime);
}

function parseEntries<T>(
  value: unknown,
  parse: (item: unknown) => T | null,
): (T & { id: string })[] | null {
  if (!Array.isArray(value) || value.length > limits.entries) return null;

  const entries: (T & { id: string })[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    const fields = parse(item);
    const id = isRecord(item) && readText(item.id, 64);
    if (!fields || !id || ids.has(id)) return null;
    ids.add(id);
    entries.push({ ...fields, id });
  }
  return entries;
}

export function parseCallSheet(value: unknown): CallSheet | null {
  if (!isRecord(value) || !isRecord(value.details)) return null;
  const { date, location, callTime } = value.details;
  if (
    (date !== "" && !isDate(date)) ||
    typeof location !== "string" ||
    location.length > limits.location ||
    (callTime !== "" && !isTime(callTime))
  ) return null;

  const scenes = parseEntries(value.scenes, parseScene);
  const cast = parseEntries(value.cast, parseCast);
  return scenes && cast ? { details: { date, location, callTime }, scenes, cast } : null;
}

export function chronological<T extends { time: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((first, second) => first.time.localeCompare(second.time));
}

export function serializeSheet(sheet: CallSheet): string | null {
  const snapshot = parseCallSheet(sheet);
  if (!snapshot || !detailsComplete(snapshot.details)) return null;
  snapshot.details.location = snapshot.details.location.trim();
  const encoded = encodeURIComponent(JSON.stringify({ version, sheet: snapshot }));
  return encoded.length <= maxShareLength ? encoded : null;
}

export function deserializeSheet(encoded: string): CallSheet | null {
  if (!encoded || encoded.length > maxShareLength) return null;
  try {
    const value: unknown = JSON.parse(decodeURIComponent(encoded));
    if (!isRecord(value) || value.version !== version) return null;
    const sheet = parseCallSheet(value.sheet);
    return sheet && detailsComplete(sheet.details) ? sheet : null;
  } catch {
    return null;
  }
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatShootDate(date: string) {
  return isDate(date) ? dateFormat.format(new Date(`${date}T00:00:00Z`)) : "Date pending";
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

import { z } from "zod";

export const limits = { number: 12, description: 280, name: 100, location: 180, entries: 200 };
export const sceneNumberPattern = "[A-Za-z0-9]+";

const requiredText = (max: number) => z.string().trim().min(1).max(max);
export const dateSchema = z.iso.date().refine((date) => !date.startsWith("0000"));
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const sceneSchema = z.object({
  number: requiredText(limits.number).regex(new RegExp(`^${sceneNumberPattern}$`)),
  description: requiredText(limits.description),
  time: timeSchema,
});

export const castSchema = z.object({
  actor: requiredText(limits.name),
  character: requiredText(limits.name),
  time: timeSchema,
});

export const detailsSchema = z.object({
  date: dateSchema,
  location: requiredText(limits.location),
  callTime: timeSchema,
});

const hasUniqueIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;

export const callSheetSchema = z.object({
  details: z.object({
    date: dateSchema.or(z.literal("")),
    location: z.string().max(limits.location),
    callTime: timeSchema.or(z.literal("")),
  }),
  scenes: z.array(sceneSchema.extend({ id: requiredText(64) })).max(limits.entries).refine(hasUniqueIds),
  cast: z.array(castSchema.extend({ id: requiredText(64) })).max(limits.entries).refine(hasUniqueIds),
});

export type ShootDetails = z.infer<typeof detailsSchema>;
export type SceneFields = z.infer<typeof sceneSchema>;
export type CastFields = z.infer<typeof castSchema>;
export type Scene = SceneFields & { id: string };
export type CastMember = CastFields & { id: string };
export type CallSheet = z.infer<typeof callSheetSchema>;

export const emptySheet: CallSheet = {
  details: { date: "", location: "", callTime: "" },
  scenes: [],
  cast: [],
};

export function sortByTime<T extends { time: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((first, second) => first.time.localeCompare(second.time));
}

const shareVersion = 1;
const maxShareLength = 60_000;

const sharePayloadSchema = z.object({
  version: z.literal(shareVersion),
  sheet: callSheetSchema.extend({ details: detailsSchema }),
});

export function serializeSheet(sheet: CallSheet): string | null {
  const parsed = sharePayloadSchema.safeParse({ version: shareVersion, sheet });
  if (!parsed.success) return null;
  const bytes = new TextEncoder().encode(JSON.stringify(parsed.data));
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join("");

  const encoded = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return encoded.length <= maxShareLength ? encoded : null;
}

export function deserializeSheet(encoded: string): CallSheet | null {
  if (!encoded || encoded.length > maxShareLength) return null;
   try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const data: unknown = JSON.parse(json);

    return sharePayloadSchema.safeParse(data).data?.sheet ?? null;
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

export function formatShootDate(date: string): string {
  return dateSchema.safeParse(date).success ? dateFormat.format(new Date(`${date}T00:00:00Z`)) : "Date pending";
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

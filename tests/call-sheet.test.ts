import { describe, expect, it } from "vitest";
import {
  callSheetSchema, castSchema, dateSchema, deserializeSheet, emptySheet, sceneSchema,
  serializeSheet, timeSchema, type CallSheet,
} from "../lib/call-sheet";

const sheet: CallSheet = {
  details: { date: "2026-12-14", location: "Studio B · Montréal #2", callTime: "06:30" },
  scenes: [
    { id: "scene-2", number: "2A", description: "Après le café & dialogue", time: "14:00" },
    { id: "scene-1", number: "1", description: "Opening", time: "08:00" },
  ],
  cast: [
    { id: "cast-2", actor: "Jordan Lee", character: "Alex", time: "10:30" },
    { id: "cast-1", actor: "Sam Rivera", character: "Eli", time: "07:45" },
    { id: "cast-3", actor: "Ada Brown", character: "Robin", time: "07:45" },
  ],
};

describe("input validation", () => {
  it("checks real calendar dates and 24-hour time values", () => {
    expect(dateSchema.safeParse("2028-02-29").success).toBe(true);
    expect(dateSchema.safeParse("2026-02-29").success).toBe(false);
    expect(dateSchema.safeParse("2026-04-31").success).toBe(false);
    expect(dateSchema.safeParse("2026-4-09").success).toBe(false);
    expect(timeSchema.safeParse("00:00").success).toBe(true);
    expect(timeSchema.safeParse("23:59").success).toBe(true);
    expect(timeSchema.safeParse("24:00").success).toBe(false);
    expect(timeSchema.safeParse("12:60").success).toBe(false);
    expect(timeSchema.safeParse("8:00").success).toBe(false);
  });

  it("accepts alphanumeric scene identifiers and rejects incomplete entries", () => {
    expect(sceneSchema.safeParse({ number: " 3B ", description: " Car arrives ", time: "09:30" }).data)
      .toEqual({ number: "3B", description: "Car arrives", time: "09:30" });
    expect(sceneSchema.safeParse({ number: "3-B", description: "Car arrives", time: "09:30" }).success).toBe(false);
    expect(sceneSchema.safeParse({ number: "3B", description: "   ", time: "09:30" }).success).toBe(false);
    expect(castSchema.safeParse({ actor: "Jordan Lee", character: "", time: "09:30" }).success).toBe(false);
    expect(castSchema.safeParse({ actor: "Jordan Lee", character: "Alex", time: "9 AM" }).success).toBe(false);
  });

  it("restores incomplete drafts and rejects malformed stored entries", () => {
    expect(callSheetSchema.safeParse(emptySheet).data).toEqual(emptySheet);
    expect(callSheetSchema.safeParse({ ...sheet, scenes: [sheet.scenes[0], sheet.scenes[0]] }).success).toBe(false);
    expect(callSheetSchema.safeParse({ ...sheet, cast: "wrong shape" }).success).toBe(false);
  });
});

describe("sharing", () => {
  it("round-trips Unicode and reserved URL characters as a snapshot", () => {
    const url = new URL("https://callsheet.example/share");
    const snapshot = serializeSheet(sheet);
    expect(snapshot).not.toBeNull();
    url.hash = snapshot!;
    expect(deserializeSheet(url.hash.slice(1))).toEqual(sheet);
  });

  it("rejects incomplete, malformed, oversized, and unsupported snapshots", () => {
    expect(serializeSheet(emptySheet)).toBeNull();
    expect(deserializeSheet("%FF")).toBeNull();
    expect(deserializeSheet("x".repeat(60_001))).toBeNull();
    expect(deserializeSheet(encodeURIComponent(JSON.stringify({ version: 2, sheet })))).toBeNull();
    expect(deserializeSheet(encodeURIComponent(JSON.stringify({
      version: 1,
      sheet: { ...sheet, scenes: [{ ...sheet.scenes[0], time: "25:00" }] },
    })))).toBeNull();
  });
});

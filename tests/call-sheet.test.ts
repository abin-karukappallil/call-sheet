import { describe, expect, it } from "vitest";
import {
  chronological, deserializeSheet, emptySheet, isDate, isTime, parseCallSheet, parseCast,
  parseScene, serializeSheet, type CallSheet,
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

describe("chronological order", () => {
  it("sorts scenes by shoot time without modifying the editor order", () => {
    expect(chronological(sheet.scenes).map(({ number }) => number)).toEqual(["1", "2A"]);
    expect(sheet.scenes.map(({ number }) => number)).toEqual(["2A", "1"]);
  });

  it("sorts cast calls and keeps the input order for simultaneous calls", () => {
    expect(chronological(sheet.cast).map(({ actor }) => actor)).toEqual(["Sam Rivera", "Ada Brown", "Jordan Lee"]);
  });
});

describe("input validation", () => {
  it("checks real calendar dates and 24-hour time values", () => {
    expect(isDate("2028-02-29")).toBe(true);
    expect(isDate("2026-02-29")).toBe(false);
    expect(isDate("2026-04-31")).toBe(false);
    expect(isDate("2026-4-09")).toBe(false);
    expect(isTime("00:00")).toBe(true);
    expect(isTime("23:59")).toBe(true);
    expect(isTime("24:00")).toBe(false);
    expect(isTime("12:60")).toBe(false);
    expect(isTime("8:00")).toBe(false);
  });

  it("accepts alphanumeric scene identifiers and rejects incomplete entries", () => {
    expect(parseScene({ number: " 3B ", description: " Car arrives ", time: "09:30" }))
      .toEqual({ number: "3B", description: "Car arrives", time: "09:30" });
    expect(parseScene({ number: "3-B", description: "Car arrives", time: "09:30" })).toBeNull();
    expect(parseScene({ number: "3B", description: "   ", time: "09:30" })).toBeNull();
    expect(parseCast({ actor: "Jordan Lee", character: "", time: "09:30" })).toBeNull();
    expect(parseCast({ actor: "Jordan Lee", character: "Alex", time: "9 AM" })).toBeNull();
  });

  it("restores incomplete drafts and rejects malformed stored entries", () => {
    expect(parseCallSheet(emptySheet)).toEqual(emptySheet);
    expect(parseCallSheet({ ...sheet, scenes: [sheet.scenes[0], sheet.scenes[0]] })).toBeNull();
    expect(parseCallSheet({ ...sheet, cast: "wrong shape" })).toBeNull();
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

import { describe, expect, it } from "vitest";
import { emptySheet, type CallSheet } from "../lib/call-sheet";
import {
  addSheet, createSheetLibrary, deleteSavedSheet, legacyDraftStorageKey, readSheetLibrary,
  sheetLibraryStorageKey, updateSavedSheet, writeSheetLibrary,
} from "../lib/sheet-library";

function memoryStorage(initial: Record<string, string> = {}) {
  const entries = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
}

const previousSheet: CallSheet = {
  details: { date: "2026-12-14", location: "കൊച്ചി · Studio B", callTime: "06:30" },
  scenes: [{ id: "scene-1", number: "1A", description: "Opening scene", time: "07:00" }],
  cast: [{ id: "cast-1", actor: "Sam", character: "Alex", time: "06:30" }],
};

describe("saved sheet library", () => {
  it("migrates an existing draft without removing it before the collection is saved", () => {
    const storage = memoryStorage({ [legacyDraftStorageKey]: JSON.stringify(previousSheet) });
    const library = readSheetLibrary(storage);

    expect(library.sheets).toHaveLength(1);
    expect(library.sheets[0].sheet).toEqual(previousSheet);
    expect(library.activeId).toBe(library.sheets[0].id);
    expect(storage.getItem(legacyDraftStorageKey)).not.toBeNull();

    writeSheetLibrary(storage, library);
    expect(storage.getItem(legacyDraftStorageKey)).toBeNull();
    expect(readSheetLibrary(storage)).toEqual(library);
  });

  it("preserves the original draft when migration cannot be saved", () => {
    const original = JSON.stringify(previousSheet);
    const storage = memoryStorage({ [legacyDraftStorageKey]: original });
    const library = readSheetLibrary(storage);
    storage.setItem = () => { throw new Error("Storage is full"); };

    expect(() => writeSheetLibrary(storage, library)).toThrow("Storage is full");
    expect(storage.getItem(legacyDraftStorageKey)).toBe(original);
    expect(storage.getItem(sheetLibraryStorageKey)).toBeNull();
  });

  it("keeps different days separate after switching and reloading", () => {
    const original = createSheetLibrary(previousSheet);
    const originalId = original.activeId!;
    let library = addSheet(original);
    const nextId = library.activeId!;
    expect(addSheet(library)).toEqual(library);
    const reused = addSheet({ ...library, activeId: originalId });
    expect(reused.activeId).toBe(nextId);
    expect(reused.sheets).toEqual(library.sheets);
    const nextSheet = { ...emptySheet, details: { date: "2026-12-15", location: "", callTime: "" } };
    library = updateSavedSheet(library, nextId, { sheet: nextSheet });
    expect(addSheet({ ...library, activeId: originalId }).activeId).toBe(nextId);
    expect(addSheet({ ...library, activeId: originalId }).sheets).toEqual(library.sheets);

    expect(library.sheets.find(({ id }) => id === originalId)?.sheet).toEqual(previousSheet);
    expect(library.sheets.find(({ id }) => id === nextId)?.sheet).toEqual(nextSheet);
    expect(original.sheets[0].sheet).toEqual(previousSheet);

    const storage = memoryStorage();
    library = { ...library, activeId: originalId };
    writeSheetLibrary(storage, library);
    expect(readSheetLibrary(storage)).toEqual(library);

    // Collections saved by the earlier completion UI still load without losing sheets.
    storage.setItem(sheetLibraryStorageKey, JSON.stringify({
      ...library,
      sheets: library.sheets.map((saved) => ({ ...saved, status: "done" })),
    }));
    expect(readSheetLibrary(storage)).toEqual(library);
  });

  it("reuses sheets without entries until both the date and call time are set", () => {
    for (const details of [
      emptySheet.details,
      { ...emptySheet.details, date: previousSheet.details.date },
      { ...emptySheet.details, location: previousSheet.details.location },
      { ...emptySheet.details, callTime: previousSheet.details.callTime },
    ]) {
      const library = createSheetLibrary({ ...emptySheet, details });
      expect(addSheet(library)).toBe(library);
      expect(addSheet(addSheet(library)).sheets).toHaveLength(1);
      expect(library.sheets[0].sheet.details).toEqual(details);

      const storage = memoryStorage();
      writeSheetLibrary(storage, library);
      const restored = readSheetLibrary(storage);
      expect(addSheet(restored)).toEqual(library);
    }
  });

  it("allows another sheet with a date and call time, scenes, or cast", () => {
    for (const sheet of [
      { ...emptySheet, details: { date: "2026-12-15", location: "", callTime: "00:00" } },
      { ...emptySheet, details: previousSheet.details },
      { ...emptySheet, scenes: previousSheet.scenes },
      { ...emptySheet, cast: previousSheet.cast },
    ]) {
      const library = createSheetLibrary(sheet);
      const next = addSheet(library);
      expect(next.sheets).toHaveLength(2);
      expect(next.activeId).not.toBe(library.activeId);
      expect(next.sheets.find(({ id }) => id === library.activeId)?.sheet).toEqual(sheet);
      expect(addSheet(next)).toBe(next);
    }
  });

  it("opens another sheet when deleting the current one and preserves the selection when deleting another", () => {
    const first = createSheetLibrary(previousSheet);
    const second = addSheet(first);
    const third = addSheet(updateSavedSheet(second, second.activeId!, { sheet: previousSheet }));

    const withoutOther = deleteSavedSheet(third, first.activeId!);
    expect(withoutOther.activeId).toBe(third.activeId);
    expect(withoutOther.sheets).toHaveLength(2);

    const withoutActive = deleteSavedSheet(withoutOther, third.activeId!);
    expect(withoutActive.activeId).toBe(second.activeId);
    expect(withoutActive.sheets).toHaveLength(1);
  });

  it("keeps an empty library after the last deletion and allows a fresh sheet", () => {
    const library = createSheetLibrary(previousSheet);
    const empty = deleteSavedSheet(library, library.activeId!);
    const storage = memoryStorage({ [legacyDraftStorageKey]: JSON.stringify(previousSheet) });
    writeSheetLibrary(storage, empty);

    expect(readSheetLibrary(storage)).toEqual({ version: 1, activeId: null, sheets: [] });
    const fresh = addSheet(readSheetLibrary(storage));
    expect(fresh.sheets).toHaveLength(1);
    expect(fresh.sheets[0].sheet).toEqual(emptySheet);
    expect(fresh.activeId).not.toBe(library.activeId);
  });

  it("rejects corrupt collections without silently falling back to a stale draft", () => {
    const library = createSheetLibrary();
    for (const stored of [
      "{broken",
      JSON.stringify({ ...library, version: 2 }),
      JSON.stringify({ ...library, activeId: "missing" }),
      JSON.stringify({ ...library, sheets: [library.sheets[0], library.sheets[0]] }),
    ]) {
      const storage = memoryStorage({
        [sheetLibraryStorageKey]: stored,
        [legacyDraftStorageKey]: JSON.stringify(previousSheet),
      });
      expect(() => readSheetLibrary(storage)).toThrow();
      expect(storage.getItem(sheetLibraryStorageKey)).toBe(stored);
    }
  });
});

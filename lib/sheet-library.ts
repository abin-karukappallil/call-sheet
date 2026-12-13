import { z } from "zod";
import { callSheetSchema, dateSchema, emptySheet, timeSchema, type CallSheet } from "./call-sheet";

export const sheetLibraryStorageKey = "call-sheet:library:v1";
export const legacyDraftStorageKey = "call-sheet:draft:v1";

const savedSheetSchema = z.object({
  id: z.string().min(1).max(64),
  sheet: callSheetSchema,
  updatedAt: z.iso.datetime(),
});

const sheetLibrarySchema = z.object({
  version: z.literal(1),
  activeId: z.string().nullable(),
  sheets: z.array(savedSheetSchema),
}).refine(({ activeId, sheets }) =>
  new Set(sheets.map(({ id }) => id)).size === sheets.length &&
  (sheets.length === 0 ? activeId === null : sheets.some(({ id }) => id === activeId)),
);

export type SavedSheet = z.infer<typeof savedSheetSchema>;
export type SheetLibrary = z.infer<typeof sheetLibrarySchema>;
type LibraryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function createSavedSheet(sheet: CallSheet = emptySheet): SavedSheet {
  return {
    id: crypto.randomUUID(),
    sheet: structuredClone(sheet),
    updatedAt: new Date().toISOString(),
  };
}

export function createSheetLibrary(sheet: CallSheet = emptySheet): SheetLibrary {
  const saved = createSavedSheet(sheet);
  return { version: 1, activeId: saved.id, sheets: [saved] };
}

export function readSheetLibrary(storage: LibraryStorage): SheetLibrary {
  const stored = storage.getItem(sheetLibraryStorageKey);
  if (stored !== null) return sheetLibrarySchema.parse(JSON.parse(stored));

  const legacy = storage.getItem(legacyDraftStorageKey);
  return createSheetLibrary(legacy === null ? emptySheet : callSheetSchema.parse(JSON.parse(legacy)));
}

export function writeSheetLibrary(storage: LibraryStorage, library: SheetLibrary) {
  storage.setItem(sheetLibraryStorageKey, JSON.stringify(library));
  // Keep the original draft until the collection has been saved successfully.
  storage.removeItem(legacyDraftStorageKey);
}

export function canStartAnotherSheet(sheet: CallSheet): boolean {
  return (dateSchema.safeParse(sheet.details.date).success && timeSchema.safeParse(sheet.details.callTime).success) ||
    sheet.scenes.length > 0 || sheet.cast.length > 0;
}

export function addSheet(library: SheetLibrary): SheetLibrary {
  const isEmpty = ({ sheet }: SavedSheet) => !canStartAnotherSheet(sheet);
  const active = library.sheets.find(({ id }) => id === library.activeId);
  const existing = active && isEmpty(active) ? active : library.sheets.find(isEmpty);
  if (existing) {
    return existing.id === library.activeId ? library : { ...library, activeId: existing.id };
  }

  const saved = createSavedSheet();
  return { ...library, activeId: saved.id, sheets: [saved, ...library.sheets] };
}

export function updateSavedSheet(
  library: SheetLibrary,
  id: string,
  changes: Pick<SavedSheet, "sheet">,
): SheetLibrary {
  return {
    ...library,
    sheets: library.sheets.map((saved) => saved.id === id
      ? { ...saved, ...changes, updatedAt: new Date().toISOString() }
      : saved),
  };
}

export function deleteSavedSheet(library: SheetLibrary, id: string): SheetLibrary {
  const sheets = library.sheets.filter((saved) => saved.id !== id);
  return {
    ...library,
    sheets,
    activeId: library.activeId === id ? sheets[0]?.id ?? null : library.activeId,
  };
}

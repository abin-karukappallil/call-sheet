import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { formatShootDate } from "@/lib/call-sheet";
import { canStartAnotherSheet, type SavedSheet, type SheetLibrary as SheetLibraryData } from "@/lib/sheet-library";
import { Button } from "./ui/button";

export function savedSheetLabel(saved: SavedSheet) {
  const { date, location } = saved.sheet.details;
  return `${date ? formatShootDate(date) : "Undated sheet"} · ${location || "Location pending"}`;
}

export function SheetLibrary({
  library,
  onCreate,
  onSelect,
  onDelete,
}: {
  library: SheetLibraryData | null;
  onCreate: () => void;
  onSelect: (id: string) => void;
  onDelete: (saved: SavedSheet) => void;
}) {
  const active = library?.sheets.find(({ id }) => id === library.activeId);

  return (
    <section className="sheet-library print:hidden" aria-labelledby="library-title" aria-busy={!library}>
      <div className="library-heading">
        <div className="flex items-center gap-2.5">
          <span className="section-icon"><CalendarDays size={18} aria-hidden="true" /></span>
          <div>
            <h2 id="library-title">Your call sheets</h2>
            <p>Saved automatically on this device.</p>
          </div>
        </div>
        <Button type="button" disabled={!library || Boolean(active && !canStartAnotherSheet(active.sheet))} onClick={onCreate}>
          <Plus size={17} /> New call sheet
        </Button>
      </div>

      {active && library && (
        <div className="library-controls">
          <label className="field-label library-select">
            Open a saved sheet ({library.sheets.length})
            <select value={active.id} onChange={(event) => onSelect(event.target.value)}>
              {library.sheets.map((saved) => (
                <option key={saved.id} value={saved.id}>
                  {savedSheetLabel(saved)}
                </option>
              ))}
            </select>
          </label>
          <div className="library-sheet-actions">
            <Button type="button" variant="destructive-ghost" onClick={() => onDelete(active)}>
              <Trash2 size={16} /> Delete sheet
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

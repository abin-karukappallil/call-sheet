"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, CalendarDays, Check, Clapperboard, Eye, HardDrive, Link2, Printer, UsersRound, X,
} from "lucide-react";
import {
  castSchema, dateSchema, detailsSchema, emptySheet, limits, sceneSchema, serializeSheet,
  type CallSheet, type SceneFields, type ShootDetails,
} from "@/lib/call-sheet";
import {
  addSheet, createSheetLibrary, deleteSavedSheet, readSheetLibrary, updateSavedSheet, writeSheetLibrary,
  type SavedSheet, type SheetLibrary as SheetLibraryData,
} from "@/lib/sheet-library";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditorSection } from "./editor-section";
import { EntryEditor } from "./entry-editor";
import { castFields, sceneFields } from "./entry-fields";
import { SceneHelper } from "./scene-helper";
import { SheetPreview } from "./sheet-preview";
import { SiteHeader } from "./site-header";
import { savedSheetLabel, SheetLibrary } from "./sheet-library";

const savedMessage = "Saved on this device";

export function SheetWorkspace() {
  const [workspace, setWorkspace] = useState<{ library: SheetLibraryData; storageMessage: string } | null>(null);
  const [sheetToDelete, setSheetToDelete] = useState<SavedSheet | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareError, setShareError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const detailsForm = useRef<HTMLFormElement>(null);
  const shareDialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let library: SheetLibraryData;
    let storageMessage = savedMessage;
    try {
      library = readSheetLibrary(localStorage);
      try {
        writeSheetLibrary(localStorage, library);
      } catch {
        storageMessage = "Changes aren’t saved on this device";
      }
    } catch {
      library = createSheetLibrary();
      storageMessage = "Saved sheets could not be read";
    }
    // Read from the browser only after the initial HTML has hydrated.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWorkspace({ library, storageMessage });
  }, []);

  const library = workspace?.library ?? null;
  const active = library?.sheets.find(({ id }) => id === library.activeId);
  const sheet = active?.sheet ?? emptySheet;
  const { details } = sheet;
  const storageProblem = workspace && workspace.storageMessage !== savedMessage;

  function persistLibrary(next: SheetLibraryData, requireSaved = false) {
    let storageMessage = savedMessage;
    try {
      writeSheetLibrary(localStorage, next);
    } catch {
      storageMessage = "Changes aren’t saved on this device";
      if (requireSaved) {
        setWorkspace((current) => current ? { ...current, storageMessage: "Sheet could not be deleted. Try again." } : current);
        return false;
      }
    }
    setWorkspace({ library: next, storageMessage });
    setShareError("");
    return true;
  }

  function save(next: CallSheet) {
    if (!library || !active) return;
    persistLibrary(updateSavedSheet(library, active.id, { sheet: next }));
  }

  function createSheet() {
    if (!library) return;
    const next = addSheet(library);
    if (next !== library) persistLibrary(next);
  }

  function selectSheet(id: string) {
    if (!library || !library.sheets.some((saved) => saved.id === id)) return;
    persistLibrary({ ...library, activeId: id });
  }

  function requestDelete(saved: SavedSheet) {
    setSheetToDelete(saved);
    deleteDialog.current?.showModal();
  }

  function confirmDelete() {
    if (!library || !sheetToDelete) return;
    if (persistLibrary(deleteSavedSheet(library, sheetToDelete.id), true)) {
      deleteDialog.current?.close();
      setSheetToDelete(null);
    }
  }

  function changeDetails(key: keyof ShootDetails, value: string) {
    save({ ...sheet, details: { ...details, [key]: value } });
  }

  function addReviewedScenes(scenes: SceneFields[]) {
    if (sheet.scenes.length + scenes.length > limits.entries) return false;
    save({ ...sheet, scenes: [...sheet.scenes, ...scenes.map((scene) => ({ ...scene, id: crypto.randomUUID() }))] });
    return true;
  }

  function openShare() {
    if (!detailsForm.current?.reportValidity()) return;
    if (!detailsSchema.safeParse(details).success) {
      setShareError("Enter the shoot date, location, and general call time to share.");
      return;
    }

    const encoded = serializeSheet(sheet);
    if (!encoded) {
      setShareError("This sheet is too long for a share link. Use Print to save it as a PDF.");
      return;
    }

    const url = new URL("/share", window.location.origin);
    url.hash = encoded;
    setShareUrl(url.href);
    setCopyStatus("");
    shareDialog.current?.showModal();
  }

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus("Link copied.");
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setCopyStatus("Link selected. Use your device’s copy command.");
    }
  }

  return (
    <>
      <SiteHeader>
        <div className="header-actions">
          <span className={`storage-status${storageProblem ? " storage-problem" : ""}`} role="status">
            <HardDrive size={15} aria-hidden="true" />
            {workspace?.storageMessage ?? "Opening saved sheets…"}
          </span>
          <Button variant="outline" type="button" disabled={!active} onClick={() => window.print()}>
            <Printer size={16} /> Print
          </Button>
          <Button type="button" aria-haspopup="dialog" disabled={!active} onClick={openShare}>
            <Link2 size={17} /> Share link
          </Button>
        </div>
      </SiteHeader>

      <main className="page-width workspace" id="main-content">
        <div className="workspace-intro print:hidden">
          <div>
            <h1>Call sheet editor</h1>
            <p>Plan your shoot and give your crew a schedule they can take to set.</p>
          </div>
          {active && <Button asChild variant="outline" className="lg:hidden">
            <a href="#preview"><Eye size={16} /> Preview <ArrowDown size={14} /></a>
          </Button>}
        </div>

        <SheetLibrary
          library={library}
          onCreate={createSheet}
          onSelect={selectSheet}
          onDelete={requestDelete}
        />

        {!workspace ? (
          <p className="text-sm text-muted" role="status">Opening saved sheets…</p>
        ) : !active ? (
          <div className="library-empty print:hidden">
            <CalendarDays size={28} aria-hidden="true" />
            <h2>No call sheets yet</h2>
            <p>Create a call sheet to start planning your next shoot.</p>
            <Button type="button" onClick={createSheet}>Create your first sheet</Button>
          </div>
        ) : <div className="workspace-grid">
          <div className="editor-column print:hidden">
            {shareError && <p className="error-text" role="alert">{shareError}</p>}
            <fieldset key={active.id} className="workspace-editor">
              <EditorSection id="details" title="Shoot details" icon={<CalendarDays size={17} />}>
                <form ref={detailsForm} aria-label="Shoot details" onSubmit={(event) => event.preventDefault()} className="details-fields">
                  <label className="field-label">
                    Shoot date
                    <Input type="date" value={details.date} required min="0001-01-01" max="9999-12-31"
                      onChange={(event) => changeDetails("date", dateSchema.safeParse(event.target.value).success ? event.target.value : "")} />
                  </label>
                  <label className="field-label">
                    General call time
                    <Input type="time" value={details.callTime} required
                      onChange={(event) => changeDetails("callTime", event.target.value)} />
                  </label>
                  <label className="field-label location-field">
                    Shooting location
                    <Input value={details.location} placeholder="e.g. Stage 4, Eastside Studios" required maxLength={limits.location}
                      onChange={(event) => changeDetails("location", event.target.value)} />
                  </label>
                </form>
              </EditorSection>

              <EntryEditor
                id="scenes"
                title="Scenes"
                icon={<Clapperboard size={17} />}
                singular="scene"
                entries={sheet.scenes}
                initialValues={{ number: "", description: "", time: "" }}
                fields={sceneFields}
                schema={sceneSchema}
                summarize={(scene) => ({ title: `Scene ${scene.number}`, subtitle: scene.description })}
                onChange={(scenes) => save({ ...sheet, scenes })}
              >
                <SceneHelper
                  onImport={addReviewedScenes}
                  recentScenes={sheet.scenes.slice(-2).map(({ number, description }) => ({ number, description }))}
                />
              </EntryEditor>

              <EntryEditor
                id="cast"
                title="Cast"
                icon={<UsersRound size={17} />}
                singular="cast member"
                entries={sheet.cast}
                initialValues={{ actor: "", character: "", time: "" }}
                fields={castFields}
                schema={castSchema}
                summarize={(member) => ({ title: member.actor, subtitle: member.character })}
                onChange={(cast) => save({ ...sheet, cast })}
              />
            </fieldset>
          </div>

          <div className="preview-column" id="preview">
            <div className="preview-header print:hidden">
              <span><Eye size={17} aria-hidden="true" /> Live preview</span>
            </div>
            <SheetPreview sheet={sheet} />
          </div>
        </div>}
      </main>

      <dialog className="share-dialog print:hidden" ref={deleteDialog} aria-labelledby="delete-title"
        aria-describedby="delete-description" onClose={() => setSheetToDelete(null)}>
        <h2 id="delete-title">Delete this call sheet?</h2>
        <p id="delete-description">
          {sheetToDelete ? savedSheetLabel(sheetToDelete) : "This sheet"} will be removed from this device.
          This cannot be undone. Existing share links will still work.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <form method="dialog">
            <Button type="submit" variant="outline">Cancel</Button>
          </form>
          <Button type="button" onClick={confirmDelete}>Delete sheet</Button>
        </div>
        {workspace?.storageMessage === "Sheet could not be deleted. Try again." && (
          <p className="error-text mt-3" role="alert">{workspace.storageMessage}</p>
        )}
      </dialog>

      <dialog className="share-dialog print:hidden" ref={shareDialog} aria-labelledby="share-title">
        <div className="dialog-heading">
          <div className="section-icon"><Link2 size={19} aria-hidden="true" /></div>
          <form method="dialog" className="ml-auto">
            <Button type="submit" variant="ghost" size="icon" aria-label="Close share dialog"><X size={19} /></Button>
          </form>
        </div>
        <h2 id="share-title">Share call sheet</h2>
        <p>Anyone with the link can view this snapshot. Future edits stay in your draft.</p>
        <label className="field-label">
          Shareable link
          <Input ref={linkInput} readOnly value={shareUrl} onFocus={(event) => event.target.select()} />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={copyShare}>
            {copyStatus === "Link copied." ? <Check size={17} /> : <Link2 size={17} />} Copy link
          </Button>
          <span className="text-sm text-muted" role="status">{copyStatus}</span>
        </div>
      </dialog>
    </>
  );
}

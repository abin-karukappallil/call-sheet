"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, CalendarDays, Check, Clapperboard, Eye, HardDrive, Link2, Printer, UsersRound, X,
} from "lucide-react";
import {
  callSheetSchema, castSchema, dateSchema, detailsSchema, emptySheet, limits, sceneSchema, serializeSheet,
  type CallSheet, type SceneFields, type ShootDetails,
} from "@/lib/call-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditorSection } from "./editor-section";
import { EntryEditor } from "./entry-editor";
import { castFields, sceneFields } from "./entry-fields";
import { SceneHelper } from "./scene-helper";
import { SheetPreview } from "./sheet-preview";
import { SiteHeader } from "./site-header";

const storageKey = "call-sheet:draft:v1";
const savedMessage = "Saved on this device";

export function SheetWorkspace() {
  const [draft, setDraft] = useState<{ sheet: CallSheet; storageMessage: string } | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareError, setShareError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const detailsForm = useRef<HTMLFormElement>(null);
  const shareDialog = useRef<HTMLDialogElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let sheet = emptySheet;
    let storageMessage = savedMessage;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored !== null) {
        const restored = callSheetSchema.safeParse(JSON.parse(stored));
        if (restored.success) sheet = restored.data;
        else storageMessage = "Saved draft could not be read";
      }
    } catch {
      storageMessage = "Saved draft could not be read";
    }
    // Read from the browser only after the initial HTML has hydrated.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft({ sheet, storageMessage });
  }, []);

  const sheet = draft?.sheet ?? emptySheet;
  const { details } = sheet;
  const storageProblem = draft && draft.storageMessage !== savedMessage;

  function save(next: CallSheet) {
    let storageMessage = savedMessage;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      storageMessage = "Changes aren’t saved on this device";
    }
    setDraft({ sheet: next, storageMessage });
    setShareError("");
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
            {draft?.storageMessage ?? "Restoring draft…"}
          </span>
          <Button variant="outline" type="button" disabled={!draft} onClick={() => window.print()}>
            <Printer size={16} /> Print
          </Button>
          <Button type="button" aria-haspopup="dialog" disabled={!draft} onClick={openShare}>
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
          <Button asChild variant="outline" className="lg:hidden">
            <a href="#preview"><Eye size={16} /> Preview <ArrowDown size={14} /></a>
          </Button>
        </div>

        <div className="workspace-grid">
          <div className="editor-column print:hidden" aria-busy={!draft}>
            {shareError && <p className="error-text" role="alert">{shareError}</p>}
            <fieldset disabled={!draft} className="workspace-editor">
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
        </div>
      </main>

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

import { useState, type FormEvent } from "react";
import { ChevronDown, LoaderCircle, Sparkles, Trash2 } from "lucide-react";
import { isRecord, parseScene, type SceneFields } from "@/lib/call-sheet";
import { maxSceneText, parseReviewScenes } from "@/lib/scene-extraction";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EntryFields, sceneFields } from "./entry-fields";

interface ReviewScene extends SceneFields {
  id: string;
}

export function SceneHelper({ onImport }: { onImport: (scenes: SceneFields[]) => boolean }) {
  const [text, setText] = useState("");
  const [review, setReview] = useState<ReviewScene[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function extract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading || review?.length) return;
    if (!text.trim()) {
      setError("Paste a scene list to begin.");
      return;
    }

    setIsLoading(true);
    setError("");
    setNotice("");
    setReview(null);
    try {
      const response = await fetch("/api/scenes/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(25_000),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(isRecord(result) && typeof result.error === "string"
          ? result.error
          : "AI import is unavailable. You can still add scenes manually.");
        return;
      }

      const scenes = parseReviewScenes(result);
      if (!scenes) {
        setError("The scene list couldn’t be verified. Try again or add scenes manually.");
        return;
      }
      setReview(scenes.map((scene) => ({ ...scene, id: crypto.randomUUID() })));
    } catch {
      setError("AI import couldn’t finish. Try again or add scenes manually.");
    } finally {
      setIsLoading(false);
    }
  }

  function importScenes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review?.length) return;
    const scenes = review.map(parseScene);
    if (scenes.some((scene) => scene === null)) {
      setError("Complete all scene fields before importing.");
      return;
    }
    if (!onImport(scenes.filter((scene) => scene !== null))) {
      setError("Remove some scenes from the review or the sheet to make room.");
      return;
    }
    setNotice(`Added ${scenes.length} ${scenes.length === 1 ? "scene" : "scenes"}.`);
    setError("");
    setReview(null);
    setText("");
  }

  return (
    <details className="scene-helper">
      <summary>
        <span className="helper-icon"><Sparkles size={17} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <strong>Import scenes with AI</strong>
          <span>Turn a pasted scene list into editable entries.</span>
        </span>
        <ChevronDown className="helper-chevron" size={17} aria-hidden="true" />
      </summary>

      <div className="helper-body">
        <form onSubmit={extract} className="grid gap-3" aria-busy={isLoading}>
          <label className="field-label">
            Scene list
            <Textarea
              required
              className="min-h-28"
              placeholder={"Scene 1 - Hero enters the office at 8 AM\nScene 2A - Restaurant conversation at 10:30 AM"}
              maxLength={maxSceneText}
              value={text}
              disabled={isLoading || Boolean(review?.length)}
              onChange={(event) => {
                setText(event.target.value);
                setReview(null);
                setError("");
                setNotice("");
              }}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">The pasted text is sent to OpenAI.</p>
            <Button variant="outline" type="submit" disabled={isLoading || Boolean(review?.length)}>
              {isLoading ? <LoaderCircle size={16} className="motion-safe:animate-spin" /> : <Sparkles size={16} />}
              Extract scenes
            </Button>
          </div>
        </form>

        {review?.length === 0 && <p className="text-sm text-muted" role="status">No scenes found. Try notes with a scene number, description, and shooting time.</p>}
        {review && review.length > 0 && (
          <form onSubmit={importScenes} className="grid gap-3">
            <div>
              <h3 className="text-sm font-bold">Review extracted scenes</h3>
              <p className="text-sm text-muted">Check the details and fill any blanks before adding them.</p>
            </div>
            {review.map((scene, index) => (
              <fieldset className="review-row" key={scene.id}>
                <legend>Scene entry {index + 1}</legend>
                <div className="entry-fields scene-fields">
                  <EntryFields
                    fields={sceneFields}
                    values={scene}
                    onChange={(key, value) => {
                      setReview(review.map((item) => item.id === scene.id ? { ...item, [key]: value } : item));
                      setError("");
                    }}
                  />
                </div>
                <Button variant="destructive-ghost" type="button" onClick={() => {
                  setReview(review.length === 1 ? null : review.filter(({ id }) => id !== scene.id));
                  setError("");
                }}><Trash2 size={15} /> Remove entry {index + 1}</Button>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Add reviewed scenes</Button>
              <Button variant="ghost" type="button" onClick={() => {
                setReview(null);
                setError("");
              }}>Discard review</Button>
            </div>
          </form>
        )}
        <p className="sr-only" role="status">{isLoading ? "Extracting scenes…" : ""}</p>
        {error && <p className="error-text" role="alert">{error}</p>}
        {notice && <p className="text-sm text-forest" role="status">{notice}</p>}
      </div>
    </details>
  );
}

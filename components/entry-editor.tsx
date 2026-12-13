import { useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import { formatTime, limits, sortByTime } from "@/lib/call-sheet";
import { Button } from "@/components/ui/button";
import { EditorSection } from "./editor-section";
import { EntryFields } from "./entry-fields";

interface EntryEditorProps<T extends { time: string }> {
  id: string;
  title: string;
  icon: ReactNode;
  singular: string;
  entries: (T & { id: string })[];
  initialValues: T;
  fields: ComponentProps<typeof EntryFields<T>>["fields"];
  schema: z.ZodType<T>;
  summarize: (entry: T) => { title: string; subtitle?: string };
  onChange: (entries: (T & { id: string })[]) => void;
  children?: ReactNode;
}

export function EntryEditor<T extends { time: string }>({
  id,
  title,
  icon,
  singular,
  entries,
  initialValues,
  fields,
  schema,
  summarize,
  onChange,
  children,
}: EntryEditorProps<T>) {
  const [draft, setDraft] = useState(initialValues);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const sortedEntries = sortByTime(entries);

  function resetForm() {
    setDraft(initialValues);
    setEditingId(null);
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = schema.safeParse(draft);
    if (!parsed.success) {
      setError(`Enter valid values for all ${singular} fields.`);
      return;
    }
    const valid = parsed.data;

    if (editingId) {
      onChange(entries.map((entry) => entry.id === editingId ? { ...valid, id: editingId } : entry));
    } else {
      if (entries.length >= limits.entries) {
        setError(`This sheet is limited to ${limits.entries} entries per section.`);
        return;
      }
      onChange([...entries, { ...valid, id: crypto.randomUUID() }]);
    }
    resetForm();
    formRef.current?.querySelector("input")?.focus();
  }

  return (
    <EditorSection id={id} title={title} icon={icon} count={entries.length}>
      <form ref={formRef} onSubmit={submit} aria-label={`Edit ${title.toLowerCase()}`} className="grid gap-3">
        <div className={`entry-fields ${id === "scenes" ? "scene-fields" : ""}`}>
          <EntryFields
            fields={fields}
            values={draft}
            onChange={(key, value) => {
              setDraft({ ...draft, [key]: value });
              setError("");
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" type="submit">
            {editingId ? <Check size={16} /> : <Plus size={16} />}
            {editingId ? "Save changes" : `Add ${singular}`}
          </Button>
          {editingId && <Button variant="ghost" type="button" onClick={resetForm}>Cancel edit</Button>}
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
      </form>

      {entries.length > 0 && (
        <ul className="entry-list" aria-label={title}>
          {sortedEntries.map((entry) => {
            const summary = summarize(entry);
            return (
              <li key={entry.id}>
                <div className="entry-summary">
                  <strong>{summary.title}</strong>
                  {summary.subtitle && <span>{summary.subtitle}</span>}
                </div>
                <time dateTime={entry.time}>{formatTime(entry.time)}</time>
                <div className="flex">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${summary.title}`}
                    onClick={() => {
                      setDraft(entry);
                      setEditingId(entry.id);
                      setError("");
                      formRef.current?.querySelector("input")?.focus();
                    }}
                  ><Pencil size={15} /></Button>
                  <Button
                    type="button"
                    variant="destructive-ghost"
                    size="icon"
                    aria-label={`Remove ${summary.title}`}
                    onClick={() => {
                      onChange(entries.filter(({ id: entryId }) => entryId !== entry.id));
                      if (editingId === entry.id) resetForm();
                    }}
                  ><Trash2 size={16} /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {children}
    </EditorSection>
  );
}

import { limits, sceneNumberPattern, type CastFields, type SceneFields } from "@/lib/call-sheet";
import { Input } from "@/components/ui/input";

interface EntryField<T> {
  key: keyof T & string;
  label: string;
  type?: "time";
  maxLength?: number;
  pattern?: string;
  placeholder?: string;
}

export const sceneFields: readonly EntryField<SceneFields>[] = [
  { key: "number", label: "Scene no.", placeholder: "e.g. 2A", maxLength: limits.number, pattern: sceneNumberPattern },
  { key: "description", label: "Description", placeholder: "e.g. Restaurant conversation", maxLength: limits.description },
  { key: "time", label: "Shoot time", type: "time" },
];

export const castFields: readonly EntryField<CastFields>[] = [
  { key: "actor", label: "Actor name", placeholder: "e.g. Jordan Lee", maxLength: limits.name },
  { key: "character", label: "Character name", placeholder: "e.g. Alex", maxLength: limits.name },
  { key: "time", label: "Call time", type: "time" },
];

export function EntryFields<T>({
  fields,
  values,
  onChange,
}: {
  fields: readonly EntryField<T>[];
  values: T;
  onChange: (key: keyof T & string, value: string) => void;
}) {
  return fields.map((field) => (
    <label key={field.key} className="field-label">
      {field.label}
      <Input
        required
        type={field.type ?? "text"}
        value={String(values[field.key])}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        pattern={field.pattern}
        title={field.pattern ? "Use letters and numbers, for example 2A." : undefined}
        onChange={(event) => onChange(field.key, event.target.value)}
      />
    </label>
  ));
}

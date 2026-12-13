import { isRecord, isTime, limits, sceneNumberPattern, type SceneFields } from "./call-sheet";

export const maxSceneText = 6_000;
export const maxExtractedScenes = 40;
const sceneNumberRegex = new RegExp(`^${sceneNumberPattern}$`);
const nullableString = { type: ["string", "null"] };

export const extractionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["scenes"],
  properties: {
    scenes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "number", "description", "sourceTime"],
        properties: {
          source: { type: "string" },
          number: nullableString,
          description: nullableString,
          sourceTime: nullableString,
        },
      },
    },
  },
};

function parseSourceTime(value: string): string {
  if (isTime(value)) return value;
  const match = /^(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?$/i.exec(value);
  if (!match) return "";
  const [, hours, minutes = "00", period] = match;
  const hour = Number(hours) % 12 + (period.toLowerCase() === "p" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${minutes}`;
}

function containsToken(source: string, value: string, tokenCharacter: RegExp) {
  let offset = source.indexOf(value);
  while (offset !== -1) {
    const before = source[offset - 1] ?? "";
    const after = source[offset + value.length] ?? "";
    if (!tokenCharacter.test(before) && !tokenCharacter.test(after)) return true;
    offset = source.indexOf(value, offset + 1);
  }
  return false;
}

export function validateExtraction(value: unknown, input: string): SceneFields[] | null {
  if (!isRecord(value) || !Array.isArray(value.scenes) || value.scenes.length > maxExtractedScenes) {
    return null;
  }

  const scenes: SceneFields[] = [];
  for (const entry of value.scenes) {
    if (!isRecord(entry)) return null;
    const { source, number, description, sourceTime } = entry;
    if (typeof source !== "string" || !source.trim() || !input.includes(source)) return null;

    if (number !== null && (
      typeof number !== "string" || number.length > limits.number ||
      !sceneNumberRegex.test(number) || !containsToken(source, number, /[A-Za-z0-9]/)
    )) return null;

    if (description !== null && (
      typeof description !== "string" || !description.trim() ||
      description.length > limits.description || !source.includes(description)
    )) return null;

    if (sourceTime !== null && (
      typeof sourceTime !== "string" || !sourceTime || !containsToken(source, sourceTime, /[A-Za-z0-9:]/)
    )) return null;

    const time = sourceTime === null ? "" : parseSourceTime(sourceTime);
    if (number || description || time) {
      scenes.push({ number: number ?? "", description: description?.trim() ?? "", time });
    }
  }
  return scenes;
}

export function parseReviewScenes(value: unknown): SceneFields[] | null {
  if (!isRecord(value) || !Array.isArray(value.scenes) || value.scenes.length > maxExtractedScenes) {
    return null;
  }

  const scenes: SceneFields[] = [];
  for (const item of value.scenes) {
    if (!isRecord(item)) return null;
    const { number, description, time } = item;
    if (typeof number !== "string" || typeof description !== "string" || typeof time !== "string") {
      return null;
    }
    if (
      (number && (number.length > limits.number || !sceneNumberRegex.test(number))) ||
      description.length > limits.description ||
      (time && !isTime(time))
    ) return null;
    scenes.push({ number, description, time });
  }
  return scenes;
}

import { z } from "zod";
import { limits, sceneNumberPattern, type SceneFields } from "./call-sheet";

export const maxSceneText = 6_000;
export const maxExtractedScenes = 40;

export interface SceneExtractionResult {
  scenes: SceneFields[];
}

export interface SceneNumberContext {
  number: string;
  description: string;
}

export interface SceneExtractionError {
  error: string;
}

export type SceneExtractionResponse = SceneExtractionResult | SceneExtractionError;

const reviewSceneSchema = z.strictObject({
  number: z.string().max(limits.number).regex(new RegExp(`^${sceneNumberPattern}$`)).or(z.literal("")),
  description: z.string().trim().max(limits.description),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
});

const extractionResultSchema = z.strictObject({
  scenes: z.array(reviewSceneSchema).max(maxExtractedScenes),
});

export function parseReviewScenes(value: unknown): SceneFields[] | null {
  return extractionResultSchema.safeParse(value).data?.scenes ?? null;
}

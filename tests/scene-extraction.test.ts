import { describe, expect, it } from "vitest";
import { maxExtractedScenes, parseReviewScenes } from "../lib/scene-extraction";

const scenes = [
  { number: "01", description: "Hero enters the office", time: "08:00" },
  { number: "2A", description: "Restaurant conversation", time: "10:30" },
  { number: "5", description: "Outdoor action sequence", time: "14:00" },
];

describe("AI scene extraction", () => {
  it("reads the prompt's JSON format and preserves scene order and identifiers", () => {
    expect(parseReviewScenes({ scenes })).toEqual(scenes);
    expect(parseReviewScenes({ scenes: [] })).toEqual([]);
  });

  it("keeps missing details blank for review", () => {
    const partialScenes = [
      { number: "3B", description: "", time: "" },
      { number: "", description: "Train arrives", time: "07:00" },
    ];
    expect(parseReviewScenes({ scenes: partialScenes })).toEqual(partialScenes);
  });

  it("rejects malformed or oversized responses", () => {
    expect(parseReviewScenes(null)).toBeNull();
    expect(parseReviewScenes({ scenes: "wrong shape" })).toBeNull();
    expect(parseReviewScenes({ scenes: [42] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ number: "1", description: "Opening" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], time: null }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], sourceTime: "8 AM" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: Array(maxExtractedScenes + 1).fill(scenes[0]) })).toBeNull();
  });

  it("checks identifiers, field lengths, and normalized times before showing review rows", () => {
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], time: "26:30" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], time: "8 AM" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], number: "2-A" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ ...scenes[0], description: "x".repeat(281) }] })).toBeNull();
  });
});

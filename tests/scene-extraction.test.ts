import { describe, expect, it } from "vitest";
import { parseReviewScenes, validateExtraction } from "../lib/scene-extraction";

const first = {
  source: "Scene 1: Hero enters the office at 8 AM",
  number: "1",
  description: "Hero enters the office",
  sourceTime: "8 AM",
};
const second = {
  source: "Scene 2A - Restaurant conversation at 10:30 AM",
  number: "2A",
  description: "Restaurant conversation",
  sourceTime: "10:30 AM",
};
const third = {
  source: "Scene 5 - Outdoor action sequence at 2 PM",
  number: "5",
  description: "Outdoor action sequence",
  sourceTime: "2 PM",
};

describe("AI scene extraction", () => {
  it("verifies quotes and normalizes explicitly stated times", () => {
    const scenes = [first, second, third];
    expect(validateExtraction({ scenes }, scenes.map(({ source }) => source).join("\n"))).toEqual([
      { number: "1", description: first.description, time: "08:00" },
      { number: "2A", description: second.description, time: "10:30" },
      { number: "5", description: third.description, time: "14:00" },
    ]);
  });

  it("leaves missing and ambiguous information blank for review", () => {
    const source = "Scene 3B - Train arrives at 7";
    const scenes = [{ source, number: "3B", description: null, sourceTime: "7" }];
    expect(validateExtraction({ scenes }, source)).toEqual([{ number: "3B", description: "", time: "" }]);
  });

  it("rejects invented details, incomplete objects, and malformed responses", () => {
    expect(validateExtraction({ scenes: [{ ...first, number: "12" }] }, first.source)).toBeNull();
    expect(validateExtraction({ scenes: [{ ...first, description: "Hero leaves the office" }] }, first.source)).toBeNull();
    expect(validateExtraction({ scenes: [{ ...first, sourceTime: "10 AM" }] }, first.source)).toBeNull();
    expect(validateExtraction({ scenes: [{ ...second, sourceTime: "30 AM" }] }, second.source)).toBeNull();
    expect(validateExtraction({ scenes: [{ ...first, sourceTime: undefined }] }, first.source)).toBeNull();
    expect(validateExtraction({ scenes: [42] }, "")).toBeNull();
    expect(validateExtraction({ scenes: [] }, "Unrelated notes")).toEqual([]);
  });

  it("validates partial rows sent to the review form", () => {
    expect(parseReviewScenes({ scenes: [{ number: "2A", description: "Conversation", time: "" }] }))
      .toEqual([{ number: "2A", description: "Conversation", time: "" }]);
    expect(parseReviewScenes({ scenes: [{ number: "2A", description: "Conversation", time: "26:30" }] })).toBeNull();
    expect(parseReviewScenes({ scenes: [{ number: "2-A", description: "Conversation", time: "10:30" }] })).toBeNull();
  });
});

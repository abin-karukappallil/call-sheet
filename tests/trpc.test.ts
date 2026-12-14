import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../app/api/trpc/[trpc]/route";
import { llmCall } from "../lib/ai";
import { limits } from "../lib/call-sheet";
import { maxSceneText } from "../lib/scene-extraction";
import type { AppRouter } from "../trpc/routers/_app";

vi.mock("../lib/ai", () => ({ llmCall: vi.fn() }));

const scenes = [{ number: "2A", description: "Restaurant conversation", time: "10:30" }];
const client = createTRPCClient<AppRouter>({
  links: [httpBatchLink({
    url: "http://localhost/api/trpc",
    fetch: async (url, options) => {
      const request = new Request(url, options);
      return request.method === "GET" ? GET(request) : POST(request);
    },
  })],
});

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.mocked(llmCall).mockResolvedValue(JSON.stringify({ scenes }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("scene extraction over tRPC", () => {
  it("extracts scenes without authentication and passes trimmed notes and context to AI", async () => {
    const recentScenes = [{ number: "1", description: "Opening" }];
    await expect(client.scenes.extract.mutate({ text: "  Scene 2A at 10:30 AM  ", recentScenes }))
      .resolves.toEqual({ scenes });
    expect(llmCall).toHaveBeenCalledExactlyOnceWith("Scene 2A at 10:30 AM", recentScenes);
  });

  it("defaults missing context to an empty list and supports no extracted scenes", async () => {
    vi.mocked(llmCall).mockResolvedValue('{"scenes":[]}');
    await expect(client.scenes.extract.mutate({ text: "No scenes here" })).resolves.toEqual({ scenes: [] });
    expect(llmCall).toHaveBeenCalledExactlyOnceWith("No scenes here", []);
  });

  it.each(["", "   ", "x".repeat(maxSceneText + 1)])("rejects blank or oversized notes before calling AI", async (text) => {
    await expect(client.scenes.extract.mutate({ text })).rejects.toMatchObject({ data: { code: "BAD_REQUEST" } });
    expect(llmCall).not.toHaveBeenCalled();
  });

  it.each([
    { recentScenes: [{ number: "1", description: "Opening" }, { number: "2", description: "Next" }, { number: "3", description: "Last" }] },
    { recentScenes: [{ number: "x".repeat(limits.number + 1), description: "Opening" }] },
    { recentScenes: [{ number: "1", description: "x".repeat(limits.description + 1) }] },
  ])("validates recent scene context before calling AI", async ({ recentScenes }) => {
    await expect(client.scenes.extract.mutate({ text: "Scene 4", recentScenes }))
      .rejects.toMatchObject({ data: { code: "BAD_REQUEST" } });
    expect(llmCall).not.toHaveBeenCalled();
  });

  it("keeps AI import optional when no provider key is configured", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await expect(client.scenes.extract.mutate({ text: "Scene 1" })).rejects.toMatchObject({
      message: "AI import is unavailable. You can still add scenes manually.",
      data: { code: "SERVICE_UNAVAILABLE", httpStatus: 503 },
    });
    expect(llmCall).not.toHaveBeenCalled();
  });

  it("returns a useful error for an invalid AI scene list", async () => {
    vi.mocked(llmCall).mockResolvedValue('{"scenes":[{"number":"1"}]}');
    await expect(client.scenes.extract.mutate({ text: "Scene 1" })).rejects.toMatchObject({
      message: "The AI returned an invalid scene list. Try again or add scenes manually.",
      data: { code: "BAD_GATEWAY", httpStatus: 502 },
    });
  });

  it.each(["provider", "json"])("handles %s failures without exposing provider details", async (failure) => {
    if (failure === "provider") vi.mocked(llmCall).mockRejectedValue(new Error("Private provider details"));
    else vi.mocked(llmCall).mockResolvedValue("not JSON");
    await expect(client.scenes.extract.mutate({ text: "Scene 1" })).rejects.toMatchObject({
      message: "AI import couldn’t finish. Try again or add scenes manually.",
      data: { code: "BAD_GATEWAY", httpStatus: 502 },
    });
  });

  it("rejects attempts to invoke the mutation with GET", async () => {
    const response = await GET(new Request("http://localhost/api/trpc/scenes.extract"));
    expect(response.status).toBe(405);
    expect(llmCall).not.toHaveBeenCalled();
  });
});

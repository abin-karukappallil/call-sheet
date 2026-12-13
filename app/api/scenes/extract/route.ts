import { llmCall } from "@/lib/ai";
import {
  maxSceneText, parseReviewScenes, type SceneExtractionError, type SceneExtractionResult, type SceneNumberContext,
} from "@/lib/scene-extraction";

function error(message: string, status: number) {
  return Response.json({ error: message } satisfies SceneExtractionError, { status });
}

export async function POST(request: Request) {
  let body: { text?: unknown; recentScenes?: unknown };
  try {
    body = await request.json() as { text?: unknown; recentScenes?: unknown };
  } catch {
    return error("Send a valid scene list.", 400);
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > maxSceneText) {
    return error(`Enter a scene list up to ${maxSceneText.toLocaleString("en-US")} characters.`, 400);
  }

  if (!process.env.GROQ_API_KEY) {
    return error("AI import is unavailable. You can still add scenes manually.", 503);
  }

  const recentScenes = Array.isArray(body.recentScenes)
    ? body.recentScenes.slice(-2) as SceneNumberContext[]
    : [];

  try {
    const output = await llmCall(text, recentScenes);
    const scenes = parseReviewScenes(JSON.parse(output));
    if (!scenes) return error("The AI returned an invalid scene list. Try again or add scenes manually.", 502);
    return Response.json({ scenes } satisfies SceneExtractionResult);
  } catch {
    return error("AI import couldn’t finish. Try again or add scenes manually.", 502);
  }
}

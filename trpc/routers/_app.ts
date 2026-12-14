import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { llmCall } from "@/lib/ai";
import { limits } from "@/lib/call-sheet";
import { maxSceneText, parseReviewScenes } from "@/lib/scene-extraction";
import { publicProcedure, router } from "../init";

export const appRouter = router({
  scenes: router({
    extract: publicProcedure
      .input(z.object({
        text: z.string().trim().min(1).max(maxSceneText),
        recentScenes: z.array(z.object({
          number: z.string().max(limits.number),
          description: z.string().max(limits.description),
        })).max(2).default([]),
      }))
      .mutation(async ({ input }) => {
        if (!process.env.GROQ_API_KEY) {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "AI import is unavailable. You can still add scenes manually.",
          });
        }

        let scenes;
        try {
          const output = await llmCall(input.text, input.recentScenes);
          scenes = parseReviewScenes(JSON.parse(output));
        } catch {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "AI import couldn’t finish. Try again or add scenes manually.",
          });
        }

        if (!scenes) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "The AI returned an invalid scene list. Try again or add scenes manually.",
          });
        }

        return { scenes };
      }),
  }),
});

export type AppRouter = typeof appRouter;

import { initTRPC, TRPCError } from "@trpc/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Context, RefillRequest } from "./types";

const t = initTRPC.context<Context>().create();

export const appRouter = t.router({
  health: t.procedure.query(() => ({ ok: true })),

  refill: t.router({
    // Saves the request as PENDING and hands it to the queue for async processing
    request: t.procedure
      .input(
        z.object({
          patientId: z.string().min(1),
          medication: z.string().min(1).max(100),
        }),
      )
      .mutation(async ({ input, ctx }) => {
        const now = new Date().toISOString();
        const request: RefillRequest = {
          id: randomUUID(),
          patientId: input.patientId,
          medication: input.medication.trim(),
          status: "PENDING",
          createdAt: now,
          updatedAt: now,
        };
        await ctx.store.put(request);
        await ctx.queue.send({ id: request.id });
        return request;
      }),

    status: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input, ctx }) => {
        const request = await ctx.store.get(input.id);
        if (!request) throw new TRPCError({ code: "NOT_FOUND" });
        return request;
      }),
  }),
});

export type AppRouter = typeof appRouter;

import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { appendWorkout, isoNow, newId } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Сохранить тренировку или активность в журнал (host.kv).
    Вызывай на текстовые и голосовые отчёты о зале, кардио, шагах.
  `,
  effect: "write",
  inputSchema: z.object({
    text: z.string().describe("Свободное описание тренировки"),
    kind: z
      .string()
      .optional()
      .describe("Например upper, lower, cardio, steps, home"),
    durationMin: z.number().optional(),
    notes: z.string().optional(),
    at: z.string().optional().describe("ISO-8601; по умолчанию сейчас"),
  }),
  dryRunResult: ({ text }) => ({
    saved: false,
    dryRun: true,
    text,
  }),
  async execute(input, ctx) {
    const entry = await appendWorkout(ctx.host.kv, {
      id: newId("workout"),
      at: input.at ?? isoNow(),
      text: input.text,
      kind: input.kind,
      durationMin: input.durationMin,
      notes: input.notes,
    });
    return { saved: true, workout: entry };
  },
});

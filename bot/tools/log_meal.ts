import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { appendMeal, isoNow, newId } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Сохранить приём пищи или перекус в журнал (host.kv).
    Вызывай на любой текстовый/фото-отчёт о еде.
  `,
  effect: "write",
  inputSchema: z.object({
    text: z.string().describe("Свободное описание еды"),
    items: z.array(z.string()).optional().describe("Список продуктов"),
    kcal: z.number().optional(),
    proteinG: z.number().optional(),
    fatG: z.number().optional(),
    carbsG: z.number().optional(),
    notes: z.string().optional(),
    at: z.string().optional().describe("ISO-8601; по умолчанию сейчас"),
  }),
  dryRunResult: ({ text }) => ({
    saved: false,
    dryRun: true,
    text,
  }),
  async execute(input, ctx) {
    const entry = await appendMeal(ctx.host.kv, {
      id: newId("meal"),
      at: input.at ?? isoNow(),
      text: input.text,
      items: input.items,
      kcal: input.kcal,
      proteinG: input.proteinG,
      fatG: input.fatG,
      carbsG: input.carbsG,
      notes: input.notes,
    });
    return { saved: true, meal: entry };
  },
});

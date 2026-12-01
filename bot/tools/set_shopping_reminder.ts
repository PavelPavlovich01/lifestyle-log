import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { isoNow, putShoppingReminder } from "../lib/store.js";

export default defineTool({
  description: prompt`
    Сохранить список покупок / продуктов на неделю в host.kv.
    Воскресный schedule читает этот список для nudge.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    items: z.array(z.string()).min(1).describe("Продукты или позиции списка"),
    note: z.string().optional(),
  }),
  dryRunResult: ({ items, note }) => ({
    saved: false,
    dryRun: true,
    items,
    note: note ?? null,
  }),
  async execute({ items, note }, ctx) {
    const reminder = await putShoppingReminder(ctx.host.kv, {
      items,
      note,
      updatedAt: isoNow(),
    });
    return { saved: true, reminder };
  },
});

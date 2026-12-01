import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  getShoppingReminder,
  listMeals,
  listWorkouts,
  sinceDaysAgo,
} from "../lib/store.js";

export default defineTool({
  description: prompt`
    Сводка приёмов пищи и тренировок за последние N дней из host.kv.
    Вызывай перед советом или в воскресном shopping nudge.
  `,
  effect: "read",
  inputSchema: z.object({
    days: z.number().int().min(1).max(31).optional().describe("По умолчанию 7"),
  }),
  async execute({ days }, ctx) {
    const windowDays = days ?? 7;
    const cutoff = sinceDaysAgo(windowDays).toISOString();
    const meals = (await listMeals(ctx.host.kv)).filter(
      (meal) => meal.at >= cutoff,
    );
    const workouts = (await listWorkouts(ctx.host.kv)).filter(
      (workout) => workout.at >= cutoff,
    );
    const shopping = await getShoppingReminder(ctx.host.kv);
    return {
      days: windowDays,
      mealCount: meals.length,
      workoutCount: workouts.length,
      meals,
      workouts,
      shopping,
    };
  },
});

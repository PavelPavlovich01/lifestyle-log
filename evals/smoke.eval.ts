import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke", "meals"],
  description: "Meal text logging calls log_meal.",
  async test(t) {
    await t.send(
      "Омлет: яйца 3 + молоко 50г + сыр 20г. Запиши приём пищи.",
    );
    t.succeeded();
    t.calledTool("log_meal");
    t.notCalledTool("log_workout");
  },
});

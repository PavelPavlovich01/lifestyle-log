import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";
import { getPrimaryTelegramChatId } from "../lib/store.js";

/**
 * Sunday ~09:00 Europe/Minsk (UTC+3 year-round) → 06:00 UTC.
 */
export default defineSchedule({
  cron: "0 6 * * 0",
  async run({ receive, waitUntil, appAuth, host }) {
    const chatId = await getPrimaryTelegramChatId(host.kv);
    if (chatId == null) {
      return;
    }

    waitUntil(
      receive(telegram, {
        auth: appAuth,
        target: { chatId },
        message: [
          "Воскресное напоминание о покупках (~09:00 Europe/Minsk).",
          "1) Вызови get_week_summary.",
          "2) Если список покупок устарел — обнови через set_shopping_reminder.",
          "3) Пришли короткий список продуктов на неделю и одну фразу про план (recomp).",
          "Ответ по-русски, без воды.",
        ].join("\n"),
      }),
    );
  },
});

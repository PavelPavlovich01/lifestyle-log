import {
  defineChannel,
  localDevStrict,
  POST,
  sharedSecretAuth,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import { rememberTelegramChatId } from "../lib/store.js";
import {
  extractInboundPrompt,
  sendTelegramMessage,
  type TelegramMessage,
  type TelegramUpdate,
} from "../lib/telegram.js";

type TelegramState = {
  chatId: number;
};

export default defineChannel<TelegramState>({
  auth: [
    localDevStrict(),
    sharedSecretAuth({
      header: "X-Telegram-Bot-Api-Secret-Token",
      secret: "TELEGRAM_WEBHOOK_SECRET",
    }),
  ],
  state: { chatId: 0 },
  routes: [
    POST("/webhook", {
      description: "Telegram Bot API update webhook",
      bodySchema: z.unknown(),
      handler: async (_request, { send, waitUntil, body, host }) => {
        const update = body as TelegramUpdate;
        const message = update.message ?? update.edited_message;
        if (!message?.chat?.id) {
          return new Response(null, { status: 202 });
        }

        const chatId = message.chat.id;
        await rememberTelegramChatId(host.kv, chatId);

        const { prompt } = extractInboundPrompt(message as TelegramMessage);
        waitUntil(
          send(prompt, {
            continuationToken: `tg:${chatId}`,
            state: { chatId },
            title: `Telegram ${chatId}`,
            admission: "coalesce",
            deliveryId: `tg-upd-${update.update_id}`,
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
  async receive({ message, auth, target }, { send }) {
    const chatId =
      target && typeof target.chatId === "number" ? target.chatId : null;
    if (chatId == null) {
      return;
    }
    return send(message, {
      auth,
      continuationToken: `tg:${chatId}`,
      state: { chatId },
      title: `Telegram ${chatId}`,
      admission: "coalesce",
    });
  },
  events: {
    async "message.completed"(event, channel) {
      if (event.data.finishReason === "tool_call" || event.data.text === "") {
        return;
      }
      const chatId = channel.state.chatId;
      if (!chatId) {
        return;
      }
      await sendTelegramMessage(chatId, event.data.text);
    },
  },
});

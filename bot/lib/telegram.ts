type TelegramApiResult<T> = {
  ok: boolean;
  description?: string;
  result?: T;
};

function botToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not set");
  }
  return token;
}

async function telegramApi<T>(
  method: string,
  body: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(
    `https://api.telegram.org/bot${botToken()}/${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const json = (await response.json()) as TelegramApiResult<T>;
  if (!response.ok || !json.ok || json.result === undefined) {
    throw new Error(
      `Telegram ${method} failed: ${json.description ?? response.status}`,
    );
  }
  return json.result;
}

export async function sendTelegramMessage(
  chatId: number,
  text: string,
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }
  // Telegram message limit is 4096; keep replies short anyway.
  await telegramApi("sendMessage", {
    chat_id: chatId,
    text: trimmed.slice(0, 4000),
    disable_web_page_preview: true,
  });
}

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
};

export type TelegramMessage = {
  message_id: number;
  date: number;
  chat: { id: number; type: string; username?: string; first_name?: string };
  text?: string;
  caption?: string;
  photo?: Array<{ file_id: string; width: number; height: number }>;
  voice?: { file_id: string; duration?: number; mime_type?: string };
};

export function extractInboundPrompt(message: TelegramMessage): {
  prompt: string;
  kind: "text" | "photo" | "voice" | "unknown";
} {
  if (message.voice) {
    const caption = message.caption?.trim();
    return {
      kind: "voice",
      prompt: [
        "Пользователь прислал голосовое сообщение о тренировке/дне.",
        caption ? `Подпись: ${caption}` : "Подписи нет.",
        "Если это отчёт о тренировке — сохрани через log_workout.",
        "Ответь коротко по-русски.",
      ].join("\n"),
    };
  }

  if (message.photo && message.photo.length > 0) {
    const caption = message.caption?.trim();
    return {
      kind: "photo",
      prompt: [
        "Пользователь прислал фото еды.",
        caption ? `Подпись: ${caption}` : "Подписи нет — оцени по контексту.",
        "Сохрани приём пищи через log_meal (текст = описание/подпись).",
        "Ответь коротко по-русски.",
      ].join("\n"),
    };
  }

  const text = message.text?.trim();
  if (text) {
    return { kind: "text", prompt: text };
  }

  return {
    kind: "unknown",
    prompt:
      "Пользователь прислал сообщение без текста/фото/голоса. Коротко попроси прислать еду текстом/фото или тренировку голосом/текстом.",
  };
}

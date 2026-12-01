# lifestyle-log

Agent SDK Telegram coach bot for recomp lifestyle logging (meals, workouts,
Sunday shopping nudges). Russian, short replies. Project root is the agent
slug `lifestyle-log`.

## What it does

- Logs meals from text/photo captions via `log_meal`
- Logs workouts from text/voice reports via `log_workout`
- Returns a week summary via `get_week_summary`
- Stores a shopping list via `set_shopping_reminder`
- Sunday ~09:00 `Europe/Minsk` schedule nudges shopping (cron `0 6 * * 0` UTC)

State lives in `ctx.host.kv` (meals, workouts, shopping list, primary Telegram chat id).

## Secrets

| Name | Purpose |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Bot API token from [@BotFather](https://t.me/BotFather). Used to `sendMessage`. |
| `TELEGRAM_WEBHOOK_SECRET` | Random secret you choose. Passed to Telegram `setWebhook` as `secret_token` and verified on `X-Telegram-Bot-Api-Secret-Token`. |

Do **not** commit tokens. Set them in the shell for local runs and as deployment secrets for hosting.

## Local bring-up

```bash
npm install
export TELEGRAM_BOT_TOKEN=...          # optional until you reply over Telegram
export TELEGRAM_WEBHOOK_SECRET=...     # needed for non-loopback webhook tests

npx --yes "@grok/agent-sdk@0.7.5" validate --dir .
npx --yes "@grok/agent-sdk@0.7.5" info --dir . --json
npx --yes "@grok/agent-sdk@0.7.5" tool call log_meal --dir . --input '{"text":"Омлет: яйца 3"}'
npx --yes "@grok/agent-sdk@0.7.5" eval --dir . --list
npm run check

# needs Cursor credential
npx --yes "@grok/agent-sdk@0.7.5" run --dir . --message 'Омлет: яйца 3 + молоко 50г. Запиши.'
npx --yes "@grok/agent-sdk@0.7.5" serve --dir . --mode single --dev
```

Playground: `http://127.0.0.1:3000/playground`

Manual Sunday schedule (dev does not auto-fire):

```bash
curl -X POST http://127.0.0.1:3000/lifestyle-log/v1/dev/schedules/sunday-shopping
```

## Telegram webhook setup (after deploy — do not mint a token in CI)

1. Create a bot with BotFather; copy `TELEGRAM_BOT_TOKEN`.
2. Generate a long random `TELEGRAM_WEBHOOK_SECRET` (password manager).
3. Deploy the agent (your terminal / Cursor hosting). Record the public alias URL.
4. Set deployment secrets `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET`.
5. Point Telegram at the channel route:

```bash
curl -sS "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
  -H 'content-type: application/json' \
  -d "{
    \"url\": \"https://<your-agent-alias>/lifestyle-log/v1/channels/telegram/webhook\",
    \"secret_token\": \"$TELEGRAM_WEBHOOK_SECRET\",
    \"allowed_updates\": [\"message\", \"edited_message\"]
  }"
```

6. Send the bot a text meal, a food photo, and a voice workout note. Expect short Russian confirmations.
7. Confirm webhook: `getWebhookInfo` on the same Bot API.

Local tunnel testing uses the same path under `serve --dev` (loopback auth works without the secret header; tunnels need the secret header / `TELEGRAM_WEBHOOK_SECRET`).

## Layout

- `bot/agent.ts` — model + hosting egress/secrets
- `bot/instructions.md` — Russian coach prompt
- `bot/channels/telegram.ts` — custom Telegram webhook + Bot API replies
- `bot/schedules/sunday-shopping.ts` — Sunday shopping nudge
- `bot/tools/*.ts` — meal/workout/summary/shopping tools
- `evals/smoke.eval.ts` — meal logging smoke

## Deploy notes

This scaffold does **not** deploy production or create a bot token. After a
branch is pushed, deploy from your own terminal:

```bash
npx --yes "@grok/agent-sdk@0.7.5" validate --dir .
npx --yes "@grok/agent-sdk@0.7.5" deploy --dir . --dry-run
npx --yes "@grok/agent-sdk@0.7.5" deploy --dir .
```

Save the one-time alias token from the first deploy.

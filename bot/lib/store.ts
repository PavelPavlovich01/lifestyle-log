import type { HostContext } from "@grok/agent-sdk";

export type MealEntry = {
  id: string;
  at: string;
  text: string;
  items?: string[];
  kcal?: number;
  proteinG?: number;
  fatG?: number;
  carbsG?: number;
  notes?: string;
};

export type WorkoutEntry = {
  id: string;
  at: string;
  text: string;
  kind?: string;
  durationMin?: number;
  notes?: string;
};

export type ShoppingReminder = {
  items: string[];
  updatedAt: string;
  note?: string;
};

const MEALS_KEY = "lifestyle:meals";
const WORKOUTS_KEY = "lifestyle:workouts";
const SHOPPING_KEY = "lifestyle:shopping_reminder";
export const PRIMARY_CHAT_KEY = "telegram:primary_chat_id";

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export async function listMeals(kv: HostContext["kv"]): Promise<MealEntry[]> {
  return asArray<MealEntry>(await kv.get(MEALS_KEY));
}

export async function listWorkouts(
  kv: HostContext["kv"],
): Promise<WorkoutEntry[]> {
  return asArray<WorkoutEntry>(await kv.get(WORKOUTS_KEY));
}

export async function appendMeal(
  kv: HostContext["kv"],
  entry: MealEntry,
): Promise<MealEntry> {
  const meals = await listMeals(kv);
  meals.push(entry);
  await kv.put(MEALS_KEY, meals);
  return entry;
}

export async function appendWorkout(
  kv: HostContext["kv"],
  entry: WorkoutEntry,
): Promise<WorkoutEntry> {
  const workouts = await listWorkouts(kv);
  workouts.push(entry);
  await kv.put(WORKOUTS_KEY, workouts);
  return entry;
}

export async function getShoppingReminder(
  kv: HostContext["kv"],
): Promise<ShoppingReminder | null> {
  const value = await kv.get(SHOPPING_KEY);
  if (!value || typeof value !== "object") {
    return null;
  }
  return value as ShoppingReminder;
}

export async function putShoppingReminder(
  kv: HostContext["kv"],
  reminder: ShoppingReminder,
): Promise<ShoppingReminder> {
  await kv.put(SHOPPING_KEY, reminder);
  return reminder;
}

export async function rememberTelegramChatId(
  kv: HostContext["kv"],
  chatId: number,
): Promise<void> {
  await kv.put(PRIMARY_CHAT_KEY, chatId);
}

export async function getPrimaryTelegramChatId(
  kv: HostContext["kv"],
): Promise<number | null> {
  const value = await kv.get(PRIMARY_CHAT_KEY);
  return typeof value === "number" ? value : null;
}

export function isoNow(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function sinceDaysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

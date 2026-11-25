import type { SupabaseClient } from "@supabase/supabase-js";

// Sends notifications to Civix250 mobile devices via the Expo Push API.
// Device tokens live in public.device_push_tokens (written by the mobile app).
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

export type ExpoPushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: "default";
};

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// Low-level: send already-built Expo messages (Expo caps a request at 100).
export async function sendExpoPush(
  messages: ExpoPushMessage[]
): Promise<{ sent: number; errors: string[] }> {
  let sent = 0;
  const errors: string[] = [];

  for (const batch of chunk(messages, 100)) {
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(batch),
      });
      const json: any = await res.json().catch(() => null);
      const tickets = json?.data;
      if (Array.isArray(tickets)) {
        for (const t of tickets) {
          if (t?.status === "ok") sent += 1;
          else errors.push(t?.message || t?.details?.error || "push error");
        }
      } else {
        errors.push(`unexpected Expo response (HTTP ${res.status})`);
      }
    } catch (e) {
      errors.push((e as Error)?.message || "expo push request failed");
    }
  }

  return { sent, errors };
}

// Look up every device token for the given users and push one notification to all.
export async function sendPushToUserIds(
  admin: SupabaseClient,
  userIds: string[],
  payload: { title: string; body: string; data?: Record<string, unknown> }
): Promise<{ sent: number; devices: number; errors: string[] }> {
  const ids = Array.from(new Set(userIds.filter(Boolean)));
  if (ids.length === 0) return { sent: 0, devices: 0, errors: [] };

  const { data: tokens, error } = await admin
    .from("device_push_tokens")
    .select("token")
    .in("user_id", ids);

  if (error) return { sent: 0, devices: 0, errors: [error.message] };

  const valid = (tokens || [])
    .map((t: { token: string }) => t.token)
    .filter((t) => typeof t === "string" && t.startsWith("ExponentPushToken"));

  if (valid.length === 0) return { sent: 0, devices: 0, errors: [] };

  const messages: ExpoPushMessage[] = valid.map((to) => ({
    to,
    sound: "default",
    title: payload.title,
    body: payload.body,
    data: payload.data,
  }));

  const result = await sendExpoPush(messages);
  return { sent: result.sent, devices: valid.length, errors: result.errors };
}

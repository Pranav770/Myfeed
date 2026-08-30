import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, errorResponse, json } from "../_shared/utils.ts";

interface DueSave {
  id: string;
  user_id: string;
  title: string | null;
  domain: string | null;
  resurface_count: number;
}

/**
 * Daily 9am nudge. Called by pg_cron (see README-setup.md) or any external
 * scheduler with the service role key:
 *   curl -X POST https://<ref>.supabase.co/functions/v1/daily-resurface \
 *     -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
 * Sends one Expo push per user about their most overdue save.
 */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("method not allowed", 405);
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: due, error } = await supabase
      .from("saves")
      .select("id, user_id, title, domain, resurface_count")
      .lte("next_resurface_at", new Date().toISOString())
      .eq("is_archived", false)
      .order("next_resurface_at", { ascending: true });

    if (error) return errorResponse(error.message, 500);

    // one notification per user — their single most overdue save
    const topPerUser = new Map<string, DueSave>();
    for (const s of (due ?? []) as DueSave[]) {
      if (!topPerUser.has(s.user_id)) topPerUser.set(s.user_id, s);
    }
    if (topPerUser.size === 0) return json({ sent: 0, skipped: 0 });

    const userIds = [...topPerUser.keys()];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, push_token")
      .in("id", userIds);

    const tokens = new Map<string, string>(
      (profiles ?? []).map((p: { id: string; push_token: string | null }) => [
        p.id,
        p.push_token as string,
      ]).filter(([, token]) => !!token),
    );

    const messages = [];
    for (const [userId, save] of topPerUser) {
      const token = tokens.get(userId);
      if (!token) continue;
      messages.push({
        to: token,
        title: "Time to revisit a saved post",
        body: `${save.title ?? save.domain ?? "A saved link"} is waiting for you.`,
        data: { screen: "save", saveId: save.id },
        sound: "default",
      });
    }

    let sent = 0;
    for (let i = 0; i < messages.length; i += 100) {
      const batch = messages.slice(i, i + 100);
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Encoding": "gzip, deflate",
        },
        body: JSON.stringify(batch),
      });
      if (res.ok) sent += batch.length;
    }

    return json({ dueUsers: topPerUser.size, sent });
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "internal error", 500);
  }
});

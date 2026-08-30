# SavedFeed — Setup Guide

Personal inbox for everything you save. AI-categorised, semantically searchable, resurfaced with spaced repetition.

Stack: Expo SDK 57 (React Native) · Supabase (Postgres + pgvector) · OpenAI gpt-4o-mini + text-embedding-3-small · AdMob.

---

## 1. Create the Supabase project

1. Go to https://supabase.com/dashboard → **New project**.
2. Once created, open **Project Settings → API** and copy:
   - `Project URL` → `EXPO_PUBLIC_SUPABASE_URL`
   - `anon public` key → `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → used in step 4 only (never in the app)

## 2. Run the database migration

In the Supabase dashboard open **SQL Editor**, paste the full contents of
`supabase/migrations/0001_init.sql`, and run it.

This creates: `profiles` (+ auto-create trigger), `saves` (with `vector(1536)` embedding,
unique `(user_id, url)`), RLS policies, HNSW index, the hybrid `search_saves` RPC,
and the `review_save` spaced-repetition RPC.

## 3. Configure the app env

```bash
cp .env.example .env
# fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
```

## 4. Deploy the Edge Functions

Requires the Supabase CLI: `npm i -g supabase` then `supabase login`.

```bash
supabase link --project-ref <your-project-ref>

# set the OpenAI secret once
supabase secrets set OPENAI_API_KEY=sk-...

# deploy all three functions
supabase functions deploy process-save
supabase functions deploy query-embed
supabase functions deploy daily-resurface
```

Notes:
- `process-save` — scrapes metadata, runs gpt-4o-mini categorisation, embeds, inserts.
  Works without `OPENAI_API_KEY` but falls back to category "Technology" / no embedding.
- `query-embed` — turns a search phrase into a vector for semantic search.
- `daily-resurface` — sends the 9am push via Expo Push. Requires `SUPABASE_SERVICE_ROLE_KEY`
  which Supabase injects automatically into deployed functions.

## 5. Schedule the daily nudge (optional, production push path)

Enable the cron extension, then schedule the function for 9am IST:

```sql
create extension if not exists pg_cron;
select cron.schedule(
  'savedfeed-daily-nudge',
  '30 3 * * *',  -- 09:00 IST == 03:30 UTC
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/daily-resurface',
    headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>', 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
  $$;
);
```

(Also enable `pg_net` when prompted.) Without this, users still get a local
9am reminder scheduled on-device by `src/lib/notifications.ts`.

## 6. Register push tokens (production path)

The app already requests notification permission and schedules a local nudge.
To also store the Expo push token for server-side pushes, call from anywhere after login:

```ts
import { getPushToken } from "@/lib/notifications";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";

const token = await getPushToken();
if (token && useAuthStore.getState().session) {
  await supabase.from("profiles").update({ push_token: token }).eq("id", session.user.id);
}
```

## 7. Run the app

```bash
npx expo start          # Expo Go works for UI dev (no ads/share-intent)
npx expo run:android    # dev build — required for share-sheet target + AdMob
```

Share-intent and ads need a **dev build** (`expo run:android` or EAS build),
not Expo Go.

## 8. Before Play Store release

- Replace test AdMob IDs in `app.json` (`androidAppId`) and `src/lib/ads.ts`
  (`AD_UNITS.androidBanner`) with your real units from https://apps.admob.com.
- Set a real bundle/package id if `com.savedfeed.app` is not what you want.
- Build with EAS: `eas build -p android --profile production`.

---

## Project layout

```
src/app/                 Expo Router screens ((auth) group, (tabs) group, save flow)
src/components/          SaveCard, ResurfaceCard, chips, FAB, AdBanner, action sheet
src/lib/                 supabase client, categories map, spaced-repetition math,
                         notifications, ads config
src/stores/              Zustand stores (auth, saves)
supabase/migrations/     SQL schema
supabase/functions/      process-save, query-embed, daily-resurface (Deno)
```

## What needs keys vs. what works out of the box

| Feature | Needs |
|---|---|
| Auth, browsing, review flow | Supabase creds in `.env` |
| Save via URL (metadata fetch) | `process-save` deployed |
| AI tags/categories | `OPENAI_API_KEY` secret |
| Semantic search | `query-embed` deployed + embeddings present |
| Share sheet target | Dev build (not Expo Go) |
| Ads | Dev/production build with ad IDs |
| Local 9am reminder | Notification permission on device |

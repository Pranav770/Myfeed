# SavedFeed

A mobile app that turns your "save and forget" habit into actual learning — one daily nudge at a time.

Collects everything you save across the internet (Instagram, X, YouTube, Reddit, articles), auto-categorises it with AI, makes it semantically searchable, and resurfaces it at the right time using spaced repetition.

- Full project context: [`docs/savedfeed_project_context.md`](docs/savedfeed_project_context.md)
- Setup instructions (Supabase, Edge Functions, keys, builds): [`README-setup.md`](README-setup.md)

## Quick start

```bash
npm install
cp .env.example .env   # add your Supabase URL + anon key
npx expo start
```

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start Metro dev server |
| `npm run android` | Start + launch Android |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Typecheck |

Built with Expo SDK 57 · TypeScript · NativeWind (Tailwind) · Supabase · pgvector · OpenAI.

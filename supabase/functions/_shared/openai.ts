export const CATEGORIES = [
  "Technology",
  "AI/ML",
  "Programming",
  "Design",
  "Career",
  "Courses",
  "Science",
  "Business",
  "Finance",
  "Health",
  "Productivity",
  "Entertainment",
  "News",
] as const;

const OPENAI_BASE = "https://api.openai.com/v1";

function apiKey(): string | null {
  return Deno.env.get("OPENAI_API_KEY") ?? null;
}

/** gpt-4o-mini classifies a save into one fixed category + 2-5 tags. */
export async function categorise(
  title: string,
  description: string,
  domain: string,
): Promise<{ category: string; tags: string[] }> {
  if (!apiKey()) return { category: "Technology", tags: [] };
  try {
    const res = await fetch(`${OPENAI_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              `You tag saved content for a personal learning inbox. Respond ONLY with JSON: {"category": one of [${CATEGORIES.join(", ")}], "tags": array of 2-5 short lowercase keyword tags}. Pick the single most fitting category. Tags describe concrete topics/tools.`,
          },
          {
            role: "user",
            content: `URL domain: ${domain}\nTitle: ${title}\nDescription: ${description || "(none)"}`,
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`openai ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    const category = CATEGORIES.includes(parsed.category) ? parsed.category : "Technology";
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.slice(0, 5).map((t: unknown) => String(t).toLowerCase().slice(0, 40))
      : [];
    return { category, tags };
  } catch {
    // AI is best-effort — a save must never fail because of it
    return { category: "Technology", tags: [] };
  }
}

/** text-embedding-3-small → 1536-dim vector. Returns null on failure. */
export async function embedText(text: string): Promise<number[] | null> {
  if (!apiKey()) return null;
  try {
    const res = await fetch(`${OPENAI_BASE}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: text.slice(0, 8000),
      }),
    });
    if (!res.ok) throw new Error(`openai ${res.status}`);
    const data = await res.json();
    return data.data[0].embedding as number[];
  } catch {
    return null;
  }
}

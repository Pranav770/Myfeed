import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

async function categorizeWithGemini(title: string, description: string) {
  if (!GEMINI_API_KEY) return { category: "Technology", tags: [] };

  const prompt = `You are a categorization assistant. Given the title: "${title}" and description: "${description}", categorize into one of: Technology, Design, Business, Health, Science, Other. Provide 3 short tags. Return valid JSON only with keys "category" and "tags" (an array of strings).`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    }
  );

  const data = await response.json();
  try {
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return JSON.parse(text);
  } catch {
    return { category: "Technology", tags: [] };
  }
}

async function getEmbedding(text: string) {
  if (!GEMINI_API_KEY) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "models/text-embedding-004",
        content: { parts: [{ text }] },
      }),
    }
  );

  const data = await response.json();
  return data.embedding?.values || null;
}

import {
  corsHeaders,
  detectPlatform,
  errorResponse,
  getDomain,
  json,
  scrapeMetadata,
} from "../_shared/utils.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("method not allowed", 405);
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return errorResponse("unauthorized", 401);

    const body = await req.json().catch(() => ({}));
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    let url = rawUrl;
    // shares often contain extra text around the URL — pull out the first URL
    const extracted = rawUrl.match(/https?:\/\/[^\s"'<>]+/);
    if (!extracted && !rawUrl) return errorResponse("url is required");
    if (extracted) url = extracted[0];
    try {
      new URL(url);
    } catch {
      return errorResponse("invalid url");
    }

    // dedupe
    const { data: existing } = await supabase
      .from("saves")
      .select("id")
      .eq("user_id", user.id)
      .eq("url", url)
      .maybeSingle();
    if (existing) return json({ duplicate: true, id: existing.id });

    // 1. scrape metadata
    const domain = getDomain(url);
    const meta = await scrapeMetadata(url);

    // 2. AI categorisation + tags (Gemini)
    const ai = await categorizeWithGemini(meta.title, meta.description);

    // 3. embedding for semantic search (Gemini)
    const embedding = await getEmbedding(
      `${ai.category}. ${meta.title}. ${meta.description}. ${ai.tags.join(", ")}`,
    );

    // 4. insert — first resurface is tomorrow
    const { data: saved, error: insertError } = await supabase
      .from("saves")
      .insert({
        user_id: user.id,
        url,
        title: meta.title,
        description: meta.description,
        image_url: meta.imageUrl,
        domain,
        source_platform: body.source_platform ?? detectPlatform(domain),
        category: ai.category,
        tags: ai.tags,
        embedding: embedding ? `[${embedding.join(",")}]` : null,
        next_resurface_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    if (insertError) return errorResponse(insertError.message, 500);
    return json({ duplicate: false, save: saved });
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "internal error", 500);
  }
});
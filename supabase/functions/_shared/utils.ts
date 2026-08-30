export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return json({ error: message }, status);
}

/** Extracts a clean domain from a URL string. */
export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

const PLATFORM_MAP: Array<[RegExp, string]> = [
  [/instagram\.com$/, "instagram"],
  [/(^|\.)x\.com$|twitter\.com$/, "twitter"],
  [/youtube\.com$|youtu\.be$/, "youtube"],
  [/reddit\.com$/, "reddit"],
  [/github\.com$/, "github"],
  [/medium\.com$/, "medium"],
  [/linkedin\.com$/, "linkedin"],
  [/news\.ycombinator\.com$/, "hackernews"],
];

export function detectPlatform(domain: string): string {
  for (const [re, platform] of PLATFORM_MAP) {
    if (re.test(domain)) return platform;
  }
  return "web";
}

function metaContent(html: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) {
      const decoded = m[1]
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
      if (decoded) return decoded;
    }
  }
  return null;
}

export interface ScrapedMetadata {
  title: string;
  description: string;
  imageUrl: string | null;
}

/** Minimal Open Graph / HTML metadata scraper (no external deps). */
export async function scrapeMetadata(url: string): Promise<ScrapedMetadata> {
  let html = "";
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; SavedFeedBot/1.0; +https://savedfeed.app)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    if (res.ok) {
      // cap at ~500KB — metadata lives in <head>
      const reader = res.body?.getReader();
      if (reader) {
        const chunks: Uint8Array[] = [];
        let received = 0;
        const decoder = new TextDecoder();
        while (received < 512_000) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
        }
        await reader.cancel();
        html = chunks.map((c) => decoder.decode(c, { stream: true })).join("");
      }
    }
  } catch {
    // network failure — fall back to URL-derived title below
  }

  const title =
    metaContent(html, [
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
      /<title[^>]*>([^<]+)<\/title>/i,
    ]) ?? decodeURIComponent(url.split("/").pop() ?? "") ?? url;

  const description =
    metaContent(html, [
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:description["'][^>]+content=["']([^"']+)["']/i,
    ]) ?? "";

  const imageUrl =
    metaContent(html, [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    ]);

  return { title: title.slice(0, 300), description: description.slice(0, 1000), imageUrl };
}

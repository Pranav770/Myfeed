/**
 * Share-sheet intents land here first. When another app shares content to us,
 * the path has hostname `expo-sharing` — redirect into the New Save flow.
 */
export async function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}): Promise<string> {
  try {
    const url = new URL(path);
    if (url.hostname === "expo-sharing") return "/save";
  } catch {
    // not a parseable URL — pass through untouched
  }
  return path;
}

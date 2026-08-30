import AsyncStorage from "@react-native-async-storage/async-storage";

let supabase: ReturnType<typeof import("@supabase/supabase-js").createClient> | null = null;

export async function getSupabase() {
  if (!supabase) {
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
    const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn(
        "[SavedFeed] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. " +
          "Copy .env.example to .env and fill in your Supabase credentials.",
      );
      return null;
    }

    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: typeof window !== "undefined" ? AsyncStorage : undefined,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return supabase;
}
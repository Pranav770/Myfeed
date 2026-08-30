import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/types";
import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  initialized: boolean;
  init: () => () => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOutUser: () => Promise<void>;
  loadProfile: () => Promise<void>;
}

let supabaseClient: Awaited<ReturnType<typeof getSupabase>> | null = null;

async function getSupa() {
  if (!supabaseClient) {
    supabaseClient = await getSupabase();
  }
  return supabaseClient;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  initialized: false,

  init: () => {
    let cancelled = false;
    (async () => {
      const supa = await getSupa();
      if (!supa || cancelled) return () => {};
      const { data } = await supa.auth.getSession();
      if (cancelled) return;
      set({ session: data.session, initialized: true });
      if (data.session) void get().loadProfile();
      const { data: authData } = supa.auth.onAuthStateChange((_event, session) => {
        set({ session });
        if (session) void get().loadProfile();
        else set({ profile: null });
      });
      return () => authData.subscription.unsubscribe();
    })();
    return () => {
      cancelled = true;
    };
  },

  signIn: async (email, password) => {
    const supa = await getSupa();
    if (!supa) return "Supabase not configured";
    const { error } = await supa.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  },

  signUp: async (email, password) => {
    const supa = await getSupa();
    if (!supa) return "Supabase not configured";
    if (password.length < 6) return "Password must be at least 6 characters";
    const { error } = await supa.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: undefined },
    });
    if (error) return error.message;
    const { data } = await supa.auth.getSession();
    set({ session: data.session, initialized: true });
    return null;
  },

  signOutUser: async () => {
    const supa = await getSupa();
    if (!supa) return;
    await supa.auth.signOut();
    set({ session: null, profile: null });
  },

  loadProfile: async () => {
    const supa = await getSupa();
    if (!supa) return;
    const { data } = await supa.from("profiles").select("*").maybeSingle();
    set({ profile: data as Profile | null });
  },
}));
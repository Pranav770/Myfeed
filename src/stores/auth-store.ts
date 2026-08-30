import { supabase } from "@/lib/supabase";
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

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  initialized: false,

  init: () => {
    supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, initialized: true });
      if (data.session) void get().loadProfile();
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ session });
      if (session) void get().loadProfile();
      else set({ profile: null });
    });
    return () => data.subscription.unsubscribe();
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  },

  signUp: async (email, password) => {
    if (password.length < 6) return "Password must be at least 6 characters";
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: undefined },
    });
    if (error) return error.message;
    // if email confirmation is disabled the session is live immediately
    const { data } = await supabase.auth.getSession();
    set({ session: data.session, initialized: true });
    return null;
  },

  signOutUser: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },

  loadProfile: async () => {
    const { data } = await supabase.from("profiles").select("*").maybeSingle();
    set({ profile: data as Profile | null });
  },
}));

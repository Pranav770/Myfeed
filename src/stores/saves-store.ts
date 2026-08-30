import { supabase } from "@/lib/supabase";
import type { Save } from "@/types";
import { create } from "zustand";

type SaveStatus = { state: "idle" | "saving" | "done" | "error"; message?: string };

interface SavesState {
  saves: Save[];
  dueSaves: Save[];
  categoryFilter: string | null;
  loading: boolean;
  refreshing: boolean;
  saveStatus: SaveStatus;
  lastSaved: (Save & { duplicate?: boolean }) | null;

  fetchAll: () => Promise<void>;
  refresh: () => Promise<void>;
  setCategoryFilter: (category: string | null) => void;
  saveUrl: (url: string) => Promise<boolean>;
  reviewSave: (id: string) => Promise<string | null>;
  toggleFavourite: (id: string) => Promise<void>;
  archive: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  resetSaveStatus: () => void;
}

export const useSavesStore = create<SavesState>((set, get) => ({
  saves: [],
  dueSaves: [],
  categoryFilter: null,
  loading: true,
  refreshing: false,
  saveStatus: { state: "idle" },
  lastSaved: null,

  fetchAll: async () => {
    set({ loading: true });
    await Promise.all([get().refresh(), loadDue(set)]);
    set({ loading: false });
  },

  refresh: async () => {
    const { data, error } = await supabase
      .from("saves")
      .select("*")
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(200);
    if (!error && data) set({ saves: data as Save[] });
  },

  setCategoryFilter: (category) => set({ categoryFilter: category }),

  saveUrl: async (url) => {
    set({ saveStatus: { state: "saving" } });
    try {
      const { data, error } = await supabase.functions.invoke("process-save", {
        body: JSON.stringify({ url }),
      });
      if (error) throw new Error(error.message);
      const payload = data as { duplicate: boolean; save?: Save; id?: string; error?: string };
      if (payload.error) throw new Error(payload.error);

      if (payload.duplicate && payload.id) {
        set({
          saveStatus: { state: "done" },
          lastSaved: {
            ...get().saves.find((s) => s.id === payload.id)!,
            duplicate: true,
          },
        });
        return true;
      }

      const saved = payload.save!;
      set({ saveStatus: { state: "done" }, lastSaved: { ...saved, duplicate: false } });
      set({ saves: [saved, ...get().saves] });
      return true;
    } catch (e) {
      set({
        saveStatus: { state: "error", message: e instanceof Error ? e.message : "Something went wrong" },
      });
      return false;
    }
  },

  reviewSave: async (id) => {
    const { data, error } = await supabase.rpc("review_save", { p_save_id: id });
    if (error) return error.message;
    set({
      saves: get().saves.map((s) =>
        s.id === id
          ? {
              ...s,
              resurface_count: s.resurface_count + 1,
              last_reviewed_at: new Date().toISOString(),
            }
          : s,
      ),
      dueSaves: get().dueSaves.filter((s) => s.id !== id),
    });
    return data ? `Back in ${new Date(data as string).toLocaleDateString()}` : null;
  },

  toggleFavourite: async (id) => {
    const target = get().saves.find((s) => s.id === id);
    if (!target) return;
    const next = !target.is_favourite;
    set({ saves: get().saves.map((s) => (s.id === id ? { ...s, is_favourite: next } : s)) });
    await supabase.from("saves").update({ is_favourite: next }).eq("id", id);
  },

  archive: async (id) => {
    set({
      saves: get().saves.filter((s) => s.id !== id),
      dueSaves: get().dueSaves.filter((s) => s.id !== id),
    });
    await supabase.from("saves").update({ is_archived: true }).eq("id", id);
  },

  remove: async (id) => {
    set({
      saves: get().saves.filter((s) => s.id !== id),
      dueSaves: get().dueSaves.filter((s) => s.id !== id),
    });
    await supabase.from("saves").delete().eq("id", id);
  },

  resetSaveStatus: () => set({ saveStatus: { state: "idle" }, lastSaved: null }),
}));

async function loadDue(set: (partial: Partial<SavesState>) => void) {
  const { data, error } = await supabase
    .from("saves")
    .select("*")
    .eq("is_archived", false)
    .lte("next_resurface_at", new Date().toISOString())
    .order("next_resurface_at", { ascending: true })
    .limit(3);
  if (!error && data) set({ dueSaves: data as Save[] });
}

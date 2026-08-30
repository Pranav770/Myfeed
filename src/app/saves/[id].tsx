import { getSupabase } from "@/lib/supabase";
import { CategoryChip } from "@/components/category-chip";
import { dueLabel, nextIntervalLabel, savedAgo } from "@/lib/spaced-repetition";
import { useSavesStore } from "@/stores/saves-store";
import type { Save } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SaveDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const storeSave = useSavesStore((s) => s.saves.find((x) => x.id === id));
  const reviewSave = useSavesStore((s) => s.reviewSave);
  const archive = useSavesStore((s) => s.archive);
  const remove = useSavesStore((s) => s.remove);

  const [remoteSave, setRemoteSave] = useState<Save | null>(null);
  const [loadedIds, setLoadedIds] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [reviewedToast, setReviewedToast] = useState<string | null>(null);

  useEffect(() => {
    if (storeSave || loadedIds.includes(id)) return;
    let cancelled = false;
    // deep-link / notification path: fetch directly
    (async () => {
      const supa = await getSupabase();
      if (!supa || cancelled) return;
      const { data } = await supa
        .from("saves")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (cancelled) return;
      if (data) setRemoteSave(data as Save);
      setLoadedIds((prev) => [...prev, id]);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, storeSave, loadedIds]);

  const save = storeSave ?? remoteSave;
  const loading = !save && !loadedIds.includes(id);

  if (loading) return <Centered><ActivityIndicator color="#4F46E5" /></Centered>;

  if (!save) {
    return (
      <Centered>
        <Ionicons name="cloud-offline-outline" size={40} color="#A1A1AA" />
        <Text className="mt-3 text-zinc-500">This save no longer exists.</Text>
        <Pressable onPress={() => router.back()} className="mt-4 rounded-xl bg-brand px-6 py-3">
          <Text className="font-semibold text-white">Go back</Text>
        </Pressable>
      </Centered>
    );
  }

  const confirm = (title: string, message: string, action: () => void) =>
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", style: "destructive", onPress: () => { action(); router.back(); } },
    ]);

  const onReview = async () => {
    setReviewing(true);
    const msg = await reviewSave(save.id);
    setReviewing(false);
    setReviewedToast(msg ?? "Reviewed");
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950" edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="pb-10">
        {/* hero image */}
        {save.image_url ? (
          <Image source={{ uri: save.image_url }} className="h-52 w-full bg-zinc-100 dark:bg-zinc-800" contentFit="cover" />
        ) : null}

        {/* header row */}
        <View
          className={`flex-row items-center justify-between px-4 py-2 ${
            save.image_url ? "" : "pt-2"
          }`}
        >
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-100 dark:active:bg-zinc-800"
          >
            <Ionicons name={Platform.OS === "ios" ? "chevron-back" : "arrow-back"} size={24} color="#71717A" />
          </Pressable>
          <View className="flex-row gap-1">
            <Pressable
              onPress={() => void Linking.openURL(save.url)}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-100 dark:active:bg-zinc-800"
            >
              <Ionicons name="open-outline" size={22} color="#4F46E5" />
            </Pressable>
            <Pressable
              onPress={() => confirm("Archive this save?", "", () => archive(save.id))}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-100 dark:active:bg-zinc-800"
            >
              <Ionicons name="archive-outline" size={22} color="#71717A" />
            </Pressable>
            <Pressable
              onPress={() => confirm("Delete this save?", "This cannot be undone.", () => remove(save.id))}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-100 dark:active:bg-zinc-800"
            >
              <Ionicons name="trash-outline" size={22} color="#EF4444" />
            </Pressable>
          </View>
        </View>

        <View className="gap-4 px-5 pt-1">
          {/* resurface banner */}
          <View className="flex-row items-center justify-between gap-2 rounded-2xl bg-indigo-50 px-4 py-3 dark:bg-indigo-950/40">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-brand">{dueLabel(save.next_resurface_at)}</Text>
              <Text className="mt-0.5 text-xs text-zinc-500">
                Reviewed {save.resurface_count}× · next interval {nextIntervalLabel(save.resurface_count)}
              </Text>
            </View>
            <Pressable
              onPress={() => void onReview()}
              disabled={reviewing}
              className="items-center rounded-xl bg-brand px-4 py-2.5 active:opacity-80 disabled:opacity-60"
            >
              {reviewing ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="text-sm font-semibold text-white">Mark reviewed</Text>
              )}
            </Pressable>
          </View>

          {reviewedToast ? (
            <Text className="-mt-2 text-xs font-medium text-emerald-600">{reviewedToast}</Text>
          ) : null}

          <View>
            <Text className="text-[21px] font-bold leading-snug text-zinc-900 dark:text-zinc-50">
              {save.title ?? "Untitled"}
            </Text>
            <View className="mt-2 flex-row items-center gap-2">
              <CategoryChip category={String(save.category)} small />
              <Text className="text-xs text-zinc-400">
                via {save.domain} · saved {savedAgo(save.created_at)} ago
              </Text>
            </View>
          </View>

          {save.description ? (
            <Text className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              {save.description}
            </Text>
          ) : null}

          {save.tags.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {save.tags.map((tag) => (
                <View key={tag} className="rounded-full bg-zinc-100 px-3 py-1 dark:bg-zinc-800">
                  <Text className="text-xs text-zinc-600 dark:text-zinc-400">#{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <Pressable
            onPress={() => void WebBrowser.openBrowserAsync(save.url)}
            className="mt-2 flex-row items-center justify-center gap-2 rounded-xl border border-zinc-200 py-3.5 active:opacity-70 dark:border-zinc-800"
          >
            <Ionicons name="globe-outline" size={18} color="#52525B" />
            <Text className="font-medium text-zinc-700 dark:text-zinc-300">Read original</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-white dark:bg-zinc-950">
      {children}
    </SafeAreaView>
  );
}

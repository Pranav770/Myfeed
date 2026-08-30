import { AdBanner } from "@/components/ad-banner";
import { AddSaveFab } from "@/components/add-save-fab";
import { CategoryChip } from "@/components/category-chip";
import { EmptyState } from "@/components/empty-state";
import { SaveActionSheet } from "@/components/save-action-sheet";
import { SaveCard } from "@/components/save-card";
import { CATEGORIES } from "@/types";
import { FlashList } from "@shopify/flash-list";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSavesStore } from "@/stores/saves-store";
import type { Save } from "@/types";

export default function InboxScreen() {
  const saves = useSavesStore((s) => s.saves);
  const loading = useSavesStore((s) => s.loading);
  const categoryFilter = useSavesStore((s) => s.categoryFilter);
  const setCategoryFilter = useSavesStore((s) => s.setCategoryFilter);

  const [query, setQuery] = useState("");
  const [actionSaveId, setActionSaveId] = useState<string | null>(null);

  useEffect(() => () => setCategoryFilter(null), [setCategoryFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return saves.filter((s) => {
      if (categoryFilter && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (s.title ?? "").toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q) ||
        (s.domain ?? "").toLowerCase().includes(q) ||
        s.tags.some((t) => t.includes(q))
      );
    });
  }, [saves, categoryFilter, query]);

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={["top"]}>
      <View className="gap-3 px-4 pb-2 pt-3">
        <Text className="text-[22px] font-bold text-zinc-900 dark:text-zinc-50">Inbox</Text>
        <TextInput
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-[15px] text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          placeholder="Filter these saves..."
          placeholderTextColor="#A1A1AA"
          autoCapitalize="none"
          value={query}
          onChangeText={setQuery}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            <CategoryChip
              category="All"
              active={!categoryFilter}
              onPress={() => setCategoryFilter(null)}
            />
            {CATEGORIES.map((c) => (
              <CategoryChip
                key={c}
                category={c}
                active={categoryFilter === c}
                onPress={() => setCategoryFilter(categoryFilter === c ? null : c)}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator className="py-16" color="#4F46E5" />
      ) : (
        <FlashList
          data={filtered}
          keyExtractor={(item: Save) => item.id}
          renderItem={({ item }) => (
            <SaveCard save={item} onLongPress={() => setActionSaveId(item.id)} />
          )}
          contentContainerClassName="px-4"
          refreshControl={
            <RefreshControl
              refreshing={useSavesStore.getState().refreshing}
              onRefresh={() => void useSavesStore.getState().refresh()}
              tintColor="#4F46E5"
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="funnel-outline"
              title="Nothing here"
              subtitle={
                query || categoryFilter
                  ? "Try a different filter."
                  : "Save your first link via the share sheet or the + button."
              }
            />
          }
          ListFooterComponent={
            <View className="items-center py-4">
              <AdBanner />
            </View>
          }
        />
      )}

      <SaveActionSheet saveId={actionSaveId} onClose={() => setActionSaveId(null)} />
      <AddSaveFab />
    </SafeAreaView>
  );
}

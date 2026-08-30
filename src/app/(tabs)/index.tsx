import { AdBanner } from "@/components/ad-banner";
import { AddSaveFab } from "@/components/add-save-fab";
import { EmptyState } from "@/components/empty-state";
import { ResurfaceCard } from "@/components/resurface-card";
import { SaveCard } from "@/components/save-card";
import { greetingForHour } from "@/lib/spaced-repetition";
import { useAuthStore } from "@/stores/auth-store";
import { useSavesStore } from "@/stores/saves-store";
import type { Save } from "@/types";
import { FlashList } from "@shopify/flash-list";
import { useCallback, useEffect } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const session = useAuthStore((s) => s.session);
  const saves = useSavesStore((s) => s.saves);
  const dueSaves = useSavesStore((s) => s.dueSaves);
  const loading = useSavesStore((s) => s.loading);
  const refreshing = useSavesStore((s) => s.refreshing);
  const fetchAll = useSavesStore((s) => s.fetchAll);

  useEffect(() => {
    if (session) void fetchAll();
  }, [session, fetchAll]);

  const onRefresh = useCallback(() => {
    void fetchAll();
  }, [fetchAll]);

  const name = profile?.display_name?.split(" ")[0] ?? "there";

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={["top"]}>
      <FlashList
        data={loading ? [] : saves}
        keyExtractor={(item: Save) => item.id}
        renderItem={({ item }) => <SaveCard save={item} />}
        contentContainerClassName="px-4"
        ListHeaderComponent={
          <View className="gap-4 pb-2 pt-3">
            <View>
              <Text className="text-[22px] font-bold text-zinc-900 dark:text-zinc-50">
                {greetingForHour(new Date().getHours())}, {name}
              </Text>
              <Text className="mt-0.5 text-sm text-zinc-500">
                {dueSaves.length > 0
                  ? `${dueSaves.length} save${dueSaves.length > 1 ? "s" : ""} due for a revisit today`
                  : "Nothing due today. Keep saving!"}
              </Text>
            </View>

            {loading ? (
              <ActivityIndicator className="py-8" color="#4F46E5" />
            ) : dueSaves.length > 0 ? (
              <View>
                <SectionLabel text="Resurface for you" />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12 }}
                >
                  {dueSaves.slice(0, 3).map((save) => (
                    <ResurfaceCard key={save.id} save={save} />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {!loading && saves.length > 0 ? (
              <SectionLabel text="Recently saved" />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="bookmark-outline"
              title="No saves yet"
              subtitle="Share any link to SavedFeed from your favourite apps, or tap the + button to add one manually."
            />
          )
        }
        ListFooterComponent={
          <View className="items-center py-4">
            <AdBanner />
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />
        }
      />
      <AddSaveFab />
    </SafeAreaView>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <Text className="mb-2 mt-1 text-sm font-semibold uppercase tracking-wide text-zinc-400">
      {text}
    </Text>
  );
}

import { AdBanner } from "@/components/ad-banner";
import { categoryMeta } from "@/lib/categories";
import { CATEGORIES } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSavesStore } from "@/stores/saves-store";

export default function CategoriesScreen() {
  const saves = useSavesStore((s) => s.saves);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of saves) map.set(String(s.category), (map.get(String(s.category)) ?? 0) + 1);
    return map;
  }, [saves]);

  const data = CATEGORIES.map((c) => ({ category: c, count: counts.get(c) ?? 0 }));

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={["top"]}>
      <Text className="px-4 pb-2 pt-3 text-[22px] font-bold text-zinc-900 dark:text-zinc-50">
        Categories
      </Text>
      <FlashList
        data={data}
        keyExtractor={(item) => item.category}
        numColumns={2}
        renderItem={({ item }) => {
          const meta = categoryMeta(item.category);
          return (
            <Pressable
              onPress={() => {
                useSavesStore.getState().setCategoryFilter(item.category);
                router.push("/(tabs)/inbox");
              }}
              className="m-1.5 flex-1 rounded-2xl p-4 active:opacity-80"
              style={{ backgroundColor: meta.bg }}
            >
              <View
                className="mb-3 h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: meta.color }}
              >
                <Ionicons name={meta.icon} size={20} color="white" />
              </View>
              <Text className="text-[15px] font-semibold text-zinc-900">{meta.label}</Text>
              <Text className="mt-0.5 text-xs text-zinc-500">
                {item.count} save{item.count === 1 ? "" : "s"}
              </Text>
            </Pressable>
          );
        }}
        contentContainerClassName="px-2 pb-2"
        ListFooterComponent={
          <View className="items-center py-6">
            <AdBanner />
          </View>
        }
      />
    </SafeAreaView>
  );
}

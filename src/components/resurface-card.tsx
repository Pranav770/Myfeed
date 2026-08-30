import { CategoryChip } from "@/components/category-chip";
import { categoryMeta } from "@/lib/categories";
import { savedAgo } from "@/lib/spaced-repetition";
import type { Save } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

/** Home screen card: a save that is due for review today. */
export function ResurfaceCard({ save }: { save: Save }) {
  const router = useRouter();
  const meta = categoryMeta(String(save.category));
  return (
    <Pressable
      onPress={() => router.push(`/saves/${save.id}`)}
      className="mr-3 w-64 rounded-2xl p-4 active:opacity-80"
      style={{ backgroundColor: meta.bg }}
    >
      <View className="mb-2 flex-row items-center justify-between">
        <CategoryChip category={String(save.category)} small />
        <Ionicons name="sparkles" size={14} color={meta.color} />
      </View>
      <Text numberOfLines={2} className="text-[15px] font-bold leading-snug text-zinc-900">
        {save.title ?? save.url}
      </Text>
      <View className="mt-2 flex-row items-center gap-1.5">
        <Text className="text-xs text-zinc-500">
          Saved {savedAgo(save.created_at)} ago · {save.domain}
        </Text>
      </View>
      <Text className="mt-1 text-xs font-medium" style={{ color: meta.color }}>
        Worth a re-read?
      </Text>
    </Pressable>
  );
}

import { CategoryChip } from "@/components/category-chip";
import { savedAgo } from "@/lib/spaced-repetition";
import type { Save } from "@/types";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

interface Props {
  save: Save;
  onLongPress?: () => void;
}

export function SaveCard({ save, onLongPress }: Props) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(`/saves/${save.id}`)}
      onLongPress={onLongPress}
      className="mb-2 flex-row items-center gap-3 rounded-2xl bg-white p-3 shadow-sm active:opacity-70 dark:bg-zinc-900"
    >
      <View className="h-14 w-14 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
        {save.image_url ? (
          <Image source={{ uri: save.image_url }} className="h-full w-full" contentFit="cover" recyclingKey={save.id} />
        ) : (
          <View className="flex h-full w-full items-center justify-center">
            <Ionicons name="link-outline" size={20} color="#A1A1AA" />
          </View>
        )}
      </View>

      <View className="flex-1 gap-1">
        <Text numberOfLines={2} className="text-[15px] font-semibold leading-tight text-zinc-900 dark:text-zinc-50">
          {save.title ?? save.url}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <CategoryChip category={String(save.category)} small />
          <Text className="text-xs text-zinc-400">
            {save.domain} · {savedAgo(save.created_at)} ago
          </Text>
        </View>
      </View>

      {save.is_favourite ? <Ionicons name="star" size={16} color="#F59E0B" /> : null}
    </Pressable>
  );
}

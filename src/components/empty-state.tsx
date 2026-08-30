import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

interface Props {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon = "file-tray-outline", title, subtitle }: Props) {
  return (
    <View className="items-center gap-2 px-8 py-16">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
        <Ionicons name={icon} size={28} color="#A1A1AA" />
      </View>
      <Text className="text-base font-semibold text-zinc-700 dark:text-zinc-300">{title}</Text>
      {subtitle ? (
        <Text className="text-center text-sm text-zinc-400">{subtitle}</Text>
      ) : null}
    </View>
  );
}

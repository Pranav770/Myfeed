import { useSavesStore } from "@/stores/saves-store";
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Props {
  saveId: string | null;
  onClose: () => void;
}

/** Bottom action sheet shown on long-press of a save. */
export function SaveActionSheet({ saveId, onClose }: Props) {
  const { archive, remove, toggleFavourite } = useSavesStore();
  const save = useSavesStore((s) => s.saves.find((x) => x.id === saveId));

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return (
    <Modal visible={!!saveId} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onClose}>
        <SafeAreaView className="mx-2 mb-2 overflow-hidden rounded-3xl bg-white dark:bg-zinc-900">
          <View className="px-5 pt-4 pb-2">
            <Text numberOfLines={1} className="text-sm font-semibold text-zinc-500">
              {save?.title ?? "Save"}
            </Text>
          </View>
          <ActionRow
            icon={save?.is_favourite ? "star-outline" : "star"}
            label={save?.is_favourite ? "Remove favourite" : "Favourite"}
            color="#F59E0B"
            onPress={run(() => saveId && toggleFavourite(saveId))}
          />
          <ActionRow
            icon="archive-outline"
            label="Archive"
            color="#3B82F6"
            onPress={run(() => saveId && archive(saveId))}
          />
          <ActionRow
            icon="trash-outline"
            label="Delete"
            color="#EF4444"
            onPress={run(() => saveId && remove(saveId))}
          />
        </SafeAreaView>
      </Pressable>
    </Modal>
  );
}

function ActionRow({
  icon,
  label,
  color,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-4 px-5 py-4 active:bg-zinc-100 dark:active:bg-zinc-800"
    >
      <Ionicons name={icon} size={20} color={color} />
      <Text className="text-[15px] text-zinc-900 dark:text-zinc-100">{label}</Text>
    </Pressable>
  );
}

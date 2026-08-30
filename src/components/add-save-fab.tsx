import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Platform, Pressable } from "react-native";

/** Floating action button → New Save flow. */
export function AddSaveFab() {
  return (
    <Pressable
      onPress={() => router.push("/save")}
      className="absolute bottom-6 right-5 h-14 w-14 items-center justify-center rounded-full bg-brand shadow-lg active:opacity-80"
      style={{
        shadowColor: "#4F46E5",
        shadowOpacity: 0.4,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
        marginBottom: Platform.OS === "ios" ? 40 : 20,
      }}
    >
      <Ionicons name="add" size={28} color="white" />
    </Pressable>
  );
}

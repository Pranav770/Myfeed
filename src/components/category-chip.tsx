import { categoryMeta } from "@/lib/categories";
import { Pressable, Text , View } from "react-native";


interface Props {
  category: string;
  active?: boolean;
  onPress?: () => void;
  small?: boolean;
}

export function CategoryChip({ category, active = false, onPress, small = false }: Props) {
  const meta = categoryMeta(category);
  const Component = onPress ? Pressable : View;
  return (
    <Component
      onPress={onPress}
      className={`rounded-full ${small ? "px-2 py-0.5" : "px-3 py-1"} ${
        active ? "bg-brand" : ""
      }`}
      style={!active ? { backgroundColor: meta.bg } : undefined}
    >
      <Text
        className={`${small ? "text-[11px]" : "text-xs"} font-medium ${
          active ? "text-white" : ""
        }`}
        style={!active ? { color: meta.color } : undefined}
      >
        {meta.label}
      </Text>
    </Component>
  );
}

import type { Category } from "@/types";
import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

type IconName = ComponentProps<typeof Ionicons>["name"];

export const CATEGORY_META: Record<
  Category,
  { label: string; icon: IconName; color: string; bg: string }
> = {
  Technology: { label: "Technology", icon: "hardware-chip", color: "#3B82F6", bg: "#EFF6FF" },
  Design: { label: "Design", icon: "color-palette", color: "#EC4899", bg: "#FDF2F8" },
  Business: { label: "Business", icon: "trending-up", color: "#0EA5E9", bg: "#F0F9FF" },
  Health: { label: "Health", icon: "heart", color: "#EF4444", bg: "#FEF2F2" },
  Science: { label: "Science", icon: "flask", color: "#14B8A6", bg: "#F0FDFA" },
  Other: { label: "Other", icon: "ellipsis-vertical", color: "#64748B", bg: "#F8FAFC" },
};

export function categoryMeta(category: string) {
  return CATEGORY_META[category as Category] ?? CATEGORY_META.Other;
}
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";

const ICONS = {
  index: "today-outline",
  inbox: "file-tray-full-outline",
  categories: "grid-outline",
  search: "search",
} as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#4F46E5",
        tabBarInactiveTintColor: "#A1A1AA",
        tabBarStyle: {
          backgroundColor: Platform.OS === "ios" ? undefined : "#FFFFFF",
          borderTopColor: "#F4F4F5",
        },
      }}
    >
      {(Object.keys(ICONS) as (keyof typeof ICONS)[]).map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title:
              name === "index" ? "Home" : name.charAt(0).toUpperCase() + name.slice(1),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? (ICONS[name].replace("-outline", "") as never) : ICONS[name]}
                size={22}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

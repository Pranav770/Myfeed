import "../global.css";

import { useAuthStore } from "@/stores/auth-store";
import { Stack , usePathname, useRouter } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  const { session, initialized, init } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => init(), [init]);

  useEffect(() => {
    if (!initialized) return;
    if (!session && !pathname.startsWith("/login") && !pathname.startsWith("/signup")) {
      router.replace("/login");
    } else if (session && (pathname.startsWith("/login") || pathname.startsWith("/signup"))) {
      router.replace("/(tabs)");
    }
  }, [initialized, session, pathname, router]);

  if (!initialized) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="save" options={{ presentation: "modal" }} />
          <Stack.Screen name="saves/[id]" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

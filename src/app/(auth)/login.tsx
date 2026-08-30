import { useAuthStore } from "@/stores/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return;
    setBusy(true);
    setError(null);
    const err = await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center px-8"
      >
        <View className="mb-10 items-center gap-3">
          <View className="h-16 w-16 items-center justify-center rounded-2xl bg-brand">
            <Ionicons name="bookmark" size={30} color="white" />
          </View>
          <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">SavedFeed</Text>
          <Text className="text-sm text-zinc-500">Your saves, finally working for you.</Text>
        </View>

        <View className="gap-3">
          <TextInput
            className="rounded-xl border border-zinc-200 px-4 py-3.5 text-[15px] text-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
            placeholder="Email"
            placeholderTextColor="#A1A1AA"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            className="rounded-xl border border-zinc-200 px-4 py-3.5 text-[15px] text-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
            placeholder="Password"
            placeholderTextColor="#A1A1AA"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text className="text-sm text-red-500">{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={busy || !email || !password}
            className="mt-2 items-center rounded-xl bg-brand py-4 active:opacity-80 disabled:opacity-50"
          >
            <Text className="text-[15px] font-semibold text-white">
              {busy ? "Signing in..." : "Sign in"}
            </Text>
          </Pressable>
        </View>

        <Text className="mt-8 text-center text-sm text-zinc-500">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-brand">
            Create an account
          </Link>
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

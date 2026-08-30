import { useAuthStore } from "@/stores/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useEffect , useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignupScreen() {
  const signUp = useAuthStore((s) => s.signUp);
  const session = useAuthStore((s) => s.session);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // if email confirmation is off, we land straight in the app
  useEffect(() => {
    if (session && busy) router.replace("/(tabs)");
  }, [session, busy, router]);

  const submit = async () => {
    if (!email.trim() || !password) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const err = await signUp(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
    else setInfo("Account created! If email confirmation is enabled, check your inbox first.");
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
          <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Create account
          </Text>
          <Text className="text-sm text-zinc-500">Stop saving. Start learning.</Text>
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
            placeholder="Password (min 6 characters)"
            placeholderTextColor="#A1A1AA"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text className="text-sm text-red-500">{error}</Text> : null}
          {info ? <Text className="text-sm text-emerald-600">{info}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={busy || !email || !password}
            className="mt-2 items-center rounded-xl bg-brand py-4 active:opacity-80 disabled:opacity-50"
          >
            <Text className="text-[15px] font-semibold text-white">
              {busy ? "Creating..." : "Sign up"}
            </Text>
          </Pressable>
        </View>

        <Text className="mt-8 text-center text-sm text-zinc-500">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand">
            Sign in
          </Link>
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

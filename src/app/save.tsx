import { useSavesStore } from "@/stores/saves-store";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useIncomingShare } from "expo-sharing";
import { useRouter } from "expo-router";
import { useEffect, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const URL_RE = /https?:\/\/[^\s"'<>]+/;

export default function NewSaveScreen() {
  const router = useRouter();
  const saveStatus = useSavesStore((s) => s.saveStatus);
  const lastSaved = useSavesStore((s) => s.lastSaved);
  const saveUrl = useSavesStore((s) => s.saveUrl);
  const resetSaveStatus = useSavesStore((s) => s.resetSaveStatus);

  const [url, setUrl] = useState("");
  const handledShareRef = useRef(false);

  // incoming share-sheet payloads
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();

  const runSave = useCallback(
    async (targetUrl: string) => {
      await saveUrl(targetUrl);
    },
    [saveUrl],
  );

  useEffect(() => {
    if (handledShareRef.current || !sharedPayloads.length) return;
    const text = sharedPayloads[0]?.value ?? "";
    const match = text.match(URL_RE);
    if (!match) return;
    handledShareRef.current = true;
    const target = match[0];
    clearSharedPayloads();
    // deferred so the effect body itself never calls setState synchronously
    queueMicrotask(() => {
      setUrl(target);
      void runSave(target);
    });
  }, [sharedPayloads, clearSharedPayloads, runSave]);

  const pasteAndMaybeSave = async () => {
    const text = await Clipboard.getStringAsync();
    const match = text.match(URL_RE);
    const candidate = match ? match[0] : text.trim();
    if (!candidate) return;
    setUrl(candidate);
  };

  const busy = saveStatus.state === "saving";
  const done = saveStatus.state === "done" && lastSaved;
  const error = saveStatus.state === "error";

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950" edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        {/* header */}
        <View className="flex-row items-center justify-between px-4 py-2">
          <Pressable
            onPress={() => {
              resetSaveStatus();
              router.back();
            }}
            className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-100 dark:active:bg-zinc-800"
          >
            <Ionicons name="close" size={24} color="#71717A" />
          </Pressable>
          <Text className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">
            New save
          </Text>
          <View className="h-10 w-10" />
        </View>

        <View className="flex-1 px-6">
          {!done ? (
            <>
              <View className="items-center gap-2 py-8">
                <View className="h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
                  <Ionicons name="download-outline" size={28} color="#4F46E5" />
                </View>
                <Text className="mt-2 text-center text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  Save anything from anywhere
                </Text>
                <Text className="text-center text-sm text-zinc-500">
                  Share a link to SavedFeed from any app, or paste one below. AI will tag and
                  organise it for you.
                </Text>
              </View>

              <View className="gap-3">
                <TextInput
                  className="rounded-xl border border-zinc-200 px-4 py-3.5 text-[15px] text-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
                  placeholder="https://..."
                  placeholderTextColor="#A1A1AA"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  value={url}
                  onChangeText={setUrl}
                  editable={!busy}
                  multiline={false}
                />

                <View className="flex-row gap-3">
                  <Pressable
                    onPress={pasteAndMaybeSave}
                    disabled={busy}
                    className="flex-row flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-200 py-3.5 active:opacity-70 disabled:opacity-50 dark:border-zinc-800"
                  >
                    <Ionicons name="clipboard-outline" size={18} color="#52525B" />
                    <Text className="font-medium text-zinc-700 dark:text-zinc-300">Paste</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void runSave(url.trim())}
                    disabled={busy || !URL_RE.test(url.trim())}
                    className="flex-[1.4] items-center justify-center rounded-xl bg-brand py-3.5 active:opacity-80 disabled:opacity-50"
                  >
                    {busy ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="font-semibold text-white">Save</Text>
                    )}
                  </Pressable>
                </View>

                {busy ? (
                  <View className="items-center gap-2 pt-6">
                    <Text className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                      Fetching page, running AI...
                    </Text>
                    <Text className="text-xs text-zinc-400">
                      This usually takes a few seconds.
                    </Text>
                  </View>
                ) : null}

                {error ? (
                  <Text className="pt-2 text-sm text-red-500">{saveStatus.message}</Text>
                ) : null}
              </View>
            </>
          ) : (
            /* success state */
            <View className="flex-1 items-center justify-center gap-4">
              <View className="h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
                <Ionicons name={lastSaved?.duplicate ? "copy-outline" : "checkmark"} size={36} color="#10B981" />
              </View>
              <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {lastSaved?.duplicate ? "Already saved" : "Saved!"}
              </Text>
              <Text numberOfLines={2} className="px-4 text-center text-sm text-zinc-500">
                {lastSaved?.title ?? url}
              </Text>
              {lastSaved?.duplicate ? (
                <Text className="text-xs text-zinc-400">It was already in your inbox.</Text>
              ) : (
                <Text className="text-xs text-zinc-400">
                  Tagged as {String(lastSaved?.category)} · first resurface tomorrow
                </Text>
              )}
              <Pressable
                onPress={() => {
                  resetSaveStatus();
                  router.back();
                }}
                className="mt-2 rounded-xl bg-brand px-10 py-3.5 active:opacity-80"
              >
                <Text className="font-semibold text-white">Done</Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

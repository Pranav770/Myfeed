import { SaveCard } from "@/components/save-card";
import { EmptyState } from "@/components/empty-state";
import { getSupabase } from "@/lib/supabase";
import { useSavesStore } from "@/stores/saves-store";
import type { Save } from "@/types";
import { FlashList } from "@shopify/flash-list";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SearchScreen() {
  const saves = useSavesStore((s) => s.saves);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Save[]>([]);
  const [searching, setSearching] = useState(false);
  const [semantic, setSemantic] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const onQueryChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length < 3) {
      setResults([]);
      setSemantic(false);
      return;
    }
    setSearching(true);
    debounceRef.current = setTimeout(() => void runSearch(text.trim()), 400);
  };

  const runSearch = async (q: string) => {
    let embedding: number[] | null = null;
    const supa = await getSupabase();
    if (supa) {
      try {
        const { data, error } = await supa.functions.invoke("query-embed", {
          body: JSON.stringify({ query: q }),
        });
        if (!error && data?.embedding) embedding = data.embedding as number[];
      } catch {
        // function missing / offline — fall through to keyword-only fallback
      }
    }

    if (embedding) {
      const supa2 = await getSupabase();
      if (supa2) {
        const { data, error } = await supa2.rpc("search_saves", {
          query_embedding: `[${embedding.join(",")}]`,
          similarity_threshold: 0.3,
          match_count: 40,
        } as any);
        if (!error && data) {
          setResults(data as unknown as Save[]);
          setSemantic(true);
          setSearching(false);
          return;
        }
      }
    }

    // fallback: local filter
    const lower = q.toLowerCase();
    setResults(
      saves.filter(
        (s) =>
          (s.title ?? "").toLowerCase().includes(lower) ||
          (s.description ?? "").toLowerCase().includes(lower),
      ),
    );
    setSemantic(false);
    setSearching(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-900" edges={["top"]}>
      <View className="gap-3 px-4 pb-2 pt-3">
        <Text className="text-[22px] font-bold text-zinc-900 dark:text-zinc-50">Search</Text>
        <TextInput
          className="rounded-xl border border-zinc-200 bg-white px-4 py-3 text-[15px] text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          placeholder='Try "that python tutorial"...'
          placeholderTextColor="#A1A1AA"
          autoCapitalize="none"
          autoCorrect={false}
          value={query}
          onChangeText={onQueryChange}
        />
        {query.trim().length >= 3 && !searching ? (
          <Text className="text-xs text-zinc-400">
            {semantic ? "Semantic search" : "Keyword search"} · {results.length} result
            {results.length === 1 ? "" : "s"}
          </Text>
        ) : null}
      </View>

      {searching ? (
        <ActivityIndicator className="py-16" color="#4F46E5" />
      ) : (
        <FlashList
          data={results}
          keyExtractor={(item: Save) => item.id}
          renderItem={({ item }) => <SaveCard save={item} />}
          contentContainerClassName="px-4"
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={Keyboard.dismiss}
          ListEmptyComponent={
            query.trim().length >= 3 ? (
              <EmptyState icon="search-outline" title="No matches" subtitle="Try different words." />
            ) : (
              <EmptyState
                icon="compass-outline"
                title="Search by meaning"
                subtitle="Describe what you remember — the app finds it."
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}
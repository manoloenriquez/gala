import { useCallback, useSyncExternalStore } from "react";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { useAuth } from "@/auth/AuthProvider";
import { toast } from "@/ui/Toast";

/**
 * Optimistic save state shared across screens: toggling on a post detail updates the feed
 * card immediately. Server truth wins once queries refetch.
 */
type Entry = { saved: boolean; delta: number };
const overrides = new Map<string, Entry>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function resetSavedOverrides() {
  overrides.clear();
  emit();
}

export function usePostSave(postId: string, initialSaved: boolean, initialCount: number) {
  const entry = useSyncExternalStore(subscribe, () => overrides.get(postId));
  const { requireAuth } = useAuth();
  const qc = useQueryClient();
  const saved = entry ? entry.saved : initialSaved;
  const count = Math.max(0, initialCount + (entry ? entry.delta : 0));

  const toggle = useCallback(async () => {
    if (!requireAuth("save")) return;
    const next = !saved;
    const prev = overrides.get(postId);
    // Delta is relative to the server snapshot the screen rendered with.
    overrides.set(postId, { saved: next, delta: next === initialSaved ? 0 : next ? 1 : -1 });
    emit();
    void Haptics.selectionAsync();
    try {
      await api.setPostSaved(postId, next);
      if (next) track("post_saved", { post_id: postId });
      void qc.invalidateQueries({ queryKey: ["saved"] });
    } catch (e) {
      if (prev) overrides.set(postId, prev);
      else overrides.delete(postId);
      emit();
      toast((e as Error).message);
    }
  }, [saved, postId, initialSaved, requireAuth, qc]);

  return { saved, count, toggle };
}

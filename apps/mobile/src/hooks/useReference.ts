import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/supabase";

/** Categories and neighbourhoods change rarely; cache them for the session. */
export function useReference() {
  const categories = useQuery({ queryKey: ["categories"], queryFn: () => api.categories(), staleTime: Infinity });
  const neighborhoods = useQuery({ queryKey: ["neighborhoods"], queryFn: () => api.neighborhoods(), staleTime: Infinity });
  return { categories: categories.data ?? [], neighborhoods: neighborhoods.data ?? [] };
}

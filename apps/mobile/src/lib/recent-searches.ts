import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "gala.recent-searches";
export async function getRecentSearches(): Promise<string[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]") as string[];
  } catch {
    return [];
  }
}
export async function addRecentSearch(q: string) {
  const t = q.trim();
  if (t.length < 2) return;
  const list = (await getRecentSearches()).filter((x) => x.toLowerCase() !== t.toLowerCase());
  await AsyncStorage.setItem(KEY, JSON.stringify([t, ...list].slice(0, 8)));
}
export async function clearRecentSearches() {
  await AsyncStorage.removeItem(KEY);
}

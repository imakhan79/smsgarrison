import type { createClient } from "@/lib/supabase/server";

type DB = Awaited<ReturnType<typeof createClient>>;

/** Fetch rows of `table` by id and return them as a Map keyed by id. */
export async function byId<T extends { id: string }>(db: DB, table: "members" | "courses", ids: (string | null | undefined)[], cols: string) {
  const uniq = [...new Set(ids.filter(Boolean))] as string[];
  if (!uniq.length) return new Map<string, T>();
  const { data } = await db.from(table).select(`id,${cols}`).in("id", uniq);
  return new Map(((data ?? []) as unknown as T[]).map((r) => [r.id, r]));
}

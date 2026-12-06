import { createContext, useContext, useEffect, useState } from "react";
import { dayKey } from "../utils/date";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import type { RecordData, Exercise } from "../domain/types";
import { exercises } from "../config/catalog";
export const AppContext = createContext<{
  notify: (s: string) => void;
  navigate: (s: string) => void;
}>({ notify: () => {}, navigate: () => {} });
export const useApp = () => useContext(AppContext);
export function useToday() {
  const [today, setToday] = useState(dayKey());
  useEffect(() => {
    const update = () => setToday(dayKey());
    const timer = setInterval(update, 15000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return today;
}
export function useRecords(kind?: string): RecordData[] {
  return (
    useLiveQuery(async () => {
      const a = kind
        ? await db.records.where("kind").equals(kind).toArray()
        : await db.records.toArray();
      return a.filter((r) => !r.deleted);
    }, [kind]) ?? []
  );
}
export function useMeta(key: string, fallback: any) {
  return (
    useLiveQuery(
      async () => (await db.meta.get(key))?.value ?? fallback,
      [key],
    ) ?? fallback
  );
}
export function useCatalog(): Exercise[] {
  const custom = useRecords("exercise_catalog");
  return [
    ...exercises.filter((e) => !custom.some((c) => c.id === e.id)),
    ...(custom as unknown as Exercise[]),
  ];
}

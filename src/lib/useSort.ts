import { useState } from "react"

export type SortState<K extends string> = { key: K; dir: "asc" | "desc" } | null

export function useSort<T, K extends string>(rows: T[], get: Record<K, (r: T) => string | number>) {
  const [sort, setSort] = useState<SortState<K>>(null)
  const toggle = (key: K) =>
    setSort((s): SortState<K> => (s?.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null))
  const sorted = sort
    ? [...rows].sort((x, y) => {
        const a = get[sort.key](x)
        const b = get[sort.key](y)
        const c = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "es")
        return sort.dir === "asc" ? c : -c
      })
    : rows
  return { sorted, sort, toggle }
}

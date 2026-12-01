import type { ReactNode } from "react"
import { type SortState } from "@/lib/useSort"
import { COL, lvl } from "@/domain/model"

export const inputCls =
  "h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"

export function Pill({ v }: { v: number }) {
  const l = lvl(v)
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{ background: COL[l], color: l === "Medio" ? "#222" : "#fff" }}
    >
      {v} · {l}
    </span>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-block rounded bg-zinc-100 px-1.5 py-0.5 text-xs">{children}</span>
}

const SEMAFORO: Record<string, string> = { Pendiente: "#dc2626", "En curso": "#b45309", Completada: "#15803d" }

export function EstadoTag({ estado }: { estado: string }) {
  return <Tag><span className="font-semibold" style={{ color: SEMAFORO[estado] }}>{estado}</span></Tag>
}

export function Bar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded bg-zinc-200">
      <div className="h-full" style={{ width: `${pct}%`, background: color ?? "var(--primary)" }} />
    </div>
  )
}

export function SortTh<K extends string>({
  k,
  label,
  sort,
  onToggle,
}: {
  k: K
  label: string
  sort: SortState<K>
  onToggle: (k: K) => void
}) {
  const dir = sort?.key === k ? sort.dir : null
  return (
    <th className="cursor-pointer p-2 whitespace-nowrap select-none hover:text-foreground" onClick={() => onToggle(k)}>
      {label} {dir === "asc" ? "▲" : dir === "desc" ? "▼" : ""}
    </th>
  )
}

export function Field({ label, span, children }: { label: string; span?: boolean; children: ReactNode }) {
  return (
    <div className={span ? "col-span-2" : undefined}>
      <label className="mb-1 block text-xs text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

export function Kpi({ n, label, color, onClick }: { n: number; label: string; color?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border bg-card p-4 text-left shadow-sm transition hover:border-primary"
    >
      <b className="block text-2xl" style={{ color }}>
        {n}
      </b>
      <span className="text-sm text-muted-foreground">{label}</span>
    </button>
  )
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded-full border px-2 py-0.5 text-xs">{children}</span>
}

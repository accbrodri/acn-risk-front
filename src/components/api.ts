import type { Detected, Narrative, Presentation } from "@/lib/aiApi"
import type { Filters } from "@/domain/filters"
import type { Risk } from "@/domain/types"

export type View = "dash" | "risks" | "actions" | "ai" | "reports"

export type ReportKind = "pm" | "equipo" | "lider" | "comite" | "proyecto" | "criticos" | "ppt"

/** Contenido listo para imprimir: el PPT lleva diapositivas y los informes, su análisis. */
export type PrintJob =
  | { kind: "ppt"; presentacion: Presentation }
  | { kind: Exclude<ReportKind, "ppt">; narrativa: Narrative }

export interface ChatMsg {
  me: boolean
  t: string
}

export type DetItem = Detected & { on: boolean }

export interface AppApi {
  webhook: string
  /** Riesgos del proyecto seleccionado (o de todo el portafolio si no hay). */
  risks: Risk[]
  /** Proyecto global elegido en la cabecera; undefined = todos. */
  proyecto: string | undefined
  canEditRisk: boolean
  setWebhook: (url: string) => void
  filters: Filters
  setFilters: (patch: Filters) => void
  resetFilters: () => void
  go: (view: View, f?: Filters) => void
  openRisk: (id: string | null) => void
  print: (k: ReportKind) => Promise<void>
  printing: ReportKind | null
  sendTeams: () => void
  copyTeams: () => void
  ai: {
    chat: ChatMsg[]
    ask: (q: string) => Promise<void>
    detText: string
    setDetText: (t: string) => void
    det: DetItem[]
    detect: () => Promise<void>
    toggleDet: (i: number) => void
    createDet: (proyecto: string, responsable: string) => void
    asking: boolean
    detecting: boolean
    creating: boolean
  }
}

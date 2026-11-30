import { fmt, isLate, isOpen, isOverdue, projectsOf, sev, today } from "./model"
import type { Risk } from "./types"
import type { DashboardData } from "@/lib/risksApi"

/** Cada tabla es un arreglo de filas; la primera fila son los encabezados. */
export type Table = (string | number)[][]

export function projTable(risks: Risk[]): Table {
  return [
    ["Proyecto", "Riesgos abiertos", "Críticos", "Altos", "Exposición (Σ sev.)", "Vencidos", "Acciones retrasadas"],
    ...projectsOf(risks).map((p) => {
      const rs = risks.filter((r) => r.proyecto === p)
      const open = rs.filter(isOpen)
      return [
        p,
        open.length,
        open.filter((r) => sev(r) >= 17).length,
        open.filter((r) => sev(r) >= 10 && sev(r) < 17).length,
        open.reduce((s, r) => s + sev(r), 0),
        rs.filter(isOverdue).length,
        rs.reduce((s, r) => s + r.acciones.filter(isLate).length, 0),
      ]
    }),
  ]
}

export function teamsMsg(dash: DashboardData): string {
  return `Risk Krono — ${fmt(today())}\n\n${dash.resumen_ejecutivo}\n\nAlertas:\n${dash.alertas
    .slice(0, 8)
    .map((a) => "• " + a.mensaje)
    .join("\n")}`
}

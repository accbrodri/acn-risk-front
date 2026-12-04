import type { RiskForm, UpdateForm } from "@/domain/mutations"
import type { Accion, ActionRow, Nivel, Risk } from "@/domain/types"
import { getToken, request } from "@/lib/http"

export interface ActionCreate {
  accion: string
  responsable: string
  fecha: string
  prioridad: Accion["prioridad"]
  comentario?: string
}

export type ActionPatch = Partial<
  Pick<Accion, "accion" | "responsable" | "fecha" | "estado" | "prioridad" | "avance" | "comentario">
>

export interface RiskQuery {
  q?: string
  proyecto?: string
  nivel?: string
  estado?: string
  resp?: string
  p?: number
  i?: number
  special?: string
}

export interface ActionQuery {
  owner?: string
  proyecto?: string
  aest?: string
  late?: boolean
}

export interface SimilarRisk {
  riesgo: Risk
  similitud: number
}

export interface CriticalRisk {
  id: string
  nombre: string
  proyecto: string
  responsable: string
  severidad: number
  fechaObj: string
  vencido: boolean
  tendencia30d: number
}

export interface DashboardData {
  as_of: string
  kpis: { riesgos_abiertos: number; criticos: number; vencidos: number; acciones_retrasadas: number }
  evolucion_semanal: { label: string; exp: number; crit: number; cnt: number }[]
  exposicion_por_proyecto: { proyecto: string; exp: number; n: number; crit: number }[]
  mapa_calor: { prob: number; imp: number; sev: number; count: number }[]
  carga_por_responsable: { responsable: string; pendientes: number; retrasadas: number }[]
  criticos: CriticalRisk[]
  resumen_ejecutivo: string
  decisiones: string[]
  alertas: { riesgo_id: string; mensaje: string }[]
}

/** Una señal débil medida sobre un riesgo. `puntos` es lo que resta al puntaje. */
export interface Senal {
  tipo: "reaperturas" | "fechas_movidas" | "sobrecarga"
  valor: number
  puntos: number
  detalle: string
}

export interface ProyectoSalud {
  proyecto: string
  puntaje: number
  nivel: Nivel
  riesgos: number
  senales: Senal[]
}

/** Puntaje de salud por proyecto: 100 es sano y cada señal resta. */
export interface SaludData {
  as_of: string
  puntaje: number
  nivel: Nivel
  proyectos: ProyectoSalud[]
}

/** Construye la query string omitiendo valores vacíos, indefinidos o false. */
function qs(params: Record<string, string | number | boolean | undefined>) {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || v === false) continue
    u.set(k, String(v))
  }
  const s = u.toString()
  return s ? `?${s}` : ""
}

export const listRisks = (params: RiskQuery = {}) => request<Risk[]>(`/api/risks${qs({ ...params })}`)

export const getRisk = (id: string) => request<Risk>(`/api/risks/${id}`)

export const createRisk = (form: RiskForm) =>
  request<Risk>("/api/risks", { method: "POST", body: JSON.stringify(form) })

export const updateRisk = (id: string, form: RiskForm) =>
  request<Risk>(`/api/risks/${id}`, { method: "PUT", body: JSON.stringify(form) })

export const deleteRisk = (id: string) => request<void>(`/api/risks/${id}`, { method: "DELETE" })

export const addHistory = (id: string, upd: UpdateForm) =>
  request<Risk>(`/api/risks/${id}/historial`, { method: "POST", body: JSON.stringify(upd) })

export const similarRisks = (id: string, n = 3) =>
  request<SimilarRisk[]>(`/api/risks/${id}/similares${qs({ n })}`)

export const listAcciones = (params: ActionQuery = {}) =>
  request<ActionRow[]>(`/api/acciones${qs({ ...params })}`)

export const createAccion = (riskId: string, body: ActionCreate) =>
  request<Accion>(`/api/risks/${riskId}/acciones`, { method: "POST", body: JSON.stringify(body) })

export const patchAccion = (riskId: string, accionId: string, body: ActionPatch) =>
  request<Accion>(`/api/risks/${riskId}/acciones/${accionId}`, { method: "PATCH", body: JSON.stringify(body) })

export const deleteAccion = (riskId: string, accionId: string) =>
  request<void>(`/api/risks/${riskId}/acciones/${accionId}`, { method: "DELETE" })

export const getDashboard = (proyecto?: string) => request<DashboardData>(`/api/dashboard${qs({ proyecto })}`)

export const getSalud = (proyecto?: string) => request<SaludData>(`/api/salud${qs({ proyecto })}`)

/** Ruta del CSV, acotada al proyecto seleccionado si lo hay. */
export const csvExportPath = (proyecto?: string) => `/api/export/riesgos.csv${qs({ proyecto })}`

export const resetData = () => request<void>("/api/data/reset", { method: "POST" })

/** Descarga un export protegido por token: `<a href>` no envía Authorization, así que se usa fetch + blob. */
export async function downloadExport(path: string, filename: string) {
  const token = getToken()
  const res = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new Error(`No se pudo descargar ${filename} (${res.status})`)
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

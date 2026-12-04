import type { ReportKind } from "@/components/api"
 import type { Risk } from "@/domain/types"
import { request } from "@/lib/http"

/** Riesgo extraído de un texto libre, antes de crearlo. */
export interface Detected {
  nombre: string
  categoria: Risk["categoria"]
  descripcion: string
  prob: number
  imp: number
}

/** Acción sugerida para un riesgo, con el motivo que da la IA. */
export interface Suggestion {
  accion: string
  motivo: string
}

/** Probabilidad e impacto sugeridos por la IA, con su motivo. */
export interface Estimate {
  prob: number
  imp: number
  motivo: string
}

/** Análisis narrativo de un reporte, en párrafos. */
export interface Narrative {
  parrafos: string[]
}

/** Textos de la presentación: portada, mensaje empático, mensajes y acciones. */
export interface Presentation {
  titular: string
  mensaje_empatico: string
  mensajes_clave: string[]
  acciones_sugeridas: string[]
}

export const suggestActions = (riskId: string) =>
  request<Suggestion[]>(`/api/ai/risks/${riskId}/sugerencias`, { method: "POST" })

export const detectRisks = (texto: string) =>
  request<Detected[]>("/api/ai/detectar", { method: "POST", body: JSON.stringify({ texto }) })

/** Query string del proyecto seleccionado; vacío = todo el portafolio. */
const scopeQs = (proyecto?: string) => (proyecto ? `?proyecto=${encodeURIComponent(proyecto)}` : "")

export const askAI = (pregunta: string, proyecto?: string) =>
  request<{ respuesta: string }>(`/api/ai/consulta${scopeQs(proyecto)}`, {
    method: "POST",
    body: JSON.stringify({ pregunta }),
  })

export const portfolioSummary = (proyecto?: string) =>
  request<{ resumen: string }>(`/api/ai/resumen${scopeQs(proyecto)}`, { method: "POST" })

export const draftUpdate = (riskId: string, notas: string) =>
  request<{ nota: string }>(`/api/ai/risks/${riskId}/actualizacion`, { method: "POST", body: JSON.stringify({ notas }) })

export const estimateRisk = (riskId: string) =>
  request<Estimate>(`/api/ai/risks/${riskId}/estimacion`, { method: "POST" })

export const reportNarrative = (kind: Exclude<ReportKind, "ppt">, proyecto?: string) =>
  request<Narrative>(`/api/ai/reportes/${kind}${scopeQs(proyecto)}`, { method: "POST" })

export const presentationTexts = (proyecto?: string) =>
  request<Presentation>(`/api/ai/presentacion${scopeQs(proyecto)}`, { method: "POST" })

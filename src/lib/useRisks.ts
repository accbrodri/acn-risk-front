import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { draftUpdate, estimateRisk, portfolioSummary, suggestActions } from "@/lib/aiApi"
import type { Detected, Suggestion } from "@/lib/aiApi"
import { addD, prioOf, sev, today } from "@/domain/model"
import type { RiskForm, UpdateForm } from "@/domain/mutations"
import type { Risk } from "@/domain/types"
import {
  addHistory,
  createAccion,
  createRisk,
  deleteAccion,
  deleteRisk,
  getDashboard,
  getRisk,
  getSalud,
  listAcciones,
  listRisks,
  patchAccion,
  resetData,
  similarRisks,
  updateRisk,
} from "@/lib/risksApi"
import type { ActionCreate, ActionPatch, ActionQuery, RiskQuery } from "@/lib/risksApi"

/** Lista completa sin filtros: opciones de proyecto/responsable e IA. */
export function useRisks() {
  return useQuery({ queryKey: ["risks"], queryFn: () => listRisks() })
}

/** Lista filtrada por el servidor (orden de severidad desc). */
export function useRiskList(params: RiskQuery) {
  return useQuery({ queryKey: ["risks", "list", params], queryFn: () => listRisks(params) })
}

export function useRisk(id: string | null) {
  return useQuery({ queryKey: ["risks", id], queryFn: () => getRisk(id!), enabled: !!id })
}

export function useSimilar(id: string | null) {
  return useQuery({ queryKey: ["risks", id, "similares"], queryFn: () => similarRisks(id!), enabled: !!id })
}

export function useSuggestions(id: string | null) {
  return useQuery({
    queryKey: ["risks", id, "sugerencias"],
    queryFn: () => suggestActions(id!),
    enabled: !!id,
    // Cada llamada a la IA cuesta dinero: no se repite al invalidar.
    staleTime: Infinity,
    retry: false,
  })
}

export function useActions(params: ActionQuery) {
  return useQuery({ queryKey: ["acciones", params], queryFn: () => listAcciones(params) })
}

/** Dashboard del portafolio o, si se indica, de un solo proyecto. */
export function useDashboard(proyecto?: string) {
  return useQuery({ queryKey: ["dashboard", proyecto ?? null], queryFn: () => getDashboard(proyecto) })
}

/** Puntaje de salud. Se invalida con el resto cuando cambia un riesgo. */
export function useSalud(proyecto?: string) {
  return useQuery({ queryKey: ["salud", proyecto ?? null], queryFn: () => getSalud(proyecto) })
}

export function useSummary(proyecto?: string) {
  return useMutation({ mutationFn: () => portfolioSummary(proyecto) })
}

export function useDraftUpdate() {
  return useMutation({ mutationFn: ({ riskId, notas }: { riskId: string; notas: string }) => draftUpdate(riskId, notas) })
}

export function useEstimate() {
  return useMutation({ mutationFn: estimateRisk })
}

function useRiskMutation<V, R>(mutationFn: (variables: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    // Una mutación cambia riesgos, acciones, similares y el dashboard a la vez.
    // Las sugerencias de IA se excluyen: cada recálculo llama a la IA.
    onSuccess: () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey.at(-1) !== "sugerencias" }),
    onError: (e: unknown) => alert(e instanceof Error ? e.message : String(e)),
  })
}

export function useRiskMutations() {
  const saveRisk = useRiskMutation(({ id, isNew, form }: { id: string; isNew: boolean; form: RiskForm }) =>
    isNew ? createRisk(form) : updateRisk(id, form),
  )
  const addUpdate = useRiskMutation(({ id, upd }: { id: string; upd: UpdateForm }) => addHistory(id, upd))
  const removeRisk = useRiskMutation((id: string) => deleteRisk(id))
  const addAction = useRiskMutation(({ riskId, body }: { riskId: string; body: ActionCreate }) =>
    createAccion(riskId, body),
  )
  const patchAction = useRiskMutation(
    ({ riskId, accionId, body }: { riskId: string; accionId: string; body: ActionPatch }) =>
      patchAccion(riskId, accionId, body),
  )
  const removeAction = useRiskMutation(({ riskId, accionId }: { riskId: string; accionId: string }) =>
    deleteAccion(riskId, accionId),
  )
  const addSuggested = useRiskMutation(
    ({ risk, s }: { risk: Risk; s: Suggestion }) =>
      createAccion(risk.id, {
        accion: s.accion,
        responsable: risk.responsable,
        fecha: addD(sev(risk) >= 17 ? 7 : 14),
        prioridad: prioOf(risk),
        comentario: "Sugerida por IA: " + s.motivo,
      }),
  )
  const createDetected = useRiskMutation(
    async ({ items, proyecto, responsable }: { items: Detected[]; proyecto: string; responsable: string }) => {
      for (const d of items) {
        const form: RiskForm = {
          proyecto,
          nombre: d.nombre,
          descripcion: d.descripcion,
          categoria: d.categoria,
          prob: d.prob,
          imp: d.imp,
          estado: "Abierto",
          fechaId: today(),
          responsable,
          fechaObj: addD(d.prob * d.imp >= 17 ? 14 : 30),
        }
        const created = await createRisk(form)
        const suggestions = (await suggestActions(created.id)).slice(0, 2)
        for (const [i, s] of suggestions.entries()) {
          await createAccion(created.id, {
            accion: s.accion,
            responsable,
            fecha: addD(7 * (i + 1)),
            prioridad: prioOf(created),
            comentario: "Sugerida por IA: " + s.motivo,
          })
        }
      }
    },
  )
  const resetDemo = useRiskMutation(() => resetData())

  return { saveRisk, addUpdate, removeRisk, addAction, patchAction, removeAction, addSuggested, createDetected, resetDemo }
}

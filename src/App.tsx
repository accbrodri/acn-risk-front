import { useState } from "react"
import { askAI, detectRisks, presentationTexts, reportNarrative } from "@/lib/aiApi"
import type { ChatMsg, DetItem, PrintJob, ReportKind, View, AppApi } from "@/components/api"
import { Header } from "@/components/Header"
import { PrintReport } from "@/components/PrintReport"
import { RiskDialog } from "@/components/RiskDialog"
import { Dashboard } from "@/views/Dashboard"
import { Risks } from "@/views/Risks"
import { Actions } from "@/views/Actions"
import { AI } from "@/views/AI"
import { Reports } from "@/views/Reports"
import type { Filters } from "@/domain/filters"
import { useDashboard, useRiskMutations, useRisks } from "@/lib/useRisks"
import { teamsMsg } from "@/domain/exports"
import { uid } from "@/domain/model"
import { loadWebhook, saveWebhook } from "@/lib/storage"
import { roleViews } from "@/domain/roles"
import { LoginPage } from "@/components/LoginPage"
import { useLogout, useMe } from "@/lib/useAuth"
import { AuthLoader } from "@/components/AuthLoader"

const CHAT_INIT: ChatMsg[] = [
  {
    me: false,
    t: 'Hola 👋 Pregúntame sobre los riesgos en lenguaje natural.\nEj: "¿cuáles son críticos?", "acciones retrasadas de Carlos", "riesgos de Migración Cloud", "recomendaciones", "resumen ejecutivo".',
  },
]

const DET_INIT =
  "Acta comité semanal: El proveedor de pagos aún no entrega las credenciales del ambiente de pruebas, lo que bloquea la integración. Dos desarrolladores salen a vacaciones en diciembre. El área legal alerta sobre una nueva normativa de protección de datos personales que aplica antes de la salida a producción. El presupuesto de licencias podría superarse por el cambio de tarifa. El frente de reportes avanza según lo planeado."

export default function App() {
  const [webhook, setWebhookState] = useState(loadWebhook)
  const risksQuery = useRisks()
  const dash = useDashboard()
  const m = useRiskMutations()
  const me = useMe()
  const logout = useLogout()
  const [view, setView] = useState<View>("dash")
  const [filters, setFiltersState] = useState<Filters>({})
  const [modal, setModal] = useState<{ id: string; isNew: boolean } | null>(null)
  const [printJob, setPrintJob] = useState<PrintJob | null>(null)
  const [printing, setPrinting] = useState<ReportKind | null>(null)
  const [chat, setChat] = useState<ChatMsg[]>(CHAT_INIT)
  const [detText, setDetText] = useState(DET_INIT)
  const [det, setDet] = useState<DetItem[]>([])
  const [asking, setAsking] = useState(false)
  const [detecting, setDetecting] = useState(false)

  if (me.isLoading) return <div className="p-8 text-muted-foreground">Cargando sesión…</div>
  const user = me.data
  if (logout.isPending) return <AuthLoader text="Cerrando sesión…" />
  if (!user) return <LoginPage />
  const role = user.role

  if (risksQuery.isLoading) return <div className="p-8 text-muted-foreground">Cargando riesgos…</div>
  if (risksQuery.isError) return <div className="p-8 text-red-600">No se pudieron cargar los riesgos: {risksQuery.error.message}</div>
  const risks = risksQuery.data ?? []
  const views = roleViews(role)
  const current = views.includes(view) ? view : views[0]

  const api: AppApi = {
    webhook,
    risks,
    canEditRisk: role !== "project_team",
    setWebhook: (url) => {
      saveWebhook(url)
      setWebhookState(url)
    },
    filters,
    setFilters: (patch) => setFiltersState((prev) => ({ ...prev, ...patch })),
    resetFilters: () => setFiltersState({}),
    go: (v, f = {}) => {
      setView(v)
      setFiltersState(f)
    },
    openRisk: (id) => setModal(id ? { id, isNew: false } : { id: uid(), isNew: true }),
    print: async (kind) => {
      if (printing) return
      setPrinting(kind)
      try {
        const job: PrintJob =
          kind === "ppt"
            ? { kind, presentacion: await presentationTexts() }
            : { kind, narrativa: await reportNarrative(kind) }
        setPrintJob(job)
      } catch (e) {
        alert("No se pudo generar el contenido con IA: " + (e instanceof Error ? e.message : String(e)))
      } finally {
        setPrinting(null)
      }
    },
    printing,
    sendTeams: () => {
      if (!webhook) {
        setView("reports")
        alert('Configura primero el webhook de Teams en "Reportes y exportación".')
        return
      }
      if (!dash.data) return alert("El resumen aún no está cargado.")
      const text = teamsMsg(dash.data).replace(/\n/g, "<br>")
      fetch(webhook, { method: "POST", mode: "no-cors", body: JSON.stringify({ text }) })
        .then(() => alert("Mensaje enviado a Teams."))
        .catch((e: unknown) => alert("No se pudo enviar: " + (e instanceof Error ? e.message : String(e))))
    },
    copyTeams: () => {
      if (!dash.data) return alert("El resumen aún no está cargado.")
      navigator.clipboard
        .writeText(teamsMsg(dash.data))
        .then(() => alert("Mensaje copiado. Pégalo en tu canal de Teams."))
        .catch((e: unknown) => alert("No se pudo copiar: " + (e instanceof Error ? e.message : String(e))))
    },
    ai: {
      chat,
      asking,
      detecting,
      creating: m.createDetected.isPending,
      ask: async (q) => {
        if (!q.trim()) return
        setAsking(true)
        try {
          const { respuesta } = await askAI(q)
          setChat((c) => [...c, { me: true, t: q }, { me: false, t: respuesta }])
          setView("ai")
        } catch (e) {
          alert("No se pudo consultar la IA: " + (e instanceof Error ? e.message : String(e)))
        } finally {
          setAsking(false)
        }
      },
      detText,
      setDetText,
      det,
      detect: async () => {
        setDetecting(true)
        try {
          const found = await detectRisks(detText)
          if (!found.length) {
            alert("No se detectaron riesgos en el texto.")
            return
          }
          setDet(found.map((d) => ({ ...d, on: true })))
        } catch (e) {
          alert("No se pudo detectar riesgos: " + (e instanceof Error ? e.message : String(e)))
        } finally {
          setDetecting(false)
        }
      },
      toggleDet: (i) => setDet((list) => list.map((d, j) => (j === i ? { ...d, on: !d.on } : d))),
      createDet: (proyecto, responsable) => {
        if (!proyecto || !responsable) {
          alert("Indica proyecto y responsable.")
          return
        }
        m.createDetected.mutate(
          { items: det.filter((d) => d.on), proyecto, responsable },
          {
            onSuccess: () => {
              setDet([])
              setView("risks")
              setFiltersState({ proyecto })
            },
          },
        )
      },
    },
  }


  return (
    <div className="min-h-screen bg-background text-foreground">
      <div>
        <Header view={current} go={(v) => api.go(v)} onNew={() => api.openRisk(null)} user={user} onLogout={() => logout.mutate()} />
        <main className="mx-auto max-w-7xl space-y-4 p-4">
          {current === "dash" && <Dashboard api={api} />}
          {current === "risks" && <Risks api={api} />}
          {current === "actions" && <Actions api={api} />}
          {current === "ai" && <AI api={api} />}
          {current === "reports" && <Reports api={api} />}
        </main>
      </div>
      {modal !== null && (
        <RiskDialog key={modal.id} api={api} id={modal.id} isNew={modal.isNew} onClose={() => setModal(null)} />
      )}
      {printJob && dash.data && <PrintReport job={printJob} risks={risks} dash={dash.data} onDone={() => setPrintJob(null)} />}
    </div>
  )
}

import { useState } from "react"
import { answer, detect as parseRisks, type Detected } from "@/domain/ai"
import type { ChatMsg, DetItem, ReportKind, View, AppApi } from "@/components/api"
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
  const [printKind, setPrintKind] = useState<ReportKind | null>(null)
  const [chat, setChat] = useState<ChatMsg[]>(CHAT_INIT)
  const [detText, setDetText] = useState(DET_INIT)
  const [det, setDet] = useState<DetItem[]>([])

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
    print: setPrintKind,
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
      ask: (q) => {
        if (!q.trim()) return
        setChat((c) => [...c, { me: true, t: q }, { me: false, t: answer(risks, q) }])
        setView("ai")
      },
      detText,
      setDetText,
      det,
      detect: () => {
        const found = parseRisks(detText)
        if (!found.length) {
          alert("No se detectaron riesgos en el texto.")
          return
        }
        setDet(found.map((d: Detected) => ({ ...d, on: true })))
      },
      toggleDet: (i) => setDet((list) => list.map((d, j) => (j === i ? { ...d, on: !d.on } : d))),
      createDet: (proyecto, responsable) => {
        if (!proyecto || !responsable) {
          alert("Indica proyecto y responsable.")
          return
        }
        m.createDetected.mutate(
          { items: det.filter((d) => d.on), proyecto, responsable, risks },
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
      {printKind && dash.data && <PrintReport kind={printKind} risks={risks} dash={dash.data} onDone={() => setPrintKind(null)} />}
    </div>
  )
}

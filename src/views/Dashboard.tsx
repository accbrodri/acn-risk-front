import { fmt, trendLabel } from "@/domain/model"
import type { AppApi } from "@/components/api"
import { useDashboard, useSalud, useSummary } from "@/lib/useRisks"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ExpBars, Heat, LineChart, RoadMap } from "@/components/charts"
import { HealthScore } from "@/components/health"
import { Bar, Kpi, Pill } from "@/components/shared"

export function Dashboard({ api }: { api: AppApi }) {
  const { risks, go, openRisk } = api
  const dash = useDashboard(api.proyecto)
  const salud = useSalud(api.proyecto)
  const summary = useSummary(api.proyecto)

  if (dash.isError) return <p className="text-red-600">No se pudo cargar el dashboard: {dash.error.message}</p>
  if (!dash.data) return <p className="text-muted-foreground">Cargando dashboard…</p>
  const d = dash.data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi n={d.kpis.riesgos_abiertos} label="Riesgos abiertos" onClick={() => go("risks", { special: "abiertos" })} />
        <Kpi
          n={d.kpis.criticos}
          label="Críticos"
          color="#e03131"
          onClick={() => go("risks", { special: "criticos" })}
        />
        <Kpi
          n={d.kpis.vencidos}
          label="Riesgos vencidos"
          onClick={() => go("risks", { special: "vencidos" })}
        />
        <Kpi
          n={d.kpis.acciones_retrasadas}
          label="Acciones retrasadas"
          color="#e03131"
          onClick={() => go("actions", { late: true })}
        />
      </div>

      <Card>
        <h3 className="mb-2 font-semibold">Hoja de ruta de riesgos</h3>
        <RoadMap risks={risks} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Resumen ejecutivo</h3>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={api.copyTeams}>
                Copiar
              </Button>
              <Button size="sm" variant="outline" onClick={() => summary.mutate()} disabled={summary.isPending}>
                {summary.isPending ? "Generando…" : "Regenerar"}
              </Button>
              <Button size="sm" onClick={() => api.print("comite")}>
                PDF Comité
              </Button>
            </div>
          </div>
          <p className="whitespace-pre-line text-sm">{summary.data?.resumen ?? d.resumen_ejecutivo}</p>
          {summary.isError && <p className="text-sm text-destructive">{summary.error.message}</p>}
        </Card>

        <Card>
          <h3 className="mb-2 font-semibold">Mapa de calor</h3>
          <Heat cells={d.mapa_calor} onPick={(p, i) => go("risks", { p, i, special: "abiertos" })} />
        </Card>

        <Card>
          <h3 className="font-semibold">Puntaje de salud</h3>
          <p className="mb-2 text-xs text-muted-foreground">
            Señales débiles: el riesgo se detecta antes de que se anote.
          </p>
          {salud.isError ? (
            <p className="text-sm text-destructive">{salud.error.message}</p>
          ) : salud.data ? (
            <HealthScore data={salud.data} onPick={(proyecto) => go("risks", { proyecto, special: "abiertos" })} />
          ) : (
            <p className="text-sm text-muted-foreground">Calculando señales…</p>
          )}
        </Card>

        {/* Exposición y críticos comparten celda: se leen juntos, uno bajo el otro. */}
        <div className="space-y-4">
          <Card>
            <h3 className="mb-2 font-semibold">Exposición por proyecto</h3>
            <ExpBars rows={d.exposicion_por_proyecto} onPick={(proyecto) => go("risks", { proyecto, special: "abiertos" })} />
          </Card>

          <Card>
            <h3 className="mb-2 font-semibold">Riesgos críticos</h3>
            {d.criticos.length ? (
              <div className="space-y-2">
                {d.criticos.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => openRisk(r.id)}
                    className="block w-full rounded-lg border p-3 text-left hover:border-primary"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b>{r.nombre}</b>
                      <Pill v={r.severidad} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.proyecto} · {r.responsable} · objetivo {fmt(r.fechaObj)}
                      {r.vencido ? " · VENCIDO" : ""} · {trendLabel(r.tendencia30d)}
                    </p>
                    <div className="mt-2">
                      <Bar pct={(r.severidad / 25) * 100} color="#e03131" />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No hay riesgos críticos abiertos.</p>
            )}
          </Card>
        </div>

        <Card>
          <h3 className="mb-2 font-semibold">Evolución (6 semanas)</h3>
          <LineChart data={d.evolucion_semanal} series={[{ key: "exp", label: "Exposición total", color: "#A100FF" }]} />
          <LineChart
            data={d.evolucion_semanal}
            series={[
              { key: "cnt", label: "Abiertos", color: "#868e96" },
              { key: "crit", label: "Críticos", color: "#e03131" },
            ]}
          />
        </Card>

        <Card>
          <h3 className="mb-2 font-semibold">Carga por responsable</h3>
          {d.carga_por_responsable.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="px-2 py-1">Responsable</th>
                  <th className="px-2">Pendientes</th>
                  <th className="px-2">Retrasadas</th>
                </tr>
              </thead>
              <tbody>
                {d.carga_por_responsable.map((p) => (
                  <tr
                    key={p.responsable}
                    className="cursor-pointer border-t hover:bg-muted"
                    onClick={() => go("actions", { owner: p.responsable })}
                  >
                    <td className="px-2 py-1.5">{p.responsable}</td>
                    <td className="px-2">{p.pendientes}</td>
                    <td className={p.retrasadas ? "px-2 font-semibold text-red-600" : "px-2"}>{p.retrasadas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">Sin acciones pendientes.</p>
          )}
        </Card>

      </div>
    </div>
  )
}

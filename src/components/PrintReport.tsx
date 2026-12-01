import { useEffect, type ReactNode } from "react"
import { createPortal } from "react-dom"
import type { DashboardData } from "@/lib/risksApi"
import { projTable } from "@/domain/exports"
import { COL, allActions, delta30, fmt, isLate, isOpen, isOverdue, lvl, projectsOf, sev, today, trend } from "@/domain/model"
import type { ActionRow, Risk } from "@/domain/types"
import type { PrintJob } from "@/components/api"
import type { Narrative, Presentation } from "@/lib/aiApi"
import { ExpBars, Heat, LineChart } from "@/components/charts"
import { Pill } from "@/components/shared"

const bySev = (rs: Risk[]) => [...rs].sort((x, y) => sev(y) - sev(x))

export function PrintReport({ job, risks, dash, onDone }: { job: PrintJob; risks: Risk[]; dash: DashboardData; onDone: () => void }) {
  useEffect(() => {
    const style = document.createElement("style")
    style.textContent = job.kind === "ppt" ? "@page{size:280mm 158mm;margin:0}" : "@page{size:A4;margin:12mm}"
    document.head.append(style)
    const timer = window.setTimeout(() => {
      window.print()
      onDone()
    }, 0)
    return () => {
      window.clearTimeout(timer)
      style.remove()
    }
    // Se imprime una sola vez por apertura: onDone es estable en el padre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.kind])

  return createPortal(<div className="print-only">{body(job, risks, dash)}</div>, document.body)
}

function body(job: PrintJob, risks: Risk[], dash: DashboardData): ReactNode {
  switch (job.kind) {
    case "pm":
      return <PmReport risks={risks} dash={dash} narrativa={job.narrativa} />
    case "equipo":
      return <EquipoReport risks={risks} narrativa={job.narrativa} />
    case "lider":
      return <LiderReport risks={risks} dash={dash} narrativa={job.narrativa} />
    case "comite":
      return <ComiteReport risks={risks} dash={dash} narrativa={job.narrativa} />
    case "proyecto":
      return <ProyectoReport risks={risks} narrativa={job.narrativa} />
    case "criticos":
      return <CriticosReport risks={risks} dash={dash} narrativa={job.narrativa} />
    case "ppt":
      return <PptReport risks={risks} dash={dash} presentacion={job.presentacion} />
  }
}

function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <header className="print-band mb-3">
      <h1 className="m-0 text-2xl font-bold">{title}</h1>
      <p className="text-sm">
        {sub} · Generado el {fmt(today())} · Risk Krono
      </p>
    </header>
  )
}

function Analisis({ parrafos }: { parrafos: string[] }) {
  return (
    <section className="rounded-lg border-l-4 border-[#a100ff] bg-[#f5f6fa] p-3">
      <h2>Análisis</h2>
      {parrafos.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <p className="text-xs text-gray-500">Redactado con IA a partir de los datos del portafolio. Revisar antes de distribuir.</p>
    </section>
  )
}

function Tbl({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="my-2 w-full text-xs">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Kpis({ risks, dash }: { risks: Risk[]; dash: DashboardData }) {
  const rs = risks.filter(isOpen)
  const kp = [
    [dash.kpis.riesgos_abiertos, "Abiertos"],
    [dash.kpis.criticos, "Críticos"],
    [dash.kpis.vencidos, "Vencidos"],
    [dash.kpis.acciones_retrasadas, "Acciones retrasadas"],
    [rs.filter((r) => delta30(r) > 0).length, "Aumentaron"],
    [risks.filter((r) => delta30(r) < 0).length, "Disminuyeron"],
  ] as const
  return (
    <div className="my-3 grid grid-cols-6 gap-2">
      {kp.map(([n, label]) => (
        <div key={label} className="rounded-lg border border-t-4 border-[#e3e6ee] border-t-[#a100ff] bg-white p-2">
          <b className="text-2xl text-[#4b0082]">{n}</b>
          <br />
          <span className="text-sm text-gray-500">{label}</span>
        </div>
      ))}
    </div>
  )
}

function Evo({ dash }: { dash: DashboardData }) {
  const wk = dash.evolucion_semanal
  return (
    <>
      <LineChart data={wk} series={[{ key: "exp", label: "Exposición total", color: "#A100FF" }]} />
      <LineChart
        data={wk}
        series={[
          { key: "cnt", label: "Abiertos", color: "#868e96" },
          { key: "crit", label: "Críticos", color: "#e03131" },
        ]}
      />
    </>
  )
}

function Decisions({ dash }: { dash: DashboardData }) {
  return (
    <ol>
      {dash.decisiones.map((d) => (
        <li key={d}>{d}</li>
      ))}
    </ol>
  )
}

function ProjTable({ risks }: { risks: Risk[] }) {
  const [head, ...rows] = projTable(risks)
  return <Tbl head={head.map(String)} rows={rows.map((r) => r.map((c) => String(c)))} />
}

function RiskBlock({ r }: { r: Risk }) {
  return (
    <div
      className="my-2.5 break-inside-avoid rounded-lg border border-l-4 border-[#e3e6ee] p-2.5"
      style={{ borderLeftColor: COL[lvl(sev(r))] }}
    >
      <h3 className="m-0 text-base font-semibold">
        <Pill v={sev(r)} /> {r.nombre}
      </h3>
      <p className="m-0 text-sm text-gray-600">
        {r.proyecto} · {r.categoria} · {r.estado} · Resp. {r.responsable} · Identificado {fmt(r.fechaId)} · Objetivo{" "}
        {fmt(r.fechaObj)}
        {isOverdue(r) ? " ⚠️ VENCIDO" : ""} · Tendencia {trend(r)}
      </p>
      <p>{r.descripcion}</p>
      {r.acciones.length ? (
        <Tbl
          head={["Acción", "Resp.", "Compromiso", "Prioridad", "Estado", "Avance", "Evidencia", "Actualizado"]}
          rows={r.acciones.map((a) => [
            a.accion,
            a.responsable,
            fmt(a.fecha) + (isLate(a) ? " ⚠️" : ""),
            a.prioridad,
            a.estado,
            a.avance + "%",
            a.comentario,
            fmt(a.actualizado),
          ])}
        />
      ) : (
        <p>
          <i>Sin plan de acción</i>
        </p>
      )}
      <div className="mt-2">
        {r.historial.map((x, i) => (
          <p key={i} className="m-0 text-sm">
            <small>
              {fmt(x.f)} · P{x.p}×I{x.i}={x.p * x.i}
            </small>{" "}
            {x.nota}
          </p>
        ))}
      </div>
    </div>
  )
}

function PmReport({ risks, dash, narrativa }: { risks: Risk[]; dash: DashboardData; narrativa: Narrative }) {
  return (
    <>
      <Head title="Reporte detallado de riesgos" sub="Para PM: detalle completo" />
      <Analisis parrafos={narrativa.parrafos} />
      <Kpis risks={risks} dash={dash} />
      <h2>Por proyecto</h2>
      <ProjTable risks={risks} />
      {projectsOf(risks).map((p) => (
        <section key={p} className="break-before-page">
          <h2>{p}</h2>
          {bySev(risks.filter((r) => r.proyecto === p)).map((r) => (
            <RiskBlock key={r.id} r={r} />
          ))}
        </section>
      ))}
    </>
  )
}

function EquipoReport({ risks, narrativa }: { risks: Risk[]; narrativa: Narrative }) {
  const pend = allActions(risks).filter((a) => a.estado !== "Completada")
  const names = [...new Set(pend.map((a) => a.responsable))].sort()
  return (
    <>
      <Head title="Plan de acción del equipo" sub="Para el equipo: acciones y responsables" />
      <Analisis parrafos={narrativa.parrafos} />
      {names.map((name) => {
        const as = pend
          .filter((a) => a.responsable === name)
          .sort((x, y) => x.fecha.localeCompare(y.fecha))
        const late = as.filter(isLate).length
        return (
          <section key={name} className="break-before-page">
            <h2>
              {name} — {as.length} pendientes{late ? `, ${late} retrasadas` : ""}
            </h2>
            <Tbl
              head={["Acción", "Riesgo", "Proyecto", "Compromiso", "Prioridad", "Estado", "Avance", "Comentario"]}
              rows={as.map((a: ActionRow) => [
                a.accion,
                a.r.nombre,
                a.r.proyecto,
                fmt(a.fecha) + (isLate(a) ? " ⚠️ RETRASADA" : ""),
                a.prioridad,
                a.estado,
                a.avance + "%",
                a.comentario,
              ])}
            />
          </section>
        )
      })}
    </>
  )
}

function LiderReport({ risks, dash, narrativa }: { risks: Risk[]; dash: DashboardData; narrativa: Narrative }) {
  const changed = bySev(risks.filter((r) => delta30(r) !== 0))
  return (
    <>
      <Head title="Riesgos críticos y evolución" sub="Para líderes" />
      <Analisis parrafos={narrativa.parrafos} />
      <Kpis risks={risks} dash={dash} />
      <h2>Evolución (6 semanas)</h2>
      <Evo dash={dash} />
      <h2>Cambios de severidad (30 días)</h2>
      <Tbl
        head={["Riesgo", "Proyecto", "Severidad", "Cambio", "Responsable"]}
        rows={changed.map((r) => [r.nombre, r.proyecto, <Pill v={sev(r)} />, trend(r), r.responsable])}
      />
      <h2>Riesgos críticos y altos</h2>
      {bySev(risks.filter((r) => isOpen(r) && sev(r) >= 10)).map((r) => (
        <RiskBlock key={r.id} r={r} />
      ))}
    </>
  )
}

function ComiteReport({ risks, dash, narrativa }: { risks: Risk[]; dash: DashboardData; narrativa: Narrative }) {
  return (
    <>
      <Head title="Resumen para Comité Ejecutivo" sub="Exposición y decisiones necesarias" />
      <Analisis parrafos={narrativa.parrafos} />
      <Kpis risks={risks} dash={dash} />
      <h2>Mensajes clave</h2>
      <p className="whitespace-pre-wrap">{dash.resumen_ejecutivo}</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h2>Mapa de calor</h2>
          <Heat cells={dash.mapa_calor} onPick={() => undefined} />
        </div>
        <div>
          <h2>Evolución</h2>
          <LineChart data={dash.evolucion_semanal} series={[{ key: "exp", label: "Exposición total", color: "#A100FF" }]} />
        </div>
      </div>
      <h2>Exposición por proyecto</h2>
      <ProjTable risks={risks} />
      <h2>Decisiones necesarias</h2>
      <Decisions dash={dash} />
    </>
  )
}

function ProyectoReport({ risks, narrativa }: { risks: Risk[]; narrativa: Narrative }) {
  const actions = allActions(risks)
  return (
    <>
      <Analisis parrafos={narrativa.parrafos} />
      {projectsOf(risks).map((p) => {
        const rs = bySev(risks.filter((r) => r.proyecto === p && isOpen(r)))
        const la = actions.filter((a) => a.r.proyecto === p && isLate(a))
        return (
          <section key={p} className="break-before-page">
            <Head title={`Resumen: ${p}`} sub="Resumen por proyecto" />
            <p>
              <b>{rs.length}</b> riesgos abiertos · exposición <b>{rs.reduce((s, r) => s + sev(r), 0)}</b> pts ·{" "}
              <b>{rs.filter((r) => sev(r) >= 17).length}</b> críticos · <b>{rs.filter(isOverdue).length}</b> vencidos ·{" "}
              <b>{la.length}</b> acciones retrasadas
            </p>
            <Tbl
              head={["Severidad", "Riesgo", "Estado", "Responsable", "Objetivo", "Tendencia", "Acciones"]}
              rows={rs.map((r) => [
                <Pill v={sev(r)} />,
                r.nombre,
                r.estado,
                r.responsable,
                fmt(r.fechaObj) + (isOverdue(r) ? " ⚠️" : ""),
                trend(r),
                `${r.acciones.filter((a) => a.estado === "Completada").length}/${r.acciones.length}`,
              ])}
            />
            {la.length > 0 && (
              <>
                <h2>Acciones retrasadas</h2>
                <Tbl
                  head={["Acción", "Riesgo", "Responsable", "Compromiso", "Avance"]}
                  rows={la.map((a) => [a.accion, a.r.nombre, a.responsable, fmt(a.fecha), a.avance + "%"])}
                />
              </>
            )}
          </section>
        )
      })}
    </>
  )
}

function CriticosReport({ risks, dash, narrativa }: { risks: Risk[]; dash: DashboardData; narrativa: Narrative }) {
  const crit = bySev(risks.filter((r) => isOpen(r) && sev(r) >= 17))
  return (
    <>
      <Head title="Riesgos críticos" sub="Severidad 17–25" />
      <Analisis parrafos={narrativa.parrafos} />
      {crit.length ? crit.map((r) => <RiskBlock key={r.id} r={r} />) : <p>No hay riesgos críticos abiertos.</p>}
      <h2>Decisiones necesarias</h2>
      <Decisions dash={dash} />
    </>
  )
}

function Slide({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="ppt-slide">
      <header className="flex items-end justify-between border-b-2 border-[#a100ff] pb-2">
        <h1 className="m-0 text-3xl font-bold">{title}</h1>
        <span className="text-sm text-gray-500">{n}</span>
      </header>
      <div className="mt-6 flex flex-1 flex-col gap-4">{children}</div>
      <footer className="mt-auto flex justify-between border-t border-[#e3e6ee] pt-2 text-xs text-gray-500">
        <span>Risk Krono · Estado de riesgos del portafolio</span>
        <span>{fmt(today())}</span>
      </footer>
    </section>
  )
}

function PptReport({ risks, dash, presentacion }: { risks: Risk[]; dash: DashboardData; presentacion: Presentation }) {
  const open = bySev(risks.filter(isOpen))
  const crit = open.filter((r) => sev(r) >= 17)
  const late = allActions(risks).filter(isLate)
  return (
    <>
      <section className="ppt-slide print-band justify-center">
        <p className="m-0 text-sm uppercase tracking-widest">Risk Krono</p>
        <h1 className="m-0 text-5xl font-bold">Estado de riesgos del portafolio</h1>
        <p className="text-xl">{fmt(today())}</p>
        <p className="mt-6 max-w-[220mm] text-2xl">{presentacion.titular}</p>
        <p className="mt-4 max-w-[220mm] text-lg">{presentacion.mensaje_empatico}</p>
        <div className="mt-auto">
          <Kpis risks={risks} dash={dash} />
        </div>
      </section>
      <Slide n={2} title="Mensajes clave">
        {presentacion.mensajes_clave.map((m, i) => (
          <div key={i} className="flex items-start gap-3 rounded-lg border-l-4 border-[#a100ff] bg-[#f5f6fa] p-3">
            <span className="text-2xl font-bold text-[#a100ff]">{i + 1}</span>
            <p className="m-0 text-base">{m}</p>
          </div>
        ))}
      </Slide>
      <Slide n={3} title="Exposición por proyecto">
        <div className="grid grid-cols-2 gap-6">
          <ExpBars rows={dash.exposicion_por_proyecto} onPick={() => undefined} />
          <div>
            <ProjTable risks={risks} />
          </div>
        </div>
      </Slide>
      <Slide n={4} title="Mapa de calor y riesgos más severos">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Heat cells={dash.mapa_calor} onPick={() => undefined} />
          </div>
          <Tbl
            head={["Riesgo", "Proyecto", "Sev."]}
            rows={open.slice(0, 4).map((r) => [r.nombre, r.proyecto, <Pill v={sev(r)} />])}
          />
        </div>
      </Slide>
      <Slide n={5} title="Evolución del riesgo (6 semanas)">
        <div className="grid grid-cols-2 gap-6">
          <Evo dash={dash} />
        </div>
      </Slide>
      <Slide n={6} title="Riesgos críticos">
        {crit.length ? (
          <div className="grid grid-cols-2 gap-4">
            {crit.slice(0, 4).map((r) => {
              const done = r.acciones.filter((a) => a.estado === "Completada").length
              return (
                <div
                  key={r.id}
                  className="rounded-lg border border-t-4 border-[#e3e6ee] bg-white p-4"
                  style={{ borderTopColor: COL[lvl(sev(r))] }}
                >
                  <div className="flex items-center justify-between">
                    <Pill v={sev(r)} />
                    <span className="text-sm text-gray-500">{r.proyecto}</span>
                  </div>
                  <h3 className="mt-2 text-xl font-semibold">{r.nombre}</h3>
                  <p className="m-0 text-base">
                    Resp. {r.responsable} · Objetivo {fmt(r.fechaObj)}
                    {isOverdue(r) ? " ⚠️ VENCIDO" : ""}
                  </p>
                  <p className="m-0 text-base">
                    Plan: {done}/{r.acciones.length} acciones completadas · Tendencia {trend(r)}
                  </p>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-xl">No hay riesgos críticos abiertos.</p>
        )}
        {crit.length > 4 && <p className="text-base">+{crit.length - 4} críticos más en el reporte de críticos.</p>}
      </Slide>
      <Slide n={7} title={`Acciones retrasadas (${late.length})`}>
        {late.length ? (
          <Tbl
            head={["Acción", "Riesgo", "Responsable", "Compromiso", "Avance"]}
            rows={late.slice(0, 10).map((a) => [a.accion, a.r.nombre, a.responsable, fmt(a.fecha), a.avance + "%"])}
          />
        ) : (
          <p className="text-xl">Sin acciones retrasadas.</p>
        )}
        {late.length > 10 && <p className="text-base">+{late.length - 10} acciones más en el reporte de equipo.</p>}
      </Slide>
      <Slide n={8} title="Acciones recomendadas">
        {presentacion.acciones_sugeridas.map((a, i) => (
          <div key={i} className="flex items-start gap-3 rounded-lg border-l-4 border-[#a100ff] bg-[#f5f6fa] p-3">
            <span className="text-xl font-bold text-[#a100ff]">{i + 1}</span>
            <p className="m-0 text-base">{a}</p>
          </div>
        ))}
      </Slide>
      <Slide n={9} title="Decisiones requeridas">
        {dash.decisiones.map((d, i) => (
          <div key={d} className="flex items-start gap-3 rounded-lg bg-[#f5f6fa] p-3">
            <span className="text-xl font-bold text-[#4b0082]">{i + 1}</span>
            <p className="m-0 text-lg">{d}</p>
          </div>
        ))}
      </Slide>
    </>
  )
}

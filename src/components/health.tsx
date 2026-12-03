import { COL } from "@/domain/model"
import type { Nivel } from "@/domain/types"
import type { ProyectoSalud, SaludData, Senal } from "@/lib/risksApi"
import { Bar } from "@/components/shared"

/** Nombre corto de cada señal para la etiqueta. */
const SENAL: Record<Senal["tipo"], string> = {
  reaperturas: "Reaperturas",
  fechas_movidas: "Fechas",
  sobrecarga: "Sobrecarga",
}

function Puntaje({ n, nivel, size }: { n: number; nivel: Nivel; size: "sm" | "lg" }) {
  return (
    <span className={size === "lg" ? "text-3xl font-bold" : "text-lg font-bold"} style={{ color: COL[nivel] }}>
      {n}
    </span>
  )
}

function Etiqueta({ senal }: { senal: Senal }) {
  return (
    <span className="rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
      {SENAL[senal.tipo]} <b>−{senal.puntos}</b>
    </span>
  )
}

function Fila({ p, onPick }: { p: ProyectoSalud; onPick: (proyecto: string) => void }) {
  const activas = p.senales.filter((s) => s.puntos > 0)
  return (
    <button
      type="button"
      onClick={() => onPick(p.proyecto)}
      className="block w-full rounded-lg border p-3 text-left hover:border-primary"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="text-sm">{p.proyecto}</b>
        <Puntaje n={p.puntaje} nivel={p.nivel} size="sm" />
      </div>
      <p className="text-xs text-muted-foreground">
        {p.riesgos} riesgo{p.riesgos === 1 ? "" : "s"} abierto{p.riesgos === 1 ? "" : "s"}
      </p>
      <div className="mt-2">
        <Bar pct={p.puntaje} color={COL[p.nivel]} />
      </div>
      {activas.length ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1">
            {activas.map((s) => (
              <Etiqueta key={s.tipo} senal={s} />
            ))}
          </div>
          <ul className="mt-1.5 text-xs text-muted-foreground">
            {activas.map((s) => (
              <li key={s.tipo}>· {s.detalle}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1.5 text-xs text-muted-foreground">Sin señales débiles.</p>
      )}
    </button>
  )
}

/** Puntaje de salud del portafolio con el desglose por proyecto. */
export function HealthScore({ data, onPick }: { data: SaludData; onPick: (proyecto: string) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <Puntaje n={data.puntaje} nivel={data.nivel} size="lg" />
        <div className="text-xs text-muted-foreground">
          <p>
            Salud del portafolio · deterioro <b>{data.nivel}</b>
          </p>
          <p>100 es sano. Reaperturas, atrasos de fecha y sobrecarga restan puntos; adelantar una fecha devuelve parte.</p>
        </div>
      </div>

      {data.proyectos.length ? (
        <div className="space-y-2">
          {data.proyectos.map((p) => (
            <Fila key={p.proyecto} p={p} onPick={onPick} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No hay proyectos con riesgos abiertos.</p>
      )}
    </div>
  )
}

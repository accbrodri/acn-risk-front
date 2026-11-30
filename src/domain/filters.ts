export type Special = "abiertos" | "criticos" | "vencidos" | "subieron" | "bajaron"

/** Filtros de navegación. Se envían al servidor como query params (`/api/risks`, `/api/acciones`). */
export interface Filters {
  q?: string
  proyecto?: string
  nivel?: string
  estado?: string
  resp?: string
  p?: number
  i?: number
  special?: Special
  owner?: string
  aest?: string
  late?: boolean
}

export const SPECIAL: Record<Special, { label: string }> = {
  abiertos: { label: "Abiertos" },
  criticos: { label: "Críticos" },
  vencidos: { label: "Vencidos" },
  subieron: { label: "Aumentaron severidad (30d)" },
  bajaron: { label: "Disminuyeron severidad (30d)" },
}

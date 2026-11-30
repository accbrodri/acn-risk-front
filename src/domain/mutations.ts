import { CATS, addD, today } from "./model"
import type { Estado, Risk } from "./types"

export interface RiskForm {
  proyecto: string
  nombre: string
  descripcion: string
  categoria: string
  prob: number
  imp: number
  estado: Estado
  fechaId: string
  responsable: string
  fechaObj: string
}

export interface UpdateForm {
  fecha: string
  nota: string
  prob: string
  imp: string
  estado: string
}

export const blankRisk = (id: string, proyecto: string): Risk => ({
  id,
  proyecto,
  nombre: "",
  descripcion: "",
  categoria: CATS[0],
  prob: 3,
  imp: 3,
  estado: "Abierto",
  fechaId: today(),
  responsable: "",
  fechaObj: addD(30),
  acciones: [],
  historial: [],
})

import { partidaNueva, type Partida } from './partida.ts'
import type { Crucigrama } from './tipos.ts'

const llave = (c: Crucigrama) => `crucigrama:${c.id}`

/** Cambia si se regenera la cuadrícula, para no cargar letras que ya no encajan. */
const firma = (c: Crucigrama) =>
  c.entradas.map((e) => `${e.respuesta}${e.direccion}${e.fila}.${e.col}`).join('|')

export function cargar(c: Crucigrama): Partida | null {
  try {
    const datos = JSON.parse(localStorage.getItem(llave(c)) ?? 'null')
    return datos?.firma === firma(c) ? { ...partidaNueva(), ...datos.partida } : null
  } catch {
    return null
  }
}

export function guardar(c: Crucigrama, partida: Partida) {
  try {
    localStorage.setItem(llave(c), JSON.stringify({ firma: firma(c), partida }))
  } catch {
    // Sin almacenamiento (modo privado, cuota llena) se puede jugar igual, solo que sin guardar.
  }
}

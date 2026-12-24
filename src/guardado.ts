import { armar, type Contenido } from './armar.ts'
import { partidaNueva, type Partida } from './partida.ts'
import type { Crucigrama } from './tipos.ts'

export interface Juego {
  crucigrama: Crucigrama
  partida: Partida
}

const banco = Object.values(
  import.meta.glob<Contenido>('../contenido/*.json', { eager: true, import: 'default' }),
)

const llave = (id: string) => `crucigrama:${id}`
const llaveRecientes = (id: string) => `recientes:${id}`

// Copia en memoria: sin almacenamiento (modo privado, cuota llena) se puede jugar igual, solo que sin guardar.
const juegos = new Map<string, Juego>()

function leer<T>(clave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? 'null') as T | null
  } catch {
    return null
  }
}

function escribir(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Ver la nota de «juegos».
  }
}

export function guardar(crucigrama: Crucigrama, partida: Partida) {
  juegos.set(crucigrama.id, { crucigrama, partida })
  escribir(llave(crucigrama.id), { crucigrama, partida })
}

/** Arma otro crucigrama del nivel, sin las palabras de las últimas partidas. Reemplaza al anterior. */
export function juegoNuevo(id: string): Juego {
  const guardadas = leer<string[]>(llaveRecientes(id))
  const recientes = Array.isArray(guardadas) ? guardadas : []
  const crucigrama = armar(banco, id, Math.floor(Math.random() * 2 ** 32), recientes)
  const delNivel = banco.filter((c) => c.nivel === crucigrama.nivel).reduce((n, c) => n + c.palabras.length, 0)
  const usadas = crucigrama.entradas.map((e) => e.respuesta)
  escribir(llaveRecientes(id), [...usadas, ...recientes].slice(0, Math.floor(delNivel / 3)))
  guardar(crucigrama, partidaNueva())
  return juegos.get(id)!
}

/** El juego en curso del nivel; si no hay ninguno, arma uno. */
export function juegoDe(id: string): Juego {
  const enMemoria = juegos.get(id)
  if (enMemoria) return enMemoria
  const datos = leer<Partial<Juego>>(llave(id))
  if (!datos?.crucigrama?.entradas?.length) return juegoNuevo(id)
  const juego = { crucigrama: datos.crucigrama, partida: { ...partidaNueva(), ...datos.partida } }
  juegos.set(id, juego)
  return juego
}

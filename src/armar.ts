// Arma un crucigrama nuevo mezclando los temas del banco de palabras (contenido/*.json).
import { generarCuadricula } from './cuadricula.ts'
import { normalizar } from './texto.ts'
import type { Crucigrama } from './tipos.ts'

export interface PalabraFuente {
  palabra: string
  pista: string
  extracto: string
  wiki?: string
  rae?: string
}

/** Banco de palabras de un tema y un nivel. */
export interface Contenido {
  tema: string
  nivel: string
  palabras: PalabraFuente[]
}

export const NIVELES = [
  { id: 'facil', nivel: 'Fácil', lado: 9, minimo: 9, maximo: 10 },
  { id: 'intermedio', nivel: 'Intermedio', lado: 13, minimo: 13, maximo: 15 },
  { id: 'dificil', nivel: 'Difícil', lado: 17, minimo: 21, maximo: 25 },
]
const INTENTOS = 150

/** Misma semilla y mismas palabras a evitar, mismo crucigrama. */
export function armar(contenidos: Contenido[], id: string, semilla: number, evitar: string[] = []): Crucigrama {
  const opciones = NIVELES.find((n) => n.id === id)!
  const banco = new Map(
    contenidos
      .filter((c) => c.nivel === opciones.nivel)
      .flatMap((c) => c.palabras.map((p) => [normalizar(p.palabra), { ...p, tema: c.tema }] as const)),
  )
  const colocadas = generarCuadricula(
    [...banco.keys()].filter((r) => !evitar.includes(r)),
    { ...opciones, intentos: INTENTOS, semilla, temaDe: (r) => banco.get(r)!.tema },
  )

  // Recortar los bordes vacíos.
  const minF = Math.min(...colocadas.map((p) => p.fila))
  const minC = Math.min(...colocadas.map((p) => p.col))
  const fin = (p: (typeof colocadas)[number], d: 'H' | 'V') => (p.direccion === d ? p.respuesta.length : 1)
  const filas = Math.max(...colocadas.map((p) => p.fila + fin(p, 'V'))) - minF
  const columnas = Math.max(...colocadas.map((p) => p.col + fin(p, 'H'))) - minC

  colocadas.sort((a, b) => a.fila - b.fila || a.col - b.col || a.direccion.localeCompare(b.direccion))
  const numeros = new Map<string, number>()
  return {
    id,
    semilla,
    nivel: opciones.nivel,
    filas,
    columnas,
    entradas: colocadas.map((c) => {
      const casilla = `${c.fila},${c.col}`
      const numero = numeros.get(casilla) ?? numeros.size + 1
      numeros.set(casilla, numero)
      const p = banco.get(c.respuesta)!
      return {
        id: `${numero}${c.direccion}`,
        numero,
        direccion: c.direccion,
        fila: c.fila - minF,
        col: c.col - minC,
        respuesta: c.respuesta,
        palabra: p.palabra,
        titulo: tituloDe(p, p.tema),
        tema: p.tema,
        pista: p.pista,
        extracto: p.extracto,
        fuente: fuenteDe(p),
        busqueda: busquedaDe(p, p.tema),
      }
    }),
  }
}

function tituloDe(p: PalabraFuente, tema: string): string {
  return p.wiki && (tema === 'Personalidades' || p.wiki.endsWith(` ${p.palabra}`)) ? p.wiki : p.palabra
}

/** El título del artículo es lo más preciso; el tema evita confusiones («Plata», «Julio»). */
function busquedaDe(p: PalabraFuente, tema: string): string {
  const titulo = (p.wiki ?? p.palabra).replace(/[()]/g, '')
  return tema === 'Personalidades' ? titulo : `${titulo} ${tema.toLowerCase()}`
}

export function fuenteDe(p: PalabraFuente): { nombre: string; url: string } {
  if (p.wiki) {
    return {
      nombre: 'Wikipedia',
      url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replaceAll(' ', '_'))}`,
    }
  }
  if (p.rae) return { nombre: 'el Diccionario de la RAE', url: `https://dle.rae.es/${encodeURIComponent(p.rae)}` }
  throw new Error(`«${p.palabra}» no tiene fuente (wiki o rae)`)
}

// Arma un crucigrama nuevo mezclando algunos temas del banco de palabras (contenido/*.json).
import { crearAzar, generarCuadricula } from './cuadricula.ts'
import { normalizar } from './texto.ts'
import type { Crucigrama, Fuente } from './tipos.ts'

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

/** «temas» es cuántos temas del banco entran en cada partida. */
export const NIVELES = [
  { id: 'facil', nivel: 'Fácil', lado: 9, temas: 5, minimo: 9, maximo: 10, intentos: 600 },
  { id: 'intermedio', nivel: 'Intermedio', lado: 13, temas: 5, minimo: 13, maximo: 15, intentos: 400 },
  { id: 'dificil', nivel: 'Difícil', lado: 17, temas: 8, minimo: 21, maximo: 24, intentos: 200 },
]

/** Misma semilla y mismas palabras a evitar, mismo crucigrama. */
export function armar(contenidos: Contenido[], id: string, semilla: number, evitar: string[] = []): Crucigrama {
  const opciones = NIVELES.find((n) => n.id === id)!
  const banco = new Map(
    contenidos
      .filter((c) => c.nivel === opciones.nivel)
      .flatMap((c) => c.palabras.map((p) => [normalizar(p.palabra), { ...p, tema: c.tema }] as const)),
  )
  // Sorteo de temas: ganan los que llevan más tiempo sin salir («evitar» va de lo más nuevo a lo más viejo),
  // con algo de azar para que no se formen siempre los mismos grupos.
  const azar = crearAzar(semilla)
  const espera = new Map([...banco.values()].map((p) => [p.tema, evitar.length + 1]))
  evitar.forEach((r, i) => {
    const tema = banco.get(r)?.tema
    if (tema) espera.set(tema, Math.min(espera.get(tema)!, i))
  })
  const temas = [...espera]
    .map(([tema, cuanto]) => ({ tema, orden: cuanto * (0.5 + azar()) }))
    .sort((a, b) => b.orden - a.orden)
    .slice(0, opciones.temas)
    .map((x) => x.tema)

  const colocadas = generarCuadricula(
    [...banco].filter(([r, p]) => temas.includes(p.tema) && !evitar.includes(r)).map(([r]) => r),
    { ...opciones, semilla, temaDe: (r) => banco.get(r)!.tema },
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
      const [fuente, otraFuente] = fuentesDe(p) as [Fuente, Fuente?]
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
        fuente,
        otraFuente,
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
  // Si el artículo no menciona la palabra («Apis», un nombre científico), se busca la palabra.
  const wiki = p.wiki && normalizar(p.wiki).includes(normalizar(p.palabra)) ? p.wiki : p.palabra
  const titulo = wiki.replace(/[()]/g, '')
  return tema === 'Personalidades' ? titulo : `${titulo} ${tema.toLowerCase()}`
}

/** Una o dos fuentes. Si la palabra tiene entrada de la RAE, va primero. */
export function fuentesDe(p: PalabraFuente): Fuente[] {
  const fuentes: Fuente[] = []
  if (p.rae) fuentes.push({ nombre: 'el Diccionario de la RAE', url: `https://dle.rae.es/${encodeURIComponent(p.rae)}` })
  if (p.wiki) {
    fuentes.push({
      nombre: 'Wikipedia',
      url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replaceAll(' ', '_'))}`,
    })
  }
  if (!fuentes.length) throw new Error(`«${p.palabra}» no tiene fuente (wiki o rae)`)
  return fuentes
}

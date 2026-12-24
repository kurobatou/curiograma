// Convierte contenido/*.json en crucigramas jugables: src/crucigramas/*.json
// Uso: npm run generar [-- semilla]
import { writeFileSync } from 'node:fs'
import { normalizar } from '../src/texto.ts'
import type { Crucigrama } from '../src/tipos.ts'
import { fuenteDe, leerContenidos } from './contenido.ts'
import { generarCuadricula } from './cuadricula.ts'

const semilla = Number(process.argv[2] ?? 1)
if (!Number.isInteger(semilla)) throw new Error('La semilla debe ser un número entero')

for (const contenido of leerContenidos()) {
  const porRespuesta = new Map(contenido.palabras.map((p) => [normalizar(p.palabra), p]))
  if (porRespuesta.size !== contenido.palabras.length) throw new Error(`Palabras repetidas en ${contenido.id}`)

  const colocadas = generarCuadricula([...porRespuesta.keys()], { ...contenido, intentos: 2500, semilla })

  // Recortar los bordes vacíos.
  const minF = Math.min(...colocadas.map((p) => p.fila))
  const minC = Math.min(...colocadas.map((p) => p.col))
  const fin = (p: (typeof colocadas)[number], d: 'H' | 'V') => (p.direccion === d ? p.respuesta.length : 1)
  const filas = Math.max(...colocadas.map((p) => p.fila + fin(p, 'V'))) - minF
  const columnas = Math.max(...colocadas.map((p) => p.col + fin(p, 'H'))) - minC

  colocadas.sort((a, b) => a.fila - b.fila || a.col - b.col || a.direccion.localeCompare(b.direccion))
  const numeros = new Map<string, number>()
  const crucigrama: Crucigrama = {
    id: contenido.id,
    tema: contenido.tema,
    nivel: contenido.nivel,
    filas,
    columnas,
    entradas: colocadas.map((c) => {
      const casilla = `${c.fila},${c.col}`
      const numero = numeros.get(casilla) ?? numeros.size + 1
      numeros.set(casilla, numero)
      const p = porRespuesta.get(c.respuesta)!
      return {
        id: `${numero}${c.direccion}`,
        numero,
        direccion: c.direccion,
        fila: c.fila - minF,
        col: c.col - minC,
        respuesta: c.respuesta,
        palabra: p.palabra,
        pista: p.pista,
        extracto: p.extracto,
        fuente: fuenteDe(p),
      }
    }),
  }

  writeFileSync(
    new URL(`../src/crucigramas/${contenido.id}.json`, import.meta.url),
    JSON.stringify(crucigrama, null, 2) + '\n',
  )

  const mapa = Array.from({ length: filas }, () => Array<string>(columnas).fill('·'))
  for (const e of crucigrama.entradas)
    [...e.respuesta].forEach((l, i) => {
      mapa[e.fila + (e.direccion === 'V' ? i : 0)]![e.col + (e.direccion === 'H' ? i : 0)] = l
    })
  console.log(`\n${contenido.id}: ${colocadas.length} palabras en ${filas}×${columnas}`)
  console.log(mapa.map((f) => f.join(' ')).join('\n'))
}

import type { Direccion } from './tipos.ts'

export interface Colocada {
  respuesta: string
  fila: number
  col: number
  direccion: Direccion
}

interface Opciones {
  lado: number
  minimo: number
  maximo: number
  intentos: number
  semilla: number
  /** Tema de cada respuesta: la cuadrícula reparte las palabras entre todos. */
  temaDe: (respuesta: string) => string
}

/** Generador pseudoaleatorio (mulberry32): misma semilla, misma cuadrícula. */
export function crearAzar(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

class Tablero {
  readonly lado: number
  readonly celdas: string[]
  readonly colocadas: Colocada[] = []
  cruces = 0

  constructor(lado: number) {
    this.lado = lado
    this.celdas = Array<string>(lado * lado).fill('')
  }

  letra(f: number, c: number): string {
    if (f < 0 || c < 0 || f >= this.lado || c >= this.lado) return ''
    return this.celdas[f * this.lado + c]!
  }

  /** Número de cruces si la palabra cabe ahí; -1 si no se puede colocar. */
  probar({ respuesta, fila, col, direccion }: Colocada): number {
    const [df, dc] = direccion === 'H' ? [0, 1] : [1, 0]
    const n = respuesta.length
    if (fila < 0 || col < 0) return -1
    if (fila + df * (n - 1) >= this.lado || col + dc * (n - 1) >= this.lado) return -1
    if (this.letra(fila - df, col - dc) || this.letra(fila + df * n, col + dc * n)) return -1
    let cruces = 0
    let previaOcupada = false
    for (let i = 0; i < n; i++) {
      const f = fila + df * i
      const c = col + dc * i
      const actual = this.letra(f, c)
      if (actual) {
        // Dos ocupadas seguidas significaría solaparse con una palabra paralela.
        if (actual !== respuesta[i] || previaOcupada) return -1
        cruces++
      } else if (this.letra(f + dc, c + df) || this.letra(f - dc, c - df)) {
        return -1
      }
      previaOcupada = actual !== ''
    }
    return cruces
  }

  poner(p: Colocada, cruces: number) {
    const [df, dc] = p.direccion === 'H' ? [0, 1] : [1, 0]
    for (let i = 0; i < p.respuesta.length; i++) {
      this.celdas[(p.fila + df * i) * this.lado + p.col + dc * i] = p.respuesta[i]!
    }
    this.colocadas.push(p)
    this.cruces += cruces
  }
}

function mejorHueco(t: Tablero, respuesta: string, azar: () => number) {
  let mejor: { p: Colocada; cruces: number; valor: number } | null = null
  for (let f = 0; f < t.lado; f++) {
    for (let c = 0; c < t.lado; c++) {
      const letra = t.letra(f, c)
      if (!letra) continue
      for (let i = 0; i < respuesta.length; i++) {
        if (respuesta[i] !== letra) continue
        for (const direccion of ['H', 'V'] as const) {
          const p: Colocada = {
            respuesta,
            direccion,
            fila: direccion === 'H' ? f : f - i,
            col: direccion === 'H' ? c - i : c,
          }
          const cruces = t.probar(p)
          if (cruces < 1) continue
          const valor = cruces + azar() * 0.9
          if (!mejor || valor > mejor.valor) mejor = { p, cruces, valor }
        }
      }
    }
  }
  return mejor
}

/** Prueba muchas cuadrículas al azar y devuelve la de más palabras, más cruces y temas más parejos. */
export function generarCuadricula(respuestas: string[], o: Opciones): Colocada[] {
  const azar = crearAzar(o.semilla)
  const temas = [...new Set(respuestas.map(o.temaDe))]
  const tope = Math.ceil(o.maximo / temas.length)
  let mejor: { valor: number; colocadas: Colocada[] } | null = null

  for (let intento = 0; intento < o.intentos; intento++) {
    const t = new Tablero(o.lado)
    // Las largas suelen ir primero; cuánto pesa la longitud cambia en cada intento.
    const peso = azar() * 1.2 - 0.4
    let pendientes = respuestas
      .map((r) => ({ r, orden: r.length * peso + azar() * 6 }))
      .sort((a, b) => b.orden - a.orden)
      .map((x) => x.r)

    // Cada intento sortea unas pocas candidatas por tema; así rinde igual aunque el banco crezca.
    const sorteadas = new Map(temas.map((tema) => [tema, 0]))
    const usadas = new Map(sorteadas)
    const sumar = (m: Map<string, number>, r: string) => m.set(o.temaDe(r), m.get(o.temaDe(r))! + 1)
    pendientes = pendientes.filter((r) => sumar(sorteadas, r).get(o.temaDe(r))! <= tope * 3)

    const primera = pendientes.shift()!
    sumar(usadas, primera)
    t.poner(
      {
        respuesta: primera,
        direccion: 'H',
        fila: Math.floor(o.lado * (0.25 + azar() * 0.5)),
        col: Math.floor(azar() * (o.lado - primera.length + 1)),
      },
      0,
    )

    let avance = true
    while (avance && t.colocadas.length < o.maximo) {
      avance = false
      const siguientes: string[] = []
      for (const r of pendientes) {
        if (usadas.get(o.temaDe(r))! >= tope) continue
        const hueco = t.colocadas.length < o.maximo ? mejorHueco(t, r, azar) : null
        if (hueco) {
          t.poner(hueco.p, hueco.cruces)
          sumar(usadas, r)
          avance = true
        } else siguientes.push(r)
      }
      pendientes = siguientes
    }

    const cuentas = [...usadas.values()]
    const desnivel = Math.max(0, Math.max(...cuentas) - Math.min(...cuentas) - 1)
    const faltan = Math.max(0, o.minimo - t.colocadas.length)
    const valor = t.colocadas.length + t.cruces * 1.5 - (desnivel + faltan) * 8
    if (!mejor || valor > mejor.valor) mejor = { valor, colocadas: t.colocadas }
  }

  return mejor!.colocadas
}

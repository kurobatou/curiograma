import { normalizar } from './texto.ts'
import type { Crucigrama, Direccion, Entrada } from './tipos.ts'

export const PENALIZACION = { letra: 15, palabra: 60 }

export interface Casilla {
  fila: number
  col: number
  letra: string
  numero?: number
  H?: Entrada
  V?: Entrada
}

export type Tablero = Map<string, Casilla>

export interface Cursor {
  fila: number
  col: number
  dir: Direccion
}

export interface Partida {
  letras: Record<string, string>
  /** Ids de las palabras completas y correctas. */
  descubiertas: string[]
  /** Casillas que se obtuvieron con una ayuda. */
  reveladas: string[]
  ayudas: number
  penalizacion: number
  segundos: number
  terminada: boolean
}

export interface Estado {
  partida: Partida
  cursor: Cursor
}

export type Accion =
  | { tipo: 'letra'; letra: string }
  | { tipo: 'borrar' }
  | { tipo: 'mover'; df: number; dc: number }
  | { tipo: 'casilla'; fila: number; col: number }
  | { tipo: 'entrada'; entrada: Entrada }
  | { tipo: 'girar' }
  | { tipo: 'revelarLetra' }
  | { tipo: 'revelarPalabra' }
  | { tipo: 'segundo' }
  | { tipo: 'reiniciar' }

export const clave = (fila: number, col: number) => `${fila},${col}`

export function clavesDe(e: Entrada): string[] {
  return Array.from(e.respuesta, (_, i) =>
    e.direccion === 'H' ? clave(e.fila, e.col + i) : clave(e.fila + i, e.col),
  )
}

export function crearTablero(c: Crucigrama): Tablero {
  const tablero: Tablero = new Map()
  for (const e of c.entradas) {
    clavesDe(e).forEach((k, i) => {
      const fila = e.fila + (e.direccion === 'V' ? i : 0)
      const col = e.col + (e.direccion === 'H' ? i : 0)
      const casilla = tablero.get(k) ?? { fila, col, letra: e.respuesta[i]! }
      casilla[e.direccion] = e
      if (i === 0) casilla.numero = e.numero
      tablero.set(k, casilla)
    })
  }
  return tablero
}

export const partidaNueva = (): Partida => ({
  letras: {},
  descubiertas: [],
  reveladas: [],
  ayudas: 0,
  penalizacion: 0,
  segundos: 0,
  terminada: false,
})

export const cursorEn = (e: Entrada): Cursor => ({ fila: e.fila, col: e.col, dir: e.direccion })

export function entradaActiva(t: Tablero, c: Cursor): Entrada {
  const casilla = t.get(clave(c.fila, c.col))!
  return (casilla[c.dir] ?? casilla.H ?? casilla.V)!
}

/** Casillas que ya no se pueden modificar: palabras descubiertas y letras reveladas. */
export function casillasFijas(c: Crucigrama, p: Partida): Set<string> {
  const fijas = new Set(p.reveladas)
  for (const e of c.entradas) if (p.descubiertas.includes(e.id)) clavesDe(e).forEach((k) => fijas.add(k))
  return fijas
}

/** Palabras con todas sus casillas llenas pero alguna letra equivocada. */
export function palabrasConError(c: Crucigrama, p: Partida): Set<string> {
  return new Set(
    c.entradas
      .filter((e) => !p.descubiertas.includes(e.id) && clavesDe(e).every((k) => p.letras[k]))
      .map((e) => e.id),
  )
}

function actualizar(c: Crucigrama, p: Partida, cambios: Partial<Partida>): Partida {
  const nueva = { ...p, ...cambios }
  nueva.descubiertas = c.entradas
    .filter((e) => clavesDe(e).every((k, i) => nueva.letras[k] === e.respuesta[i]))
    .map((e) => e.id)
  nueva.terminada = nueva.descubiertas.length === c.entradas.length
  return nueva
}

export function crearReductor(c: Crucigrama, t: Tablero) {
  const avanzar = (cursor: Cursor, paso: 1 | -1): Cursor => {
    const e = entradaActiva(t, cursor)
    const siguiente = {
      ...cursor,
      dir: e.direccion,
      fila: cursor.fila + (e.direccion === 'V' ? paso : 0),
      col: cursor.col + (e.direccion === 'H' ? paso : 0),
    }
    return clavesDe(e).includes(clave(siguiente.fila, siguiente.col)) ? siguiente : cursor
  }

  const situar = (fila: number, col: number, dir: Direccion): Cursor => {
    const casilla = t.get(clave(fila, col))!
    return { fila, col, dir: casilla[dir] ? dir : dir === 'H' ? 'V' : 'H' }
  }

  return function reductor(estado: Estado, a: Accion): Estado {
    const { partida, cursor } = estado
    const k = clave(cursor.fila, cursor.col)

    switch (a.tipo) {
      case 'letra': {
        const letra = normalizar(a.letra)
        if (letra.length !== 1 || partida.terminada) return estado
        const fija = casillasFijas(c, partida).has(k)
        return {
          partida: fija ? partida : actualizar(c, partida, { letras: { ...partida.letras, [k]: letra } }),
          cursor: avanzar(cursor, 1),
        }
      }
      case 'borrar': {
        if (partida.terminada) return estado
        const fijas = casillasFijas(c, partida)
        const destino = partida.letras[k] && !fijas.has(k) ? cursor : avanzar(cursor, -1)
        const kd = clave(destino.fila, destino.col)
        if (!partida.letras[kd] || fijas.has(kd)) return { partida, cursor: destino }
        const letras = { ...partida.letras }
        delete letras[kd]
        return { partida: actualizar(c, partida, { letras }), cursor: destino }
      }
      case 'mover': {
        const dir: Direccion = a.dc ? 'H' : 'V'
        // La primera flecha en la otra dirección solo gira, como en los crucigramas habituales.
        if (dir !== cursor.dir && t.get(k)![dir]) return { partida, cursor: { ...cursor, dir } }
        let fila = cursor.fila + a.df
        let col = cursor.col + a.dc
        while (fila >= 0 && col >= 0 && fila < c.filas && col < c.columnas) {
          if (t.has(clave(fila, col))) return { partida, cursor: situar(fila, col, dir) }
          fila += a.df
          col += a.dc
        }
        return estado
      }
      case 'casilla': {
        if (a.fila === cursor.fila && a.col === cursor.col) return reductor(estado, { tipo: 'girar' })
        return { partida, cursor: situar(a.fila, a.col, cursor.dir) }
      }
      case 'girar':
        return { partida, cursor: situar(cursor.fila, cursor.col, cursor.dir === 'H' ? 'V' : 'H') }
      case 'entrada': {
        // Ir a la primera casilla vacía de la palabra, o a la primera si está llena.
        const claves = clavesDe(a.entrada)
        const casilla = t.get(claves.find((x) => !partida.letras[x]) ?? claves[0]!)!
        return { partida, cursor: { fila: casilla.fila, col: casilla.col, dir: a.entrada.direccion } }
      }
      case 'revelarLetra':
      case 'revelarPalabra': {
        const e = entradaActiva(t, cursor)
        const fijas = casillasFijas(c, partida)
        const destino = (a.tipo === 'revelarLetra' ? [k] : clavesDe(e)).filter((x) => !fijas.has(x))
        if (!destino.length) return estado
        const letras = { ...partida.letras }
        for (const x of destino) letras[x] = t.get(x)!.letra
        return {
          partida: actualizar(c, partida, {
            letras,
            reveladas: [...partida.reveladas, ...destino],
            ayudas: partida.ayudas + 1,
            penalizacion:
              partida.penalizacion + (a.tipo === 'revelarLetra' ? PENALIZACION.letra : PENALIZACION.palabra),
          }),
          cursor: a.tipo === 'revelarLetra' ? avanzar(cursor, 1) : cursor,
        }
      }
      case 'segundo':
        return partida.terminada ? estado : { cursor, partida: { ...partida, segundos: partida.segundos + 1 } }
      case 'reiniciar':
        return { partida: partidaNueva(), cursor: cursorEn(c.entradas[0]!) }
    }
  }
}

export const tiempoTotal = (p: Partida) => p.segundos + p.penalizacion

export function formatoTiempo(total: number): string {
  const h = Math.floor(total / 3600)
  const m = String(Math.floor(total / 60) % 60).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${m}:${s}` : `${m}:${s}`
}
